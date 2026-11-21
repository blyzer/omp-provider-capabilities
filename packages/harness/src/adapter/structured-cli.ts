/**
 * Base class for structured CLI harness adapters.
 *
 * Most coding-agent harnesses expose a CLI with JSON output that follows
 * a common pattern: spawn a process, parse NDJSON from stdout, handle
 * SIGINT for cancellation, and deliver normalized events.
 *
 * Subclasses only need to provide:
 * - CLI argument construction (buildCliArgs)
 * - Event type normalization (normalizeEvent)
 * - Capabilities (capabilities)
 * - Optional: resume logic, approval forwarding
 */

import { spawn, type ChildProcess } from "node:child_process";
import { createInterface, type Interface as ReadLineInterface } from "node:readline";
import type { HarnessDriver } from "../driver";
import type {
	HarnessCapabilities,
	HarnessSession,
	HarnessTaskRequest,
	HarnessInput,
	HarnessEvent,
	HarnessStatus,
	ApprovalDecision,
} from "../types";

// ============================================================================
// Abstract JSON Frame
// ============================================================================

/** Generic JSON output frame from a structured CLI harness. */
export interface CliJsonFrame {
	type: string;
	[key: string]: unknown;
}

// ============================================================================
// Base Configuration
// ============================================================================

/** Base configuration for structured CLI adapters. */
export interface StructuredCliConfig {
	/** Path to the executable. Defaults to the harness ID. */
	executable?: string;
}

// ============================================================================
// StructuredCliAdapter Base Class
// ============================================================================

/**
 * Abstract base class for harnesses controlled via structured CLI.
 *
 * Handles: process spawning, JSON line parsing, event delivery,
 * cancellation via SIGINT, session lifecycle, and cleanup.
 *
 * Subclasses override: buildCliArgs, normalizeEvent, capabilities,
 * and optionally: resume, approve, buildResumeArgs.
 */
export abstract class StructuredCliAdapter implements HarnessDriver {
	public abstract readonly id: string;
	public abstract readonly name: string;

	protected config: StructuredCliConfig;
	protected processes = new Map<string, ChildProcess>();
	protected readlines = new Map<string, ReadLineInterface>();
	protected sessions = new Map<string, HarnessSession>();
	protected eventConsumers = new Map<
		string,
		Set<{ resolve: (event: HarnessEvent) => void }>
	>();
	protected turnNumbers = new Map<string, number>();

	constructor(config: StructuredCliConfig = {}) {
		this.config = config;
	}

	// ========================================================================
	// Abstract methods — subclasses must implement
	// ========================================================================

	/** Return the capabilities supported by this harness. */
	public abstract capabilities(): HarnessCapabilities;

	/**
	 * Build the CLI arguments for starting a new session.
	 * @param request The task request
	 */
	protected abstract buildCliArgs(request: HarnessTaskRequest): string[];

	/**
	 * Normalize a harness-specific JSON frame to a HarnessEvent.
	 * Return null for unrecognized frame types.
	 */
	protected abstract normalizeEvent(
		sessionId: string,
		frame: CliJsonFrame,
	): HarnessEvent | null;

	// ========================================================================
	// Default implementations — subclasses may override
	// ========================================================================

	/** Get the executable path. */
	protected getExecutable(): string {
		return this.config.executable || this.id;
	}

