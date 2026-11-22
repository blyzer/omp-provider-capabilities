/**
 * Sandbox abstraction layer for isolated harness execution.
 *
 * Provides isolated execution environments for harness processes, enabling:
 * - Per-task filesystem isolation
 * - Security isolation (agents can't affect the host)
 * - Parallel execution without conflicts
 *
 * Follows the AI SDK's `Experimental_SandboxSession` interface for compatibility,
 * but is implemented as our own abstraction with multiple provider backends.
 *
 * ## Sandbox Providers
 *
 * | Provider | Isolation Level | Use Case |
 * |---|---|---|
 * | **NativeIsolationSandbox** | Apfs/Btrfs/ZFS clone | OMPv1 native isolation (preferred) |
 * | **OvnfsSandbox** | Copy-on-write checkout | Filesystem isolation, native to OMP1 |
 * | **E2BSandbox** | Firecracker microVM | Execution isolation (E2B cloud or VibeMon self-hosted) |
 * | **VercelSandbox** | VM isolation | Production use via `@ai-sdk/sandbox-vercel` |
 *
 * ## OMPv1 Native Isolation
 *
 * The `native` provider delegates to OMPv1's `IsoBackendKind` backends:
 * - **Apfs** (macOS): Native clone-based isolation
 * - **Btrfs** (Linux): Subvolume-based copy-on-write
 * - **ZFS** (macOS/Linux): Snapshot-based isolation
 * - **Overlayfs** (Linux): Overlay filesystem isolation
 * - **Projfs** (Windows): Projected filesystem isolation
 *
 * This is the preferred provider when running inside OMPv1, as it provides
 * true filesystem-level isolation without VM overhead.
 *
 * ## Two-Layer Isolation
 *
 * For full isolation matching Vercel AI SDK harness capabilities, combine:
 * - **OVNFS** for filesystem isolation (copy-on-write checkouts)
 * - **VibeMon/E2B** for execution isolation (hardware-virtualized microVMs)
 *
 * VibeMon (`stencil-hq/vibemon`) is created by the OMP team and speaks the
 * E2B API, so the E2B SDK works with both E2B cloud and self-hosted VibeMon.
 *
 * ## Example
 *
 * ```typescript
 * import { createSandbox, isNativeIsolationAvailable } from "@omp-provider-capabilities/harness";
 *
 * // Prefer OMPv1 native isolation, fall back to OVNFS or in-process
 * let provider: string;
 * if (isNativeIsolationAvailable()) {
 *   provider = "native";
 * } else {
 *   provider = "ovnfs";
 * }
 * const sandbox = await createSandbox({
 *   provider,
 *   workspacePath: "/path/to/project",
 *   agentId: "harness-session-1",
 * });
 *
 * // Run a command in isolation
 * const result = await sandbox.run({ command: "npm", args: ["install"] });
 * console.log(result.stdout);
 *
 * // Read a file
 * const content = await sandbox.readTextFile("package.json");
 *
 * // Clean up
 * await sandbox.destroy();
 * ```
 */

// ============================================================================
// Sandbox Types
// ============================================================================

/** Options for reading a file. */
export interface ReadOptions {
	/** Encoding for the file content. Defaults to "utf-8". */
	encoding?: "utf-8" | "base64";
}

/** Result of a command execution. */
export interface SandboxCommandResult {
	/** Standard output. */
	stdout: string;
	/** Standard error. */
	stderr: string;
	/** Exit code. */
	exitCode: number;
	/** Duration in milliseconds. */
	durationMs: number;
}

/** A command to run in the sandbox. */
export interface SandboxCommand {
	/** Command to execute. */
	command: string;
	/** Arguments. */
	args?: string[];
	/** Working directory. Defaults to sandbox root. */
	cwd?: string;
	/** Environment variables. Merged with sandbox defaults. */
	env?: Record<string, string>;
	/** Timeout in milliseconds. Defaults to 30000. */
	timeoutMs?: number;
	/** Input to pipe to stdin. */
	input?: string;
}

/** A handle for a spawned (long-running) process. */
export interface SandboxSpawnHandle {
	/** Process ID. */
	pid: number;
	/** Send input to stdin. */
	send(input: string): void;
	/** Read stdout (async iterable). */
	stdout: AsyncIterable<string>;
	/** Read stderr (async iterable). */
	stderr: AsyncIterable<string>;
	/** Wait for process to exit. */
	wait(): Promise<SandboxCommandResult>;
	/** Kill the process. */
	kill(signal?: string): void;
}

