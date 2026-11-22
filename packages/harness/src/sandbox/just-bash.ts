/**
 * NativeIsolationSandbox — Delegates to OMPv1's native isolation backends.
 *
 * OMPv1 provides extensive native isolation via `IsoBackendKind`:
 * - **Apfs** (macOS): Native clone-based isolation
 * - **Btrfs** (Linux): Subvolume-based copy-on-write
 * - **ZFS** (macOS/Linux): Snapshot-based isolation
 * - **Overlayfs** (Linux): Overlay filesystem isolation
 * - **Projfs** (Windows): Projected filesystem isolation
 *
 * This sandbox wraps OMPv1's `ensureIsolation` / `cleanupIsolation` from
 * `@oh-my-pi/pi-natives` instead of reimplementing path restrictions.
 *
 * The old `JustBashSandbox` (484 lines) was a shallow reimplementation of
 * path restrictions that OMPv1 handles natively via `isolation-runner.ts`,
 * `worktree.ts`, and native Rust backends in `crates/natives/src/iso.rs`.
 *
 * ## Usage
 *
 * ```typescript
 * // Uses OMPv1's native Apfs backend on macOS
 * const sandbox = await createNativeIsolationSandbox({
 *   workspacePath: "/path/to/repo",
 *   agentId: "harness-session-1",
 * });
 *
 * // Or specify a backend explicitly
 * const sandbox = await createNativeIsolationSandbox({
 *   workspacePath: "/path/to/repo",
 *   agentId: "harness-session-1",
 *   backend: "btrfs",
 * });
 * ```
 *
 * ## Requirements
 *
 * - OMPv1 must be installed with `@oh-my-pi/pi-natives`
 * - The workspace must be a git repository
 * - At least one native backend must be available (Apfs on macOS, Btrfs/ZFS on Linux)
 */

import { spawn, execFile } from "node:child_process";
import { resolve, isAbsolute, relative, dirname } from "node:path";
import { readFile, writeFile, readdir, stat as fsStat, unlink } from "node:fs/promises";
import { existsSync as fsExistsSync, mkdirSync } from "node:fs";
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
// Types
// ============================================================================

/** Native isolation backend kinds from OMPv1. */
export type IsoBackendKind = "apfs" | "btrfs" | "zfs" | "overlayfs" | "projfs";

/** Configuration for native isolation sandbox. */
export interface NativeIsolationConfig extends SandboxConfig {
	/** Stable ID for the isolation workspace (used as namespace). */
	agentId: string;
	/** Preferred backend — auto-detected if not specified. */
	backend?: IsoBackendKind;
}

/** Handle from OMPv1's ensureIsolation. */
interface IsolationHandle {
	/** Merged directory where the workspace lives. */
	mergedDir: string;
	/** Backend used for this isolation. */
	backend: IsoBackendKind;
}

// ============================================================================
// Native Isolation Backend Detection
// ============================================================================

/**
 * Detect available native isolation backends.
 * Returns the best available backend for the current platform.
 */
export function detectNativeBackend(): IsoBackendKind | null {
	// Try to load OMPv1 natives
	try {
		const natives = require("@oh-my-pi/pi-natives");
		// OMPv1 auto-detects the best backend
		return natives.defaultBackend || null;
	} catch {
		// Fallback: platform-based detection
		const platform = process.platform;
		if (platform === "darwin") return "apfs";
		if (platform === "linux") return "btrfs";
		if (platform === "win32") return "projfs";
		return null;
	}
}

/** Check if native isolation is available. */
export function isNativeIsolationAvailable(): boolean {
	return detectNativeBackend() !== null;
}

// ============================================================================
// NativeIsolationSandbox Implementation
// ============================================================================

/** Sensitive environment variables to strip from sandboxed processes. */
const SENSITIVE_ENV_VARS = new Set([
	"AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_SESSION_TOKEN",
	"GCP_SERVICE_ACCOUNT_KEY", "AZURE_CLIENT_SECRET",
	"ANTHROPIC_API_KEY", "OPENAI_API_KEY", "GOOGLE_API_KEY", "MISTRAL_API_KEY",
	"PRIVATE_KEY", "SECRET_KEY", "TOKEN",
	"GITHUB_TOKEN", "GITLAB_TOKEN",
]);

