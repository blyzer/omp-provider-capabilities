/**
 * DeepSeek Harness (DSH) adapter.
 *
 * Controls DSH via its headless profile with JSON event streaming.
 * DSH is an open-source agent harness by DeepSeek AI (MIT license).
 *
 * DSH supports multiple profiles:
 * - `dsh --profile headless "job"` — One-shot with `--json` NDJSON events (used here)
 * - `dsh --profile acp` — ACP server over JSON-RPC stdio
 * - `dsh --profile sdk` — SDK over JSON-RPC stdio
 * - `dsh web` — Web UI
 *
 * The headless profile with `--json` emits a newline-delimited JSON event
 * stream with: session, status, text, thinking, tool_call, tool_result,
 * and final events. It supports `--session-id` for session resumption.
 *
 * Exit code 0 = completed, 1 = aborted/errored.
 *
 * References:
 * - https://github.com/deepseek-ai/deepseek-harness
 * - https://deepseekdocs.com/en/docs/user-guide/cli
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
// DSH Headless JSON Event Types
// ============================================================================

/** NDJSON event from DSH headless --json output. */
interface DshJsonEvent {
	type: string;
	[key: string]: unknown;
}

// ============================================================================
// DSH Adapter
// ============================================================================

/** Configuration for the DSH adapter. */
export interface DshAdapterConfig {
	/** Path to the dsh executable. Defaults to "dsh". */
	executable?: string;
	/** API key environment variable name. Defaults to "DEEPSEEK_API_KEY". */
	apiKeyEnv?: string;
	/** Base URL for the API. Defaults to "https://api.deepseek.com". */
	baseUrl?: string;
}

/**
 * Adapter for controlling DeepSeek Harness via headless mode with JSON events.
 *
 * Uses `dsh --profile headless "task" --json` to spawn a subprocess that
 * emits NDJSON events to stdout. Supports session resumption via --session-id.
 */
export class DshAdapter implements HarnessDriver {
	public readonly id = "dsh";
	public readonly name = "DeepSeek Harness (DSH)";

	private config: DshAdapterConfig;
	private processes = new Map<string, ChildProcess>();
	private readlines = new Map<string, ReadLineInterface>();
	private sessions = new Map<string, HarnessSession>();
	private eventConsumers = new Map<
		string,
		Set<{ resolve: (event: HarnessEvent) => void }>
	>();
	private turnNumbers = new Map<string, number>();

	constructor(config: DshAdapterConfig = {}) {
		this.config = {
			executable: "dsh",
			apiKeyEnv: "DEEPSEEK_API_KEY",
			baseUrl: "https://api.deepseek.com",
			...config,
		};
	}

	capabilities(): HarnessCapabilities {
		return {
			persistentSessions: true,
			liveSteering: false,
			structuredEvents: true,
			cancellation: true,
			resumption: true,
			permissionHandling: false,
			usageReporting: false,
			modelSelection: true,
			workspaceIsolation: true,
			concurrentSessions: true,
			structuredOutput: false,
			protocol: "structured_cli",
		};
	}

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `dsh-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		const executable = this.config.executable || "dsh";
		const cliArgs: string[] = [
			"--profile",
			"headless",
			"--json",
			request.task,
		];

		// Session resumption
		if (request.env?.DSH_SESSION_ID) {
			cliArgs.splice(2, 0, "--session-id", request.env.DSH_SESSION_ID);
		}

		const childEnv = {
			...globalThis.process.env,
			...(request.env || {}),
		};

		// Set API base URL if configured (must be env, not .env file)
		if (this.config.baseUrl) {
			childEnv.DEEPSEEK_BASE_URL = this.config.baseUrl;
		}

		const childProcess = spawn(executable, cliArgs, {
			cwd: request.workspacePath || globalThis.process.cwd(),
			env: childEnv,
			stdio: ["pipe", "pipe", "pipe"],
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

		// Start reading NDJSON events
		this.startReading(sessionId, readline, childProcess);

		return session;
	}

	async send(_session: HarnessSession, _input: HarnessInput): Promise<void> {
		// Headless mode is one-shot; no live steering.
		// For follow-up, use resume() with --session-id.
		throw new Error(
			`Harness "${this.id}" headless mode does not support live steering. Use resume() for follow-up.`,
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
		const process = this.processes.get(session.id);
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

	async resume(session: HarnessSession): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `dsh-resumed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		if (!session.remoteId) {
			throw new Error(
				"Cannot resume: no DSH session ID available. The original run must have completed successfully.",
			);
		}

		const executable = this.config.executable || "dsh";
		const cliArgs: string[] = [
			"--profile",
			"headless",
			"--json",
			"--session-id",
			session.remoteId,
			"continue",
		];