/** Directory entry listing. */
export interface SandboxDirectoryEntry {
	/** File or directory name. */
	name: string;
	/** Whether it's a directory. */
	isDirectory: boolean;
	/** Size in bytes (for files). */
	size?: number;
	/** Last modified time (ISO 8601). */
	modifiedAt?: string;
}

/** File or directory stat result. */
export interface SandboxStatResult {
	/** Whether it's a file. */
	isFile: boolean;
	/** Whether it's a directory. */
	isDirectory: boolean;
	/** Size in bytes. */
	size: number;
	/** Last modified time (ISO 8601). */
	modifiedAt: string;
}

/** Configuration for creating a sandbox. */
export interface SandboxConfig {
	/** Sandbox provider. */
	provider: "native" | "ovnfs" | "vercel" | "e2b";
	/** Workspace path to isolate. */
	workspacePath: string;
	/** Stable ID for the isolation workspace (required for "native" provider). */
	agentId?: string;
	/** Allowed commands (for native provider). */
	allowedCommands?: string[];
	/** Deny list of paths (for native provider). */
	deniedPaths?: string[];
	/** Environment variables. */
	env?: Record<string, string>;
	/** Default timeout for commands in milliseconds. */
	defaultTimeoutMs?: number;
}

/**
 * Isolated execution environment for harness processes.
 */
export interface SandboxSession {
	workspacePath: string;
	run(command: SandboxCommand): Promise<SandboxCommandResult>;
	spawn(command: SandboxCommand): SandboxSpawnHandle;
	readTextFile(path: string, options?: ReadOptions): Promise<string | null>;
	writeTextFile(path: string, content: string): Promise<void>;
	listDirectory(path: string): Promise<SandboxDirectoryEntry[] | null>;
	stat(path: string): Promise<SandboxStatResult | null>;
	deleteFile(path: string): Promise<boolean>;
	stop(): Promise<void>;
	destroy(): Promise<void>;
	restricted(): SandboxSession;
}

/** Factory to create a sandbox session. */
export async function createSandbox(config: SandboxConfig): Promise<SandboxSession> {
	switch (config.provider) {
		case "native":
			return createNativeIsolationSandbox(config);
		case "ovnfs":
			return createOvnfsSandbox(config);
		case "vercel":
			return createVercelSandbox(config);
		case "e2b":
			return createE2BSandbox(config);
		default:
			throw new Error(`Unknown sandbox provider: ${config.provider}`);
	}
}

// ============================================================================
// Provider Factories
// ============================================================================

async function createNativeIsolationSandbox(config: SandboxConfig): Promise<SandboxSession> {
	const { createNativeIsolationSandbox: _create } = require("./sandbox/just-bash");
	return _create({ ...config, agentId: config.agentId || `harness-${Date.now().toString(36)}` });
}

async function createOvnfsSandbox(config: SandboxConfig): Promise<SandboxSession> {
	const { createOvnfsSandbox: _createOvnfsSandbox } = require("./sandbox/ovnfs");
	return _createOvnfsSandbox(config);
}

async function createVercelSandbox(config: SandboxConfig): Promise<SandboxSession> {
	// Optional peer dependency - only available if installed
	let VercelSandbox;
	try {
		const mod = require("./sandbox/vercel");
		VercelSandbox = mod.VercelSandbox;
	} catch {
		throw new Error(
			"Vercel sandbox provider requires @ai-sdk/sandbox-vercel to be installed. " +
				"Run: npm install @ai-sdk/sandbox-vercel"
		);
	}
	return new VercelSandbox(config);
}

async function createE2BSandbox(config: SandboxConfig): Promise<SandboxSession> {
	// Optional peer dependency - only available if installed
	let E2BSandbox;
	try {
		const mod = require("./sandbox/e2b");
		E2BSandbox = mod.E2BSandbox;
	} catch {
		throw new Error(
			"E2B sandbox provider requires @e2b/ai-sdk-sandbox to be installed. " +
				"Run: npm install @e2b/ai-sdk-sandbox"
		);
	}
	return new E2BSandbox(config);
}