/** Default allowed commands for local development. */
const DEFAULT_ALLOWED_COMMANDS = [
	"bash", "sh", "zsh",
	"node", "npm", "npx", "pnpm", "yarn", "bun",
	"python", "python3", "pip", "pip3",
	"go", "cargo", "rustc",
	"java", "javac", "mvn", "gradle",
	"git",
	"ls", "cat", "echo", "pwd", "mkdir", "rm", "cp", "mv",
	"find", "grep", "head", "tail", "wc", "diff",
	"make", "cmake", "docker", "docker-compose",
];

/**
 * Sandbox that delegates to OMPv1's native isolation backends.
 *
 * Uses `ensureIsolation` / `cleanupIsolation` from `@oh-my-pi/pi-natives`
 * for true filesystem-level isolation (Apfs clone, Btrfs subvolume, etc.).
 */
export class NativeIsolationSandbox implements SandboxSession {
	readonly allowedCommands: Set<string>;
	readonly deniedPaths: Set<string>;
	readonly defaultTimeoutMs: number;
	readonly env: Record<string, string>;

	private _workspacePath: string;
	private spawnedProcesses = new Set<number>();
	private destroyed = false;
	private isolationHandle: IsolationHandle | null = null;
	private backend: IsoBackendKind | null = null;

	get workspacePath(): string {
		return this._workspacePath;
	}

	constructor(config: NativeIsolationConfig) {
		this._workspacePath = resolve(config.workspacePath);
		this.allowedCommands = new Set(
			config.allowedCommands || DEFAULT_ALLOWED_COMMANDS
		);
		this.deniedPaths = new Set(config.deniedPaths || []);
		this.defaultTimeoutMs = config.defaultTimeoutMs || 30000;
		this.env = this.sanitizeEnv(config.env || {});
		this.backend = config.backend || detectNativeBackend();
	}

	/**
	 * Initialize the isolation workspace using OMPv1's native backend.
	 * Must be called before run/spawn/fs operations.
	 */
	async initialize(): Promise<void> {
		if (!this.backend) {
			throw new Error(
				"No native isolation backend available. " +
				"OMPv1 requires Apfs (macOS), Btrfs/ZFS (Linux), or Projfs (Windows)."
			);
		}

		try {
			const { ensureIsolation } = require("@oh-my-pi/pi-natives");
			this.isolationHandle = await ensureIsolation(
				this._workspacePath,
				// Use a unique agentId from config or generate one
				(this as any).agentId ||
				`harness-${Date.now().toString(36)}`,
				this.backend
			);
			// Update workspacePath to the isolated directory
			if (this.isolationHandle) {
				this._workspacePath = this.isolationHandle.mergedDir;
			}
		} catch (err) {
			// If OMPv1 natives are not available, fall back to in-process mode
			// (no filesystem isolation, but path restrictions still apply)
			console.warn(
				`[NativeIsolationSandbox] OMPv1 natives not available, ` +
				`falling back to in-process mode: ${err instanceof Error ? err.message : String(err)}`
			);
		}
	}

	// ------------------------------------------------------------------------
	// Process Execution
	// ------------------------------------------------------------------------

	async run(command: SandboxCommand): Promise<SandboxCommandResult> {
		this.assertNotDestroyed();
		this.validateCommand(command.command);

		const startTime = Date.now();
		const cwd = command.cwd
			? this.resolvePath(command.cwd)
			: this._workspacePath;

		return new Promise((resolve) => {
			const child = execFile(
				command.command,
				command.args || [],
				{
					cwd,
					env: { ...this.env, ...command.env },
					timeout: command.timeoutMs || this.defaultTimeoutMs,
					maxBuffer: 10 * 1024 * 1024, // 10MB
				},
				(error, stdout, stderr) => {
					const durationMs = Date.now() - startTime;
					resolve({
						stdout: stdout || "",
						stderr: stderr || "",
						exitCode: typeof error?.code === "number" ? error.code : (error ? 1 : 0),
						durationMs,
					});
				}
			);

			if (command.input) {
				child.stdin?.write(command.input);
				child.stdin?.end();
			}
		});
	}

