/**
 * OVNFS Sandbox — Uses OMP1's native copy-on-write filesystem isolation.
 *
 * OVNFS (OhMyPi Virtual Filesystem) is the isolation layer built into OMP1.
 * It creates copy-on-write checkouts of a directory in milliseconds, providing
 * filesystem-level isolation without VM overhead. Each checkout gets its own
 * private git dir, and changes are tracked as diffs against the original capture.
 *
 * ## How it works
 *
 * 1. Start the ovnfs daemon: `ovnfs start --json` returns the admin socket path.
 * 2. Create a checkout: `ovnfs new --dir <workspace> --name <checkout>` creates
 *    a copy-on-write view of the workspace.
 * 3. Run commands in the checkout's path — writes are isolated via CoW.
 * 4. Get the diff: `ovnfs diff --checkout <name>` returns the git patch.
 * 5. Clean up: `ovnfs rm --checkout <name>` removes the checkout.
 *
 * ## Detection
 *
 * The sandbox auto-detects whether `ovnfs` is installed by checking:
 * 1. The `OVNFS_PATH` environment variable (maps to OMP1's `ovnfs.path` setting)
 * 2. The `ovnfs` binary on PATH
 *
 * If ovnfs is not found, `createOvnfsSandbox()` throws with a helpful message.
 *
 * ## Advantages over JustBashSandbox
 *
 * - **True filesystem isolation**: CoW means writes never affect the original.
 * - **Instant setup**: No cloning needed — checkouts are ready in milliseconds.
 * - **Diff tracking**: Built-in diff against the original capture.
 * - **Git integration**: Each checkout has its own private git dir.
 *
 * ## Advantages over VM-based sandboxes
 *
 * - **No VM overhead**: Runs natively on the host.
 * - **No network latency**: No IPC through sockets for file operations.
 * - **Integrated with OMP1**: Reuses the same isolation layer OMP1 uses for
 *   task isolation and worktrees.
 *
 * ## Limitations
 *
 * - **macOS and Linux only**: OVNFS requires FUSE or native CoW support.
 * - **Requires the ovnfs binary**: Must be installed separately.
 * - **No process isolation**: Processes run as the same user (like JustBash).
 * - **No network isolation**: Processes have full network access.
 *
 * ## Installation
 *
 * OVNFS is typically installed as part of OMP1. To install standalone:
 * ```bash
 * # The ovnfs binary should be on PATH, or set OVNFS_PATH
 * export OVNFS_PATH="/path/to/ovnfs"
 * ```
 *
 * @example
 * ```typescript
 * import { createOvnfsSandbox } from "@omp-provider-capabilities/harness";
 *
 * // Creates an isolated checkout of the workspace
 * const sandbox = await createOvnfsSandbox({
 *   workspacePath: "/path/to/project",
 * });
 *
 * // Run commands in the isolated checkout
 * const result = await sandbox.run({ command: "git", args: ["status"] });
 *
 * // Get the diff of changes
 * const diff = await sandbox.getDiff();
 *
 * // Clean up
 * await sandbox.destroy();
 * ```
 */

import { spawn, execFile } from "node:child_process";
import { resolve, isAbsolute, relative, dirname } from "node:path";
import { readFile, writeFile, readdir, stat as fsStat, unlink, mkdir } from "node:fs/promises";
import { existsSync as fsExistsSync } from "node:fs";
import type {
	ReadOptions,
	SandboxCommand,
	SandboxCommandResult,
	SandboxConfig,
	SandboxDirectoryEntry,
	SandboxSpawnHandle,
	SandboxStatResult,
	SandboxSession,
} from "../sandbox";

// ============================================================================
// OVNFS Protocol
// ============================================================================

/** The ovnfs admin protocol version this client speaks. */
const PROTOCOL_VERSION = 5;

/** Response from `ovnfs start --json`. */
interface OvnfsStartResponse {
	version: number;
	socket: string;
}

/** Response from the `new` operation. */
interface OvnfsNewResponse {
	checkout: {
		name: string;
		path: string;
		base: string;
		created: string;
	};
	capture?: {
		root: string;
		repos: string[] | null;
	};
}

/** Response from the `diff` operation. */
interface OvnfsDiffResponse {
	patch?: string;
	binary?: boolean;
}

