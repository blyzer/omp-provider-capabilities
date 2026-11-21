/**
 * OMP/Pi RPC harness adapter.
 *
 * Controls an OMP instance via its native JSONL stdio RPC protocol.
 * This is the primary adapter for OMP-to-OMP orchestration.
 *
 * Based on the RPC protocol documented in `docs/rpc.md`:
 * - stdin: commands (RpcCommand)
 * - stdout: ready frame, responses, events
 * - Protocol v1: single JSON objects per line
 * - Protocol v2: chunked reassembly for large payloads
 */

import { spawn, type ChildProcess } from "node:child_process";
import { createInterface, type Interface as ReadLineInterface } from "node:readline";
import type {
	HarnessDriver,
} from "../driver";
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
// RPC Protocol Types (simplified from OMP's rpc-types.ts)
// ============================================================================

/** RPC command sent to OMP. */
interface RpcCommand {
	id: string;
	type: string;
	[key: string]: unknown;
}

/** RPC response from OMP. */
interface RpcResponse {
	id: string;
	type: "response";
	success: boolean;
	error?: string;
	[key: string]: unknown;
}

/** Ready frame from OMP at startup. */
interface ReadyFrame {
	type: "ready";
	protocolVersion: number;
	supportedProtocolVersions: number[];
	maxFrameBytes: number;
	maxReassembledFrameBytes: number;
}

/** Agent session event from OMP. */
interface AgentEvent {
	type:
		| "agent_start"
		| "agent_end"
		| "message_start"
		| "message_update"
		| "message_end"
		| "tool_call"
		| "tool_result"
		| "turn_start"
		| "turn_end"
		| "session_start"
		| "session_end"
		| string;
	[key: string]: unknown;
}

// ============================================================================
// OMP RPC Adapter
// ============================================================================

/**
 * Configuration for the OMP RPC adapter.
 */
export interface OmpRpcAdapterConfig {
	/** Path to the OMP executable. Defaults to "omp". */
	executable?: string;
	/** Additional CLI arguments. */
	cliArgs?: string[];
	/** Environment variables to pass to the process. */
	env?: Record<string, string>;
	/** Working directory for the process. */
	cwd?: string;
}

/**
 * Adapter for controlling OMP via its native RPC protocol.
 */
export class OmpRpcAdapter implements HarnessDriver {
	public readonly id = "omp-rpc";
	public readonly name = "OMP/Pi RPC";

	private config: OmpRpcAdapterConfig;
	private process: ChildProcess | null = null;
	private readline: ReadLineInterface | null = null;
	private writeStream: NodeJS.WritableStream | null = null;
	private sessions = new Map<string, HarnessSession>();
	private pendingResponses = new Map<
		string,
		{
			resolve: (value: unknown) => void;
			reject: (error: Error) => void;
		}
	>();
	private eventConsumers = new Map<
		string,
		{
			resolve: (event: HarnessEvent) => void;
		}
	>();
	private requestId = 0;
	private turnNumber = 0;

	constructor(config: OmpRpcAdapterConfig = {}) {
		this.config = config;
	}

	capabilities(): HarnessCapabilities {
		return {
			persistentSessions: true,
			liveSteering: true,
			structuredEvents: true,
			cancellation: true,
			resumption: true,
			permissionHandling: true,
			usageReporting: true,
			modelSelection: true,
			workspaceIsolation: true,
			concurrentSessions: true,
			structuredOutput: true,
			protocol: "jsonl_stdio",
		};
	}

