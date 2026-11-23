/**
 * Harness daemon for persistent session management.
 *
 * The daemon is an optional persistent process that manages long-running
 * harness sessions across MCP reconnects. It provides:
 *
 * - Session persistence across agent restarts
 * - State store for session IDs, progress, artifacts
 * - Idle timeout for automatic cleanup
 * - Maximum session limits
 *
 * The daemon is configured via `harness.daemon.*` settings:
 * - `enabled`: Enable/disable daemon (default: false)
 * - `timeout`: Idle timeout in seconds (default: 300)
 * - `maxSessions`: Maximum sessions (default: 10)
 * - `stateStorePath`: JSON state file path
 *
 * @example
 * ```typescript
 * import { HarnessDaemon } from "@omp-provider-capabilities/harness";
 *
 * const daemon = new HarnessDaemon({
 *   enabled: true,
 *   timeout: 300,
 *   maxSessions: 10,
 *   stateStorePath: "~/.omp/harness-state.json",
 * });
 *
 * await daemon.start();
 *
 * // Create a session managed by the daemon
 * const session = await daemon.createSession({ harnessId: "claude-code", task: "..." });
 *
 * // Resume a session after reconnect
 * const resumed = await daemon.resumeSession(session.id);
 * ```
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { randomUUID } from "node:crypto";

// ═══════════════════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════════════════

/** Session state stored by the daemon */
export interface DaemonSessionState {
	/** Unique session ID */
	id: string;
	/** Harness ID (e.g., "claude-code", "codex-app-server") */
	harnessId: string;
	/** Task description */
	task: string;
	/** Session status */
	status: "running" | "paused" | "completed" | "failed" | "cancelled";
	/** When the session was created */
	createdAt: number;
	/** Last activity timestamp */
	lastActivity: number;
	/** Session-specific metadata */
	metadata: Record<string, unknown>;
	/** Progress percentage (0-100) */
	progress: number;
	/** Error message if failed */
	error?: string;
}

/** Daemon configuration */
export interface HarnessDaemonConfig {
	/** Enable daemon process */
	enabled: boolean;
	/** Idle timeout in seconds (0 = never) */
	timeout: number;
	/** Maximum concurrent sessions */
	maxSessions: number;
	/** Path to JSON state store file */
	stateStorePath: string;
}

/** Daemon status */
export interface HarnessDaemonStatus {
	/** Whether the daemon is running */
	running: boolean;
	/** Number of active sessions */
	activeSessions: number;
	/** Maximum sessions */
	maxSessions: number;
	/** List of session IDs */
	sessionIds: string[];
}

// ═══════════════════════════════════════════════════════════════════════════
// Daemon Implementation
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Harness daemon that manages persistent sessions.
 *
 * The daemon stores session state in a JSON file and provides
 * session persistence across process restarts.
 */
export class HarnessDaemon {
	private config: HarnessDaemonConfig;
	private sessions = new Map<string, DaemonSessionState>();
	private timer: ReturnType<typeof setInterval> | null = null;
	private started = false;

	constructor(config: Partial<HarnessDaemonConfig> = {}) {
		this.config = {
			enabled: config.enabled ?? false,
			timeout: config.timeout ?? 300,
			maxSessions: config.maxSessions ?? 10,
			stateStorePath: config.stateStorePath ?? path.join(process.env.HOME || "", ".omp", "harness-state.json"),
		};
	}

	/**
	 * Start the daemon. Loads existing state from disk.
	 */
	async start(): Promise<void> {
		if (!this.config.enabled) {
			return;
		}

		if (this.started) {
			return;
		}

		// Load existing state
		await this.loadState();

		// Start cleanup timer
		if (this.config.timeout > 0) {
			this.timer = setInterval(() => {
				this.cleanupIdleSessions();
			}, 60_000); // Check every minute
		}

		this.started = true;
	}

	/**
	 * Stop the daemon. Saves state to disk.
	 */
	async stop(): Promise<void> {
		if (this.timer) {
			clearInterval(this.timer);
			this.timer = null;
		}

		await this.saveState();
		this.started = false;
	}

	/**
	 * Create a new session managed by the daemon.
	 */
	async createSession(options: {
		harnessId: string;
		task: string;
		metadata?: Record<string, unknown>;
	}): Promise<DaemonSessionState> {
		if (!this.started) {
			throw new Error("Daemon not started. Call start() first.");
		}

		// Check session limit
		if (this.sessions.size >= this.config.maxSessions) {
			// Evict oldest idle session
			this.evictOldestSession();
		}

		const now = Date.now();
		const session: DaemonSessionState = {
			id: randomUUID(),
			harnessId: options.harnessId,
			task: options.task,
			status: "running",
			createdAt: now,
			lastActivity: now,
			metadata: options.metadata ?? {},
			progress: 0,
		};

		this.sessions.set(session.id, session);
		await this.saveState();

		return session;
	}