/** Response from the `status` operation. */
interface OvnfsStatusResponse {
	version: number;
	socket: string;
}

// ============================================================================
// OVNFS Client (minimal, for sandbox use)
// ============================================================================

/**
 * Encode one protocol frame: little-endian u32 length + JSON body.
 */
function frame(value: object): Buffer {
	const body = Buffer.from(JSON.stringify(value), "utf8");
	const header = Buffer.alloc(4);
	header.writeUInt32LE(body.length, 0);
	return Buffer.concat([header, body]);
}

/**
 * Connect to the ovnfs daemon socket and send a request.
 *
 * Protocol: client sends `{"hello": {...}}`, receives `{"welcome": {...}}`,
 * then sends `{"id": N, "<op>": {args}}` and receives `{"id": N, "ok": reply}`
 * or `{"id": N, "error": {code, message}}`.
 */
async function callOvnfs<T>(socket: string, op: string, args: object): Promise<T> {
	return new Promise<T>((resolve, reject) => {
		const net = require("node:net");
		const conn = net.createConnection({ path: socket });
		conn.unref();

		const chunks: Buffer[] = [];
		let resolved = false;
		let welcomeReceived = false;
		let opSent = false;

		function end(error: Error) {
			if (!resolved) {
				rejected = true;
				reject(error);
			}
			conn.destroy();
		}
		let rejected = false;

		conn.on("connect", () => {
			conn.write(frame({ hello: { client: "omp-provider-capabilities" } }));
		});

		conn.on("data", (chunk: Buffer) => {
			chunks.push(chunk);
			const all = Buffer.concat(chunks);

			// Parse frames from the buffer
			let offset = 0;
			while (offset + 4 <= all.length) {
				const frameLen = all.readUInt32LE(offset);
				offset += 4;
				if (offset + frameLen > all.length) break;

				const body = all.slice(offset, offset + frameLen);
				offset += frameLen;

				try {
					const json = JSON.parse(body.toString("utf8"));

					if (!welcomeReceived && json.welcome) {
						// Welcome response — now send the operation
						welcomeReceived = true;
						conn.write(frame({ id: 1, [op]: args }));
						opSent = true;
						continue;
					}

					if (opSent && json.id === 1) {
						if (json.ok !== undefined) {
							resolved = true;
							resolve(json.ok as T);
							conn.destroy();
							return;
						} else if (json.error) {
							resolved = true;
							reject(new Error(`ovnfs: ${json.error.code}: ${json.error.message}`));
							conn.destroy();
							return;
						}
					}
				} catch (err) {
					// Skip malformed frames
				}
			}

			// Keep only unconsumed bytes
			if (offset > 0) {
				chunks.length = 0;
				if (offset < all.length) {
					chunks.push(all.slice(offset));
				}
			}
		});

		conn.on("error", (err: Error) => {
			if (!resolved && !rejected) {
				rejected = true;
				reject(err);
			}
		});

		// Timeout after 10 seconds
		setTimeout(() => {
			if (!resolved && !rejected) {
				rejected = true;
				reject(new Error("ovnfs request timed out"));
				conn.destroy();
			}
		}, 10000);
	});
}

/**
 * Start the ovnfs daemon and return the admin socket path.
 */
async function startOvnfsDaemon(command: string): Promise<string> {
	return new Promise<string>((resolve, reject) => {
		const child = execFile(command, ["--json", "start"], {
			timeout: 10000,
			maxBuffer: 1024 * 1024,
		}, (error, stdout, stderr) => {
			if (error) {
				reject(new Error(`${command} start failed: ${stderr.trim() || error.message}`));
				return;
			}
			try {
				const status: OvnfsStartResponse = JSON.parse(stdout);
				if (status.version !== PROTOCOL_VERSION) {
					reject(new Error(
						`${command} speaks admin protocol ${status.version}; ` +
						`omp-provider-capabilities needs ${PROTOCOL_VERSION}`
					));
					return;
				}
				resolve(status.socket);
			} catch (err) {
				reject(new Error(`Failed to parse ovnfs start response: ${err}`));
			}
		});
	});
}

/**
 * Check if a running ovnfs daemon exists without starting one.
 */