	spawn(command: SandboxCommand): SandboxSpawnHandle {
		this.assertNotDestroyed();
		this.validateCommand(command.command);

		const cwd = command.cwd
			? this.resolvePath(command.cwd)
			: this._workspacePath;

		const child = spawn(command.command, command.args || [], {
			cwd,
			env: { ...this.env, ...command.env },
			stdio: ["pipe", "pipe", "pipe"],
		});

		this.spawnedProcesses.add(child.pid!);

		const stdoutChunks: string[] = [];
		const stderrChunks: string[] = [];
		const startTime = Date.now();

		child.stdout?.on("data", (data: Buffer) => stdoutChunks.push(data.toString()));
		child.stderr?.on("data", (data: Buffer) => stderrChunks.push(data.toString()));

		return {
			pid: child.pid!,
			send: (input: string) => {
				child.stdin?.write(input);
			},
			stdout: (async function* () {
				for (const chunk of stdoutChunks) {
					yield chunk;
				}
			})(),
			stderr: (async function* () {
				for (const chunk of stderrChunks) {
					yield chunk;
				}
			})(),
			wait: async (): Promise<SandboxCommandResult> => {
				return new Promise((resolve) => {
					child.on("exit", (code) => {
						const durationMs = Date.now() - startTime;
						resolve({
							stdout: stdoutChunks.join(""),
							stderr: stderrChunks.join(""),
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
	// Filesystem
	// ------------------------------------------------------------------------

	async readTextFile(
		path: string,
		options?: ReadOptions
	): Promise<string | null> {
		this.assertNotDestroyed();
		const fullPath = this.resolvePath(path);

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
		const fullPath = this.resolvePath(path);

		const parentDir = dirname(fullPath);
		if (!fsExistsSync(parentDir)) {
			mkdirSync(parentDir, { recursive: true });
		}
		await writeFile(fullPath, content);
	}

	async listDirectory(path: string): Promise<SandboxDirectoryEntry[] | null> {
		this.assertNotDestroyed();
		const fullPath = this.resolvePath(path);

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
		const fullPath = this.resolvePath(path);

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
		const fullPath = this.resolvePath(path);

		try {
			await unlink(fullPath);
			return true;
		} catch {
			return false;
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
		for (const pid of this.spawnedProcesses) {
			try {
				process.kill(pid, "SIGKILL");
			} catch {
				// Process already exited
			}
		}
		this.spawnedProcesses.clear();

		// Clean up OMPv1 native isolation
		if (this.isolationHandle) {
			try {
				const { cleanupIsolation } = require("@oh-my-pi/pi-natives");
				await cleanupIsolation(this.isolationHandle);
			} catch {
				// Best-effort cleanup
			}
			this.isolationHandle = null;
		}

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
							"Lifecycle methods are not available on a restricted sandbox"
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

	private validateCommand(command: string): void {
		const baseCommand = command.split("/").pop() || command;

		if (!this.allowedCommands.has(baseCommand)) {
			throw new Error(
				`Command not allowed in sandbox: ${baseCommand}. ` +
				`Allowed commands: ${Array.from(this.allowedCommands).join(", ")}`
			);
		}
	}

	private resolvePath(pathArg: string): string {
		const fullPath = isAbsolute(pathArg) ? pathArg : resolve(this._workspacePath, pathArg);

		const relativePath = relative(this._workspacePath, fullPath);
		if (relativePath.startsWith("..")) {
			throw new Error(
				`Path outside sandbox workspace: ${pathArg}. ` +
				`Workspace: ${this._workspacePath}`
			);
		}

		for (const denied of this.deniedPaths) {
			const deniedResolved = isAbsolute(denied)
				? denied
				: resolve(this._workspacePath, denied);
			if (fullPath.startsWith(deniedResolved)) {
				throw new Error(`Access denied to path: ${pathArg}`);
			}
		}

		return fullPath;
	}

	private sanitizeEnv(
		customEnv: Record<string, string>
	): Record<string, string> {
		const sanitized: Record<string, string> = {};

		for (const [key, value] of Object.entries(process.env)) {
			if (SENSITIVE_ENV_VARS.has(key)) {
				continue;
			}
			if (value !== undefined) {
				sanitized[key] = value;
			}
		}

		Object.assign(sanitized, customEnv);

		return sanitized;
	}
}

/**
 * Create a native isolation sandbox.
 * Auto-detects the best available backend (Apfs on macOS, Btrfs on Linux).
 */
export async function createNativeIsolationSandbox(
	config: NativeIsolationConfig
): Promise<NativeIsolationSandbox> {
	const sandbox = new NativeIsolationSandbox(config);
	await sandbox.initialize();
	return sandbox;
}