	/**
	 * Get a session by ID.
	 */
	getSession(id: string): DaemonSessionState | undefined {
		return this.sessions.get(id);
	}

	/**
	 * Resume a session after reconnect.
	 */
	async resumeSession(id: string): Promise<DaemonSessionState | null> {
		const session = this.sessions.get(id);
		if (!session) {
			return null;
		}

		if (session.status === "completed" || session.status === "cancelled") {
			return null;
		}

		// Resume paused or failed sessions
		session.status = "running";
		session.lastActivity = Date.now();
		session.error = undefined;

		await this.saveState();
		return session;
	}

	/**
	 * Update session progress.
	 */
	async updateSession(id: string, updates: Partial<DaemonSessionState>): Promise<void> {
		const session = this.sessions.get(id);
		if (!session) {
			throw new Error(`Session ${id} not found`);
		}

		Object.assign(session, updates, { lastActivity: Date.now() });
		await this.saveState();
	}

	/**
	 * Cancel a session.
	 */
	async cancelSession(id: string): Promise<void> {
		const session = this.sessions.get(id);
		if (!session) {
			throw new Error(`Session ${id} not found`);
		}

		session.status = "cancelled";
		session.lastActivity = Date.now();
		await this.saveState();
	}

	/**
	 * Remove a session from the daemon.
	 */
	async removeSession(id: string): Promise<void> {
		this.sessions.delete(id);
		await this.saveState();
	}

	/**
	 * Get daemon status.
	 */
	getStatus(): HarnessDaemonStatus {
		const sessionIds = Array.from(this.sessions.keys());
		const activeSessions = Array.from(this.sessions.values()).filter(
			(s) => s.status === "running" || s.status === "paused",
		).length;

		return {
			running: this.started,
			activeSessions,
			maxSessions: this.config.maxSessions,
			sessionIds,
		};
	}

	/**
	 * List all sessions.
	 */
	listSessions(): DaemonSessionState[] {
		return Array.from(this.sessions.values());
	}

	/**
	 * Load state from disk.
	 */
	private async loadState(): Promise<void> {
		const resolvedPath = this.resolveStatePath();
		if (!fs.existsSync(resolvedPath)) {
			return;
		}

		try {
			const content = fs.readFileSync(resolvedPath, "utf-8");
			const data = JSON.parse(content);

			if (data.sessions) {
				for (const session of data.sessions) {
					this.sessions.set(session.id, session);
				}
			}
		} catch {
			// Corrupted state file - start fresh
			this.sessions.clear();
		}
	}

	/**
	 * Save state to disk.
	 */
	private async saveState(): Promise<void> {
		const resolvedPath = this.resolveStatePath();
		const dir = path.dirname(resolvedPath);

		if (!fs.existsSync(dir)) {
			fs.mkdirSync(dir, { recursive: true });
		}

		const data = {
			version: 1,
			savedAt: Date.now(),
			sessions: Array.from(this.sessions.values()),
		};

		const content = JSON.stringify(data, null, 2);
		fs.writeFileSync(resolvedPath, content, "utf-8");
	}

	/**
	 * Clean up idle sessions that have exceeded the timeout.
	 */
	private cleanupIdleSessions(): void {
		if (this.config.timeout <= 0) {
			return;
		}

		const now = Date.now();
		const timeoutMs = this.config.timeout * 1000;

		for (const [id, session] of this.sessions) {
			if (session.status === "running") {
				const idleTime = now - session.lastActivity;
				if (idleTime > timeoutMs) {
					session.status = "paused";
					session.metadata.pausedReason = "idle_timeout";
				}
			}
		}

		this.saveState();
	}

	/**
	 * Evict the oldest idle session to make room for new sessions.
	 */
	private evictOldestSession(): void {
		let oldestId: string | null = null;
		let oldestTime = Infinity;

		for (const [id, session] of this.sessions) {
			if (session.status === "paused" && session.lastActivity < oldestTime) {
				oldestTime = session.lastActivity;
				oldestId = id;
			}
		}

		if (oldestId) {
			this.sessions.delete(oldestId);
		} else {
			// No paused sessions, evict oldest running session
			for (const [id, session] of this.sessions) {
				if (session.createdAt < oldestTime) {
					oldestTime = session.createdAt;
					oldestId = id;
				}
			}

			if (oldestId) {
				this.sessions.delete(oldestId);
			}
		}
	}

	/**
	 * Resolve state store path (expand ~ to HOME).
	 */
	private resolveStatePath(): string {
		const p = this.config.stateStorePath;
		if (p.startsWith("~")) {
			return path.join(process.env.HOME || "", p.slice(1));
		}
		return p;
	}
}