async function findRunningOvnfs(command: string): Promise<string | null> {
	return new Promise<string | null>((resolve) => {
		const child = execFile(command, ["--color", "never", "--json", "status"], {
			timeout: 3000,
			maxBuffer: 1024 * 1024,
		}, (error, stdout, stderr) => {
			if (error) {
				if (stderr.trim() === "not running") {
					resolve(null);
				} else {
					resolve(null);
				}
				return;
			}
			try {
				const status: OvnfsStatusResponse = JSON.parse(stdout);
				if (status.version === PROTOCOL_VERSION && typeof status.socket === "string") {
					resolve(status.socket);
				} else {
					resolve(null);
				}
			} catch {
				resolve(null);
			}
		});
	});
}

// ============================================================================
// OVNFS Sandbox Implementation
// ============================================================================

/** Generate a unique checkout name. */
function checkoutName(): string {
	const suffix = Math.floor(Math.random() * 2 ** 24)
		.toString(16)
		.padStart(6, "0");
	return `harness-${suffix}`;
}

/**
 * Find the ovnfs binary. Checks OVNFS_PATH env var first, then PATH.
 */
async function findOvnfsBinary(): Promise<string | null> {
	// Check environment variable (maps to OMP1's ovnfs.path setting)
	const envPath = process.env.OVNFS_PATH?.trim();
	if (envPath) {
		try {
			await new Promise<void>((resolve, reject) => {
				execFile(envPath, ["--version"], { timeout: 3000 }, (err) => {
					err ? reject(err) : resolve();
				});
			});
			return envPath;
		} catch {
			// Fall through to PATH check
		}
	}

	// Check PATH for `ovnfs`
	try {
		const found = await new Promise<string | null>((resolve) => {
			// Use spawn to find the binary
			const child = spawn("which", ["ovnfs"], { timeout: 3000 });
			let stdout = "";
			child.stdout?.on("data", (data: Buffer) => (stdout += data.toString()));
			child.on("close", (code) => {
				resolve(code === 0 ? stdout.trim() : null);
			});
			child.on("error", () => resolve(null));
		});
		return found;
	} catch {
		return null;
	}
}

export class OvnfsSandbox implements SandboxSession {
	readonly workspacePath: string;
	/** The actual checkout path (isolated CoW view). */
	readonly checkoutPath: string;
	/** The ovnfs command binary. */
	private readonly command: string;
	/** Admin socket path. */
	private socket: string | null = null;
	/** Checkout name for cleanup. */
	private checkoutName: string | null = null;
	/** Whether the sandbox is destroyed. */
	private destroyed = false;
	/** Spawned process PIDs. */
	private spawnedProcesses = new Set<number>();

	constructor(
		workspacePath: string,
		checkoutPath: string,
		command: string,
		socket: string,
		checkoutName: string,
	) {
		this.workspacePath = resolve(workspacePath);
		this.checkoutPath = resolve(checkoutPath);
		this.command = command;
		this.socket = socket;
		this.checkoutName = checkoutName;
	}

	// ------------------------------------------------------------------------
	// Process Execution
	// ------------------------------------------------------------------------

	async run(command: SandboxCommand): Promise<SandboxCommandResult> {
		this.assertNotDestroyed();

		const startTime = Date.now();
		const cwd = command.cwd
			? this.resolveCheckoutPath(command.cwd)
			: this.checkoutPath;

		return new Promise((resolve, reject) => {
			const child = execFile(
				command.command,
				command.args || [],
				{
					cwd,
					env: { ...process.env, ...command.env },
					timeout: command.timeoutMs || 30000,
					maxBuffer: 10 * 1024 * 1024,
				},
				(error, stdout, stderr) => {
					const durationMs = Date.now() - startTime;
					resolve({
						stdout: stdout || "",
						stderr: stderr || "",
						exitCode: typeof error?.code === "number" ? error.code : (error ? 1 : 0),
						durationMs,
					});
				},
			);

			if (command.input) {
				child.stdin?.write(command.input);
				child.stdin?.end();
			}
		});
	}