	/**
	 * Start a new harness session by launching an OMP RPC process.
	 */
	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `omp-rpc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		// Spawn the OMP process in RPC mode
		const executable = this.config.executable || "omp";
		const cliArgs = [
			"--mode",
			"rpc",
			...(this.config.cliArgs || []),
			...(request.model ? ["--model", request.model] : []),
		];

		const env = {
			...process.env,
			...(this.config.env || {}),
			...(request.env || {}),
		};

		this.process = spawn(executable, cliArgs, {
			cwd: request.workspacePath || this.config.cwd || process.cwd(),
			env,
			stdio: ["pipe", "pipe", "inherit"],
		});

		this.writeStream = this.process.stdin;

		// Set up readline for parsing JSONL output
		this.readline = createInterface({
			input: this.process.stdout!,
			crlfDelay: Number.POSITIVE_INFINITY,
		});

		// Start reading events
		this.startReading();

		// Wait for ready frame
		await this.waitForReady();

		// Create the session
		const session: HarnessSession = {
			id: sessionId,
			harnessId: this.id,
			state: "created",
			createdAt: now,
			updatedAt: now,
			ompTaskId: request.ompTaskId,
			workspacePath: request.workspacePath,
			gitRevision: request.gitRevision,
			processId: this.process.pid,
		};

		this.sessions.set(sessionId, session);

		// Send the initial task
		await this.sendCommand({
			type: "prompt",
			text: request.task,
		});

		session.state = "running";
		session.updatedAt = new Date().toISOString();

		return session;
	}

	/**
	 * Send input to a running session.
	 */
	async send(_session: HarnessSession, input: HarnessInput): Promise<void> {
		await this.sendCommand({
			type: "prompt",
			text: input.content,
		});
	}

	/**
	 * Stream normalized events from the session.
	 */
	async *events(session: HarnessSession): AsyncIterable<HarnessEvent> {
		for (;;) {
			const event = await this.waitForEvent();
			if (event.sessionId !== session.id) continue;

			yield event;

			// Stop on terminal events
			if (
				event.type === "session_cancelled" ||
				event.type === "session_terminated"
			) {
				break;
			}
		}
	}

	/**
	 * Get current status.
	 */
	async status(session: HarnessSession): Promise<HarnessStatus> {
		return {
			state: session.state,
			turnActive: session.state === "running",
			turnNumber: this.turnNumber,
		};
	}

	/**
	 * Cancel the session.
	 */
	async cancel(session: HarnessSession): Promise<void> {
		await this.sendCommand({
			type: "stop",
		});

		session.state = "cancelled";
		session.updatedAt = new Date().toISOString();
	}

	/**
	 * Approve or reject a permission request.
	 */
	async approve(
		_session: HarnessSession,
		decision: ApprovalDecision,
	): Promise<void> {
		await this.sendCommand({
			type: "tool_approval",
			id: decision.requestId,
			approved: decision.approved,
			reason: decision.reason,
		});
	}

	/**
	 * Clean up resources.
	 */
	async dispose(): Promise<void> {
		if (this.process) {
			this.process.kill("SIGTERM");
			this.process = null;
		}
		this.readline?.close();
		this.sessions.clear();
		this.eventConsumers.clear();
		this.pendingResponses.clear();
	}

	// ============================================================================
	// Internal Methods
	// ============================================================================

	/** Wait for the ready frame. */
	private waitForReady(): Promise<void> {
		return new Promise((resolve) => {
			const handler = (line: string) => {
				try {
					const frame = JSON.parse(line) as ReadyFrame;
					if (frame.type === "ready") {
						this.readline?.off("line", handler);
						resolve();
					}
				} catch {
					// Ignore non-JSON lines during startup
				}
			};
			this.readline?.on("line", handler);
		});
	}

	/** Send an RPC command. */
	private sendCommand(command: Record<string, unknown>): Promise<unknown> {
		const id = `rpc-${++this.requestId}`;
  const fullCommand: RpcCommand = { id, type: command.type as string, ...command };

		return new Promise((resolve, reject) => {
			this.pendingResponses.set(id, { resolve, reject });

			const json = JSON.stringify(fullCommand);
			this.writeStream?.write(json + "\n");
		});
	}

	/** Wait for the next normalized event. */
	private waitForEvent(): Promise<HarnessEvent> {
		return new Promise((resolve) => {
			this.eventConsumers.set(Date.now().toString(), { resolve });
		});
	}

	/** Start reading and normalizing events from stdout. */
	private startReading(): void {
		this.readline?.on("line", (line: string) => {
			try {
				const frame = JSON.parse(line);

				// Handle responses
				if (frame.type === "response") {
					const response = frame as RpcResponse;
					const pending = this.pendingResponses.get(response.id);
					if (pending) {
						this.pendingResponses.delete(response.id);
						if (response.success) {
							pending.resolve(response);
						} else {
							pending.reject(new Error(response.error || "RPC error"));
						}
					}
					return;
				}

				// Normalize agent events
				const event = this.normalizeEvent(frame as AgentEvent);
				if (event) {
					// Deliver to waiting consumer
     const entry = this.eventConsumers.entries().next().value;
     				if (!entry) return;
     				const [key, consumer] = entry;
					if (consumer) {
						this.eventConsumers.delete(key);
						consumer.resolve(event);
					}
				}
			} catch {
				// Ignore non-JSON lines
			}
		});

		// Handle process exit
		this.process?.on("exit", (code) => {
			// Reject all pending responses
			for (const [, pending] of this.pendingResponses) {
				pending.reject(new Error(`OMP process exited with code ${code}`));
			}
			this.pendingResponses.clear();

			// Mark all sessions as terminated
			for (const session of this.sessions.values()) {
				session.state = "terminated";
				session.updatedAt = new Date().toISOString();
			}
		});
	}

	/**
	 * Normalize an OMP agent event to our HarnessEvent format.
	 */
	private normalizeEvent(frame: AgentEvent): HarnessEvent | null {
		const base = {
			timestamp: new Date().toISOString(),
			sessionId: this.sessions.values().next().value?.id || "unknown",
		};

		switch (frame.type) {
			case "agent_start":
				this.turnNumber++;
				return {
					...base,
					type: "turn_started",
					turnId: `turn-${this.turnNumber}`,
					turnNumber: this.turnNumber,
					original: frame,
				} as any;

			case "message_update":
				return {
					...base,
					type: "message",
					turnId: `turn-${this.turnNumber}`,
					text: (frame.delta as string) || "",
					isFinal: false,
					original: frame,
				} as any;

			case "message_end":
				return {
					...base,
					type: "message",
					turnId: `turn-${this.turnNumber}`,
					text: "",
					isFinal: true,
					original: frame,
				} as any;

			case "tool_call":
				return {
					...base,
					type: "tool_requested",
					toolExecutionId: (frame.toolCallId as string) || "",
					turnId: `turn-${this.turnNumber}`,
					toolName: (frame.toolName as string) || "",
					parameters: (frame.input as Record<string, unknown>) || {},
					original: frame,
				} as any;

			case "tool_result":
				return {
					...base,
					type: "tool_completed",
					toolExecutionId: (frame.toolCallId as string) || "",
					turnId: `turn-${this.turnNumber}`,
					toolName: (frame.toolName as string) || "",
					success: !(frame.error as boolean),
					durationMs: 0,
					original: frame,
				} as any;

			case "agent_end":
				return {
					...base,
					type: "turn_completed",
					turnId: `turn-${this.turnNumber}`,
					turnNumber: this.turnNumber,
					durationMs: (frame.durationMs as number) || 0,
					original: frame,
				} as any;

			case "session_stop":
				return {
					...base,
					type: "session_cancelled",
					original: frame,
				} as any;

			default:
				return null;
		}
	}
}

/** Factory function. */
export function createOmpRpcAdapter(
	config?: OmpRpcAdapterConfig,
): HarnessDriver {
	return new OmpRpcAdapter(config);
}
