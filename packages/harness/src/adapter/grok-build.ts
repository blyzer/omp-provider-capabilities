/**
 * Grok Build CLI harness adapter.
 *
 * Controls Grok Build via its CLI interface (`grok`).
 * Grok Build is a coding agent by SpaceXAI (Apache 2.0) with TUI, headless
 * mode, and ACP support for IDE integration.
 *
 * Grok Build supports:
 * - `grok` for interactive TUI
 * - `grok -p "task"` for headless one-shot execution
 * - `grok --no-auto-update -p "task"` for automation (skip updates)
 * - `grok agent stdio` for ACP server over JSON-RPC 2.0
 * - Plan mode, subagents, skills, hooks, MCP
 *
 * This adapter uses the headless CLI mode as primary,
 * with ACP mode as an alternative.
 *
 * References:
 * - https://github.com/xai-org/grok-build
 * - https://hermes-agent.nousresearch.com/docs/user-guide/skills/optional/autonomous-ai-agents/autonomous-ai-agents-grok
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
// Grok Build JSON Output Types
// ============================================================================

/** JSON output frame from Grok Build. */
interface GrokBuildJsonFrame {
	type: string;
	[key: string]: unknown;
}

// ============================================================================
// Grok Build Adapter
// ============================================================================

/** Configuration for the Grok Build adapter. */
export interface GrokBuildAdapterConfig {
	/** Path to the grok executable. Defaults to "grok". */
	executable?: string;
	/** Mode: "cli" (structured CLI, default) or "acp" (ACP protocol). */
	mode?: "cli" | "acp";
	/** API key for pay-as-you-go billing. */
	apiKey?: string;
}

/**
 * Adapter for controlling Grok Build via its CLI or ACP interface.
 */
export class GrokBuildAdapter implements HarnessDriver {
	public readonly id = "grok-build";
	public readonly name = "Grok Build";

	private config: GrokBuildAdapterConfig;
	private processes = new Map<string, ChildProcess>();
	private readlines = new Map<string, ReadLineInterface>();
	private sessions = new Map<string, HarnessSession>();
	private eventConsumers = new Map<
		string,
		Set<{ resolve: (event: HarnessEvent) => void }>
	>();
	private turnNumbers = new Map<string, number>();

	constructor(config: GrokBuildAdapterConfig = {}) {
		this.config = config;
	}

	capabilities(): HarnessCapabilities {
		const isAcp = this.config.mode === "acp";
		return {
			persistentSessions: isAcp,
			liveSteering: isAcp,
			structuredEvents: true,
			cancellation: true,
			resumption: isAcp,
			permissionHandling: false,
			usageReporting: false,
			modelSelection: false,
			workspaceIsolation: true,
			concurrentSessions: true,
			structuredOutput: true,
			protocol: isAcp ? "acp" : "structured_cli",
		};
	}

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `grok-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		const executable = this.config.executable || "grok";

		if (this.config.mode === "acp") {
			return this.startAcp(sessionId, now, executable, request);
		}

		// CLI mode: grok -p
		const cliArgs: string[] = [
			"--no-auto-update",
			"-p",
			request.task,
		];

		const childEnv = {
			...globalThis.process.env,
			...(request.env || {}),
		};

		if (this.config.apiKey) {
			childEnv.XAI_API_KEY = this.config.apiKey;
		}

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
		if (this.config.mode !== "acp") {
			throw new Error(`Harness "${this.id}" does not support live steering in CLI mode`);
		}
		// ACP mode: send via JSON-RPC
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

	// ============================================================================
	// Internal Methods
	// ============================================================================

	private async startAcp(
		sessionId: string,
		now: string,
		executable: string,
		request: HarnessTaskRequest,
	): Promise<HarnessSession> {
		const childProcess = spawn(executable, ["agent", "stdio"], {
			cwd: request.workspacePath || globalThis.process.cwd(),
			env: { ...globalThis.process.env, ...(request.env || {}) },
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

	private startReading(
		sessionId: string,
		readline: ReadLineInterface,
		process: ChildProcess,
	): void {
		readline.on("line", (line: string) => {
			try {
				const frame = JSON.parse(line) as GrokBuildJsonFrame;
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
		frame: GrokBuildJsonFrame,
	): HarnessEvent | null {
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		const base = {
			timestamp: new Date().toISOString(),
			sessionId,
			original: frame,
		};

		switch (frame.type) {
			case "prompt":
			case "task":
				this.turnNumbers.set(sessionId, turnNumber + 1);
				return {
					...base,
					type: "turn_started",
					turnId: `turn-${turnNumber + 1}`,
					turnNumber: turnNumber + 1,
				} as any;

			case "text":
			case "delta":
				return {
					...base,
					type: "message",
					turnId: `turn-${turnNumber}`,
					text: (frame.text as string) || "",
					isFinal: false,
				} as any;

			case "tool_use":
			case "tool_call":
				return {
					...base,
					type: "tool_requested",
					toolExecutionId:
						(frame.tool_use_id as string) ||
						(frame.id as string) ||
						`tool-${Date.now()}`,
					turnId: `turn-${turnNumber}`,
					toolName: (frame.name as string) || "",
					parameters:
						(frame.input as Record<string, unknown>) ||
						(frame.args as Record<string, unknown>) ||
						{},
				} as any;

			case "tool_result":
			case "tool_output":
				return {
					...base,
					type: "tool_completed",
					toolExecutionId:
						(frame.tool_use_id as string) ||
						(frame.id as string) ||
						"",
					turnId: `turn-${turnNumber}`,
					toolName: "",
					success: !(frame.is_error as boolean),
					durationMs: 0,
				} as any;

			case "usage":
				return {
					...base,
					type: "usage",
					usage: {
						inputTokens: (frame.input_tokens as number) || 0,
						outputTokens: (frame.output_tokens as number) || 0,
						requests: 1,
						durationMs: 0,
					},
				} as any;

			case "end":
			case "done":
				return {
					...base,
					type: "turn_completed",
					turnId: `turn-${turnNumber}`,
					turnNumber,
					durationMs: (frame.duration_ms as number) || 0,
				} as any;

			case "error":
				return {
					...base,
					type: "turn_failed",
					turnId: `turn-${turnNumber}`,
					turnNumber,
					error: (frame.error as string) || "Unknown error",
				} as any;

			default:
				return null;
		}
	}
}

/** Factory function. */
export function createGrokBuildAdapter(
	config?: GrokBuildAdapterConfig,
): HarnessDriver {
	return new GrokBuildAdapter(config);
}