	/** Get the session ID prefix. */
	protected sessionIdPrefix(): string {
		return this.id.replace(/[^a-z0-9]/g, "-");
	}

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `${this.sessionIdPrefix()}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		const executable = this.getExecutable();
		const cliArgs = this.buildCliArgs(request);

		const childEnv = {
			...globalThis.process.env,
			...(request.env || {}),
		};

		const childProcess = spawn(executable, cliArgs, {
			cwd: request.workspacePath || globalThis.process.cwd(),
			env: childEnv,
			stdio: ["pipe", "pipe", "inherit"],
		});

		const readline = createInterface({
			input: childProcess.stdout!,
			crlfDelay: Number.POSITIVE_INFINITY,
		});

		this.processes.set(sessionId, childProcess);
		this.readlines.set(sessionId, readline);
		this.turnNumbers.set(sessionId, 0);

		const session: HarnessSession = {
			id: sessionId,
			harnessId: this.id,
			state: "running",
			createdAt: now,
			updatedAt: now,
			ompTaskId: request.ompTaskId,
			workspacePath: request.workspacePath,
			processId: childProcess.pid,
		};

		this.sessions.set(sessionId, session);
		this.startReading(sessionId, readline, childProcess);

		return session;
	}

	async send(_session: HarnessSession, _input: HarnessInput): Promise<void> {
		throw new Error(
			`Harness "${this.id}" does not support live steering`,
		);
	}

	async *events(session: HarnessSession): AsyncIterable<HarnessEvent> {
		if (!this.eventConsumers.has(session.id)) {
			this.eventConsumers.set(session.id, new Set());
		}
		const consumers = this.eventConsumers.get(session.id)!;

		for (;;) {
			const event = await new Promise<HarnessEvent>((resolve) => {
				const entry = { resolve };
				consumers.add(entry as any);
			});

			yield event;

			if (
				event.type === "session_cancelled" ||
				event.type === "session_terminated"
			) {
				break;
			}
		}
	}

	async status(session: HarnessSession): Promise<HarnessStatus> {
		const turnNumber = this.turnNumbers.get(session.id) || 0;

		return {
			state: session.state,
			turnActive: session.state === "running",
			turnNumber,
		};
	}

	async cancel(session: HarnessSession): Promise<void> {
		const process = this.processes.get(session.id);
		if (process) {
			process.kill("SIGINT");
		}

		session.state = "cancelled";
		session.updatedAt = new Date().toISOString();
	}

	async resume(_session: HarnessSession): Promise<HarnessSession> {
		throw new Error(
			`Harness "${this.id}" does not support session resumption`,
		);
	}

	async approve(
		_session: HarnessSession,
		_decision: ApprovalDecision,
	): Promise<void> {
		console.warn(
			`Harness "${this.id}" does not support runtime approval forwarding`,
		);
	}

	async dispose(): Promise<void> {
		for (const [id, process] of this.processes) {
			process.kill("SIGTERM");
			const sess = this.sessions.get(id);
			if (sess && sess.state !== "terminated") {
				sess.state = "terminated" as const;
				sess.updatedAt = new Date().toISOString();
			}
		}
		this.processes.clear();
		this.readlines.clear();
		this.sessions.clear();
		this.eventConsumers.clear();
		this.turnNumbers.clear();
	}

	// ========================================================================
	// Internal Methods
	// ========================================================================

	protected startReading(
		sessionId: string,
		readline: ReadLineInterface,
		process: ChildProcess,
	): void {
		readline.on("line", (line: string) => {
			try {
				const frame = JSON.parse(line) as CliJsonFrame;
				const event = this.normalizeEvent(sessionId, frame);
				if (event) {
					this.deliverEvent(sessionId, event);
				}
			} catch {
				// Ignore non-JSON lines
			}
		});

		process.on("exit", (code) => {
			this.processes.delete(sessionId);
			readline.close();

			const session = this.sessions.get(sessionId);
			if (session) {
				session.state = code === 0 ? "completed" : "terminated";
				session.updatedAt = new Date().toISOString();

				this.deliverEvent(sessionId, {
					type: "session_terminated",
					timestamp: new Date().toISOString(),
					sessionId,
					exitCode: code,
				} as any);
			}
		});
	}

	protected deliverEvent(sessionId: string, event: HarnessEvent): void {
		const consumers = this.eventConsumers.get(sessionId);
		if (!consumers || consumers.size === 0) return;

		const consumer = consumers.values().next().value;
		if (consumer) {
			consumer.resolve(event);
		}
	}

	protected makeTurnEvent(sessionId: string, frame: CliJsonFrame, type: string, extra: Record<string, unknown> = {}): HarnessEvent {
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		return {
			timestamp: new Date().toISOString(),
			sessionId,
			original: frame,
			type,
			turnId: `turn-${turnNumber}`,
			...extra,
		} as HarnessEvent;
	}
}