		const childEnv = {
			...globalThis.process.env,
			...(session.resumeData as Record<string, string> || {}),
		};
		if (this.config.baseUrl) {
			childEnv.DEEPSEEK_BASE_URL = this.config.baseUrl;
		}

		const childProcess = spawn(executable, cliArgs, {
			cwd: session.workspacePath || globalThis.process.cwd(),
			env: childEnv,
			stdio: ["pipe", "pipe", "pipe"],
		});

		const readline = createInterface({
			input: childProcess.stdout!,
			crlfDelay: Number.POSITIVE_INFINITY,
		});

		this.processes.set(sessionId, childProcess);
		this.readlines.set(sessionId, readline);
		this.turnNumbers.set(sessionId, 0);

		const resumedSession: HarnessSession = {
			...session,
			id: sessionId,
			state: "resuming",
			createdAt: now,
			updatedAt: now,
			processId: childProcess.pid,
		};

		this.sessions.set(sessionId, resumedSession);
		this.startReading(sessionId, readline, childProcess);

		// Emit session resumed event
		this.deliverEvent(sessionId, {
			type: "session_resumed",
			timestamp: now,
			sessionId,
			session: resumedSession,
		} as any);

		resumedSession.state = "running";
		return resumedSession;
	}

	async approve(
		_session: HarnessSession,
		_decision: ApprovalDecision,
	): Promise<void> {
		// DSH headless mode handles permissions internally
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

	// ============================================================================
	// Internal Methods
	// ============================================================================

	private startReading(
		sessionId: string,
		readline: ReadLineInterface,
		process: ChildProcess,
	): void {
		readline.on("line", (line: string) => {
			try {
				const event = JSON.parse(line) as DshJsonEvent;
				const normalized = this.normalizeEvent(sessionId, event);
				if (normalized) {
					this.deliverEvent(sessionId, normalized);
				}
			} catch {
				// Ignore non-JSON lines (stderr diagnostics go to stderr)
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

	private deliverEvent(sessionId: string, event: HarnessEvent): void {
		const consumers = this.eventConsumers.get(sessionId);
		if (!consumers || consumers.size === 0) return;

		const consumer = consumers.values().next().value;
		if (consumer) {
			consumer.resolve(event);
		}
	}

	private normalizeEvent(
		sessionId: string,
		event: DshJsonEvent,
	): HarnessEvent | null {
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		const base = {
			timestamp: new Date().toISOString(),
			sessionId,
			original: event,
		};

		switch (event.type) {
			case "session":
				// Session identity event — capture the remote session ID
				const sess = this.sessions.get(sessionId);
				if (sess && event.sessionId) {
					sess.remoteId = event.sessionId as string;
				}
				this.turnNumbers.set(sessionId, 0);
				return {
					...base,
					type: "turn_started",
					turnId: "turn-1",
					turnNumber: 1,
				} as any;

			case "status":
				// Status update — turn started
				this.turnNumbers.set(sessionId, turnNumber + 1);
				return {
					...base,
					type: "turn_started",
					turnId: `turn-${turnNumber + 1}`,
					turnNumber: turnNumber + 1,
				} as any;

			case "text":
				// Assistant text output
				return {
					...base,
					type: "message",
					turnId: `turn-${turnNumber}`,
					text: (event.text as string) || "",
					isFinal: false,
				} as any;

			case "thinking":
				// Reasoning/thinking output
				return {
					...base,
					type: "message",
					turnId: `turn-${turnNumber}`,
					text: (event.thinking as string) || "",
					isFinal: false,
				} as any;

			case "tool_call":
				// Tool invocation requested
				return {
					...base,
					type: "tool_requested",
					toolExecutionId:
						(event.id as string) || `tool-${Date.now()}`,
					turnId: `turn-${turnNumber}`,
					toolName: (event.name as string) || "",
					parameters:
						(event.input as Record<string, unknown>) || {},
				} as any;

			case "tool_result":
				// Tool invocation completed
				return {
					...base,
					type: "tool_completed",
					toolExecutionId: (event.id as string) || "",
					turnId: `turn-${turnNumber}`,
					toolName: "",
					success: !(event.error as boolean),
					durationMs: 0,
				} as any;

			case "final":
				// Terminal event — task completed
				const finalSess = this.sessions.get(sessionId);
				if (finalSess && event.sessionId) {
					finalSess.remoteId = event.sessionId as string;
				}
				return {
					...base,
					type: "turn_completed",
					turnId: `turn-${turnNumber}`,
					turnNumber,
					durationMs: 0,
				} as any;

			default:
				return null;
		}
	}
}

/** Factory function. */
export function createDshAdapter(
	config?: DshAdapterConfig,
): HarnessDriver {
	return new DshAdapter(config);
}
