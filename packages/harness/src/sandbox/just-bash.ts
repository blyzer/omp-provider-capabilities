/**
 * JustBashSandbox — In-process sandbox using Node.js child_process.
 *
 * Provides isolation through workspace path restrictions and command allowlisting,
 * without the overhead of a VM. Suitable for local development where full VM
 * isolation is not required.
 *
 * ## Security Model
 *
 * - **Path restrictions**: All file operations are confined to the workspace path.
 *   Attempts to access paths outside the workspace are rejected.
 * - **Command allowlist**: Only explicitly allowed commands can be executed.
 * - **Environment isolation**: Sensitive environment variables are stripped.
 * - **Process timeout**: Commands are killed after the configured timeout.
 *
 * ## Limitations
 *
 * - No process namespace isolation — processes run as the same user.
 * - No network isolation — processes have full network access.
 * - No filesystem isolation — processes can see the entire filesystem, but
 *   file operations through the sandbox API are restricted.
 *
 * For production use, prefer VercelSandbox or E2BSandbox for true VM isolation.
 */

import { spawn, execFile } from "node:child_process";
import { resolve, isAbsolute, relative, dirname } from "node:path";
import { readFile, writeFile, readdir, stat as fsStat, unlink } from "node:fs/promises";
import { existsSync as fsExistsSync } from "node:fs";
import type {
	ReadOptions,
	SandboxCommand,
	SandboxCommandResult,
	SandboxConfig,
	SandboxDirectoryEntry,
	SandboxSpawnHandle,
	SandboxStatResult,
} from "../sandbox";

// ============================================================================
// SandboxSession Interface
// ============================================================================

/**
 * Isolated execution environment for harness processes.
 *
 * This interface mirrors the AI SDK's `Experimental_SandboxSession` for compatibility.
 */
export interface SandboxSession {
	/** The workspace root path of this sandbox. */
	workspacePath: string;

	// Process execution
	/** Run a command and wait for it to complete. */
	run(command: SandboxCommand): Promise<SandboxCommandResult>;
	/** Spawn a long-running process. */
	spawn(command: SandboxCommand): SandboxSpawnHandle;

	// Filesystem
	/** Read a file as text. Returns null if the file doesn't exist. */
	readTextFile(path: string, options?: ReadOptions): Promise<string | null>;
	/** Write text to a file. Creates parent directories if needed. */
	writeTextFile(path: string, content: string): Promise<void>;
	/** List directory entries. Returns null if the path doesn't exist. */
	listDirectory(path: string): Promise<SandboxDirectoryEntry[] | null>;
	/** Get file/directory stats. Returns null if the path doesn't exist. */
	stat(path: string): Promise<SandboxStatResult | null>;
	/** Delete a file. Returns false if the file doesn't exist. */
	deleteFile(path: string): Promise<boolean>;

	// Lifecycle
	/** Stop the sandbox gracefully. */
	stop(): Promise<void>;
	/** Destroy the sandbox immediately, killing all processes. */
	destroy(): Promise<void>;

	// Security
	/** Return a restricted view without lifecycle controls (tool-safe). */
	restricted(): SandboxSession;
}

// ============================================================================
// JustBashSandbox Implementation
// ============================================================================

/** Sensitive environment variables to strip from sandboxed processes. */
const SENSITIVE_ENV_VARS = new Set([
	// Cloud provider keys
	"AWS_ACCESS_KEY_ID",
	"AWS_SECRET_ACCESS_KEY",
	"AWS_SESSION_TOKEN",
	"GCP_SERVICE_ACCOUNT_KEY",
	"AZURE_CLIENT_SECRET",
	// AI provider keys
	"ANTHROPIC_API_KEY",
	"OPENAI_API_KEY",
	"GOOGLE_API_KEY",
	"MISTRAL_API_KEY",
	// General secrets
	"PRIVATE_KEY",
	"SECRET_KEY",
	"TOKEN",
	// Git credentials
	"GITHUB_TOKEN",
	"GITLAB_TOKEN",
]);