	spawn(command: SandboxCommand): SandboxSpawnHandle {
		this.assertNotDestroyed();

		const cwd = command.cwd
			? this.resolveCheckoutPath(command.cwd)
			: this.checkoutPath;

		const child = spawn(command.command, command.args || [], {
			cwd,
			env: { ...process.env, ...command.env },
			stdio: ["pipe", "pipe", "pipe"],
		});

		this.spawnedProcesses.add(child.pid!);

		const startTime = Date.now();

		return {
			pid: child.pid!,
			send: (input: string) => {
				child.stdin?.write(input);
			},
			stdout: (async function* () {
				for await (const chunk of child.stdout!) {
					yield chunk.toString();
				}
			})(),
			stderr: (async function* () {
				for await (const chunk of child.stderr!) {
					yield chunk.toString();
				}
			})(),
			wait: async (): Promise<SandboxCommandResult> => {
				return new Promise((resolve) => {
					child.on("exit", (code) => {
						const durationMs = Date.now() - startTime;
						resolve({
							stdout: "",
							stderr: "",
							exitCode: code ?? 0,
							durationMs,
						});
					});
				});
			},
			kill: (signal?: string) => {
				child.kill(signal as NodeJS.Signals | undefined);
				this.spawnedProcesses.delete(child.pid!);
			},
		};
	}

	// ------------------------------------------------------------------------
	// Filesystem (on the checkout path)
	// ------------------------------------------------------------------------

	async readTextFile(
		path: string,
		options?: ReadOptions,
	): Promise<string | null> {
		this.assertNotDestroyed();
		const fullPath = this.resolveCheckoutPath(path);

		try {
			const content = await readFile(fullPath, {
				encoding: options?.encoding || "utf-8",
			});
			return content;
		} catch {
			return null;
		}
	}

	async writeTextFile(path: string, content: string): Promise<void> {
		this.assertNotDestroyed();
		const fullPath = this.resolveCheckoutPath(path);

		const parentDir = dirname(fullPath);
		if (!fsExistsSync(parentDir)) {
			await mkdir(parentDir, { recursive: true });
		}
		await writeFile(fullPath, content);
	}

	async listDirectory(path: string): Promise<SandboxDirectoryEntry[] | null> {
		this.assertNotDestroyed();
		const fullPath = this.resolveCheckoutPath(path);

		try {
			const entries = await readdir(fullPath, { withFileTypes: true });
			const results: SandboxDirectoryEntry[] = [];

			for (const entry of entries) {
				const entryPath = resolve(fullPath, entry.name);
				const entryStat = await fsStat(entryPath);
				results.push({
					name: entry.name,
					isDirectory: entry.isDirectory(),
					size: entry.isFile() ? entryStat.size : undefined,
					modifiedAt: entryStat.mtime.toISOString(),
				});
			}

			return results;
		} catch {
			return null;
		}
	}

	async stat(path: string): Promise<SandboxStatResult | null> {
		this.assertNotDestroyed();
		const fullPath = this.resolveCheckoutPath(path);

		try {
			const stats = await fsStat(fullPath);
			return {
				isFile: stats.isFile(),
				isDirectory: stats.isDirectory(),
				size: stats.size,
				modifiedAt: stats.mtime.toISOString(),
			};
		} catch {
			return null;
		}
	}

	async deleteFile(path: string): Promise<boolean> {
		this.assertNotDestroyed();
		const fullPath = this.resolveCheckoutPath(path);

		try {
			await unlink(fullPath);
			return true;
		} catch {
			return false;
		}
	}

	// ------------------------------------------------------------------------
	// OVNFS-specific: Get the diff of changes
	// ------------------------------------------------------------------------

	/**
	 * Get the git diff of all changes made in this checkout.
	 * Returns undefined if the daemon doesn't support binary diffs.
	 */
	async getDiff(): Promise<string | undefined> {
		if (!this.socket || !this.checkoutName) {
			throw new Error("Sandbox is not connected to ovnfs daemon");
		}

		try {
			const reply = await callOvnfs<OvnfsDiffResponse>(this.socket, "diff", {
				checkout: this.checkoutName,
				binary: true,
			});
			if (!reply.binary) return undefined;
			return reply.patch ?? "";
		} catch (err) {
			if (err instanceof Error && err.message.includes("unsupported")) {
				return undefined;
			}
			throw err;
		}
	}

	// ------------------------------------------------------------------------
	// Lifecycle
	// ------------------------------------------------------------------------

	async stop(): Promise<void> {
		for (const pid of this.spawnedProcesses) {
			try {
				process.kill(pid, "SIGTERM");
			} catch {
				// Process already exited
			}
		}
		this.spawnedProcesses.clear();
	}