/** Default allowed commands for local development. */
const DEFAULT_ALLOWED_COMMANDS = [
	// Shell
	"bash",
	"sh",
	"zsh",
	// Node.js
	"node",
	"npm",
	"npx",
	"pnpm",
	"yarn",
	"bun",
	// Python
	"python",
	"python3",
	"pip",
	"pip3",
	// Go
	"go",
	// Rust
	"cargo",
	"rustc",
	// Java
	"java",
	"javac",
	"mvn",
	"gradle",
	// Version control
	"git",
	// Utilities
	"ls",
	"cat",
	"echo",
	"pwd",
	"mkdir",
	"rm",
	"cp",
	"mv",
	"find",
	"grep",
	"head",
	"tail",
	"wc",
	"diff",
	"make",
	"cmake",
	"docker",
	"docker-compose",
];

export class JustBashSandbox implements SandboxSession {
	readonly workspacePath: string;
	readonly allowedCommands: Set<string>;
	readonly deniedPaths: Set<string>;
	readonly defaultTimeoutMs: number;
	readonly env: Record<string, string>;

	private spawnedProcesses = new Set<number>();
	private destroyed = false;

	constructor(config: SandboxConfig) {
		this.workspacePath = resolve(config.workspacePath);
		this.allowedCommands = new Set(
			config.allowedCommands || DEFAULT_ALLOWED_COMMANDS
		);
		this.deniedPaths = new Set(config.deniedPaths || []);
		this.defaultTimeoutMs = config.defaultTimeoutMs || 30000;
		this.env = this.sanitizeEnv(config.env || {});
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
			: this.workspacePath;

		return new Promise((resolve, reject) => {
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
  				exitCode: typeof error?.code === 'number' ? error.code : (error ? 1 : 0),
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
			: this.workspacePath;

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

		// Ensure parent directory exists
		const parentDir = dirname(fullPath);
		if (!fsExistsSync(parentDir)) {
			const { mkdirSync } = require("node:fs");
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
		// Gracefully kill all spawned processes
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
		// Force kill all spawned processes
		for (const pid of this.spawnedProcesses) {
			try {
				process.kill(pid, "SIGKILL");
			} catch {
				// Process already exited
			}
		}
		this.spawnedProcesses.clear();
		this.destroyed = true;
	}

	// ------------------------------------------------------------------------
	// Security
	// ------------------------------------------------------------------------

	restricted(): SandboxSession {
		// Return a proxy that blocks lifecycle methods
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
		// Extract the base command name (without path)
		const baseCommand = command.split("/").pop() || command;

		if (!this.allowedCommands.has(baseCommand)) {
			throw new Error(
				`Command not allowed in sandbox: ${baseCommand}. ` +
					`Allowed commands: ${Array.from(this.allowedCommands).join(", ")}`
			);
		}
	}

	private resolvePath(path: string): string {
		// Resolve the path relative to the workspace
		const fullPath = isAbsolute(path) ? path : resolve(this.workspacePath, path);

		// Check if the path is within the workspace
		const relativePath = relative(this.workspacePath, fullPath);
		if (relativePath.startsWith("..")) {
			throw new Error(
				`Path outside sandbox workspace: ${path}. ` +
					`Workspace: ${this.workspacePath}`
			);
		}

		// Check denied paths
		for (const denied of this.deniedPaths) {
			const deniedResolved = isAbsolute(denied)
				? denied
				: resolve(this.workspacePath, denied);
			if (fullPath.startsWith(deniedResolved)) {
				throw new Error(`Access denied to path: ${path}`);
			}
		}

		return fullPath;
	}

	private sanitizeEnv(
		customEnv: Record<string, string>
	): Record<string, string> {
		const sanitized: Record<string, string> = {};

		for (const [key, value] of Object.entries(process.env)) {
			// Skip sensitive variables
			if (SENSITIVE_ENV_VARS.has(key)) {
				continue;
			}
			if (value !== undefined) {
				sanitized[key] = value;
			}
		}

		// Merge custom environment variables
		Object.assign(sanitized, customEnv);

		return sanitized;
	}
}