	async destroy(): Promise<void> {
		// Kill spawned processes
		for (const pid of this.spawnedProcesses) {
			try {
				process.kill(pid, "SIGKILL");
			} catch {
				// Process already exited
			}
		}
		this.spawnedProcesses.clear();

		// Remove the checkout
		if (this.socket && this.checkoutName) {
			try {
				await callOvnfs(this.socket, "rm", {
					checkout: this.checkoutName,
				});
			} catch {
				// Checkout may already be removed
			}
		}

		this.socket = null;
		this.checkoutName = null;
		this.destroyed = true;
	}

	// ------------------------------------------------------------------------
	// Security
	// ------------------------------------------------------------------------

	restricted(): SandboxSession {
		return new Proxy(this, {
			get: (target, prop) => {
				if (prop === "stop" || prop === "destroy") {
					return () => {
						throw new Error(
							"Lifecycle methods are not available on a restricted sandbox",
						);
					};
				}
				return Reflect.get(target, prop);
			},
		});
	}

	// ------------------------------------------------------------------------
	// Internal Helpers
	// ------------------------------------------------------------------------

	private assertNotDestroyed(): void {
		if (this.destroyed) {
			throw new Error("Sandbox has been destroyed");
		}
	}

	private resolveCheckoutPath(path: string): string {
		const fullPath = isAbsolute(path) ? path : resolve(this.checkoutPath, path);

		const relativePath = relative(this.checkoutPath, fullPath);
		if (relativePath.startsWith("..")) {
			throw new Error(
				`Path outside sandbox checkout: ${path}. ` +
					`Checkout: ${this.checkoutPath}`,
			);
		}

		return fullPath;
	}
}

// ============================================================================
// Factory
// ============================================================================

/** Extended config for OVNFS sandbox. */
export interface OvnfsSandboxConfig extends SandboxConfig {
	/** Override the ovnfs binary path. Defaults to OVNFS_PATH env var or PATH. */
	ovnfsPath?: string;
}

/**
 * Create an OVNFS sandbox, isolating the workspace via copy-on-write checkout.
 *
 * Auto-detects the ovnfs binary and starts the daemon if needed.
 * Throws if ovnfs is not installed or the daemon fails to start.
 *
 * @example
 * ```typescript
 * const sandbox = await createOvnfsSandbox({
 *   workspacePath: "/path/to/project",
 * });
 *
 * // Run commands in the isolated checkout
 * const result = await sandbox.run({ command: "git", args: ["status"] });
 *
 * // Get the diff
 * const diff = await sandbox.getDiff();
 *
 * // Clean up
 * await sandbox.destroy();
 * ```
 */
export async function createOvnfsSandbox(
	config: OvnfsSandboxConfig,
): Promise<OvnfsSandbox> {
	const workspacePath = resolve(config.workspacePath);

	// Find the ovnfs binary
	const command = config.ovnfsPath || (await findOvnfsBinary());
	if (!command) {
		throw new Error(
			"ovnfs binary not found. Install ovnfs or set OVNFS_PATH to the ovnfs binary. " +
				"If OMP1 is installed, ovnfs should be available. " +
				"Fall back to JustBashSandbox for path-restricted isolation without ovnfs.",
		);
	}

	// Check for a running daemon first
	let socket = await findRunningOvnfs(command);

	// Start the daemon if no running daemon
	if (!socket) {
		socket = await startOvnfsDaemon(command);
	}

	// Generate a unique checkout name
	const name = checkoutName();

	// Create the checkout
	let checkoutPath: string;
	try {
		const reply = await callOvnfs<OvnfsNewResponse>(socket, "new", {
			dir: workspacePath,
			name,
		});
		checkoutPath = reply.checkout.path;
	} catch (err) {
		throw new Error(
			`ovnfs checkout failed: ${err instanceof Error ? err.message : String(err)}. ` +
				`Set isolation.backend to a native backend to bypass ovnfs.`,
		);
	}

	return new OvnfsSandbox(workspacePath, checkoutPath, command, socket, name);
}

/**
 * Check if ovnfs is available on this system.
 * Returns the path to the binary, or null if not found.
 */
export async function isOvnfsAvailable(): Promise<string | null> {
	return findOvnfsBinary();
}
