/**
 * Deep Agents Code CLI harness adapter.
 *
 * Controls Deep Agents Code via its CLI interface (`dcode`).
 * Deep Agents Code is an open-source coding agent by LangChain (MIT license)
 * built on LangGraph, model-agnostic with persistent memory and skills.
 *
 * Deep Agents Code supports:
 * - `dcode` for interactive TUI
 * - `dcode -n "task"` for headless one-shot execution
 * - `dcode -n "task" --json` for structured JSON output
 * - `dcode --acp` for Agent Client Protocol over stdio
 * - Piped stdin for headless mode: `echo "task" | dcode`
 * - `--max-turns`, `--timeout`, `--quiet`, `--no-stream` for headless
 *
 * This adapter uses the headless `-n` mode with `--json` for structured output.
 *
 * References:
 * - https://github.com/langchain-ai/deepagents
 * - https://docs.langchain.com/oss/deepagents/code/quickstart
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
// Deep Agents JSON Output Types
// ============================================================================

/** JSON output frame from Deep Agents. */
interface DeepAgentsJsonFrame {
	type: string;
	[key: string]: unknown;
}

// ============================================================================
// Deep Agents Adapter
// ============================================================================

/** Configuration for the Deep Agents adapter. */
export interface DeepAgentsAdapterConfig {
	/** Path to the dcode executable. Defaults to "dcode". */
	executable?: string;
	/** Model to use (e.g. "anthropic:claude-sonnet-4-5"). */
	model?: string;
	/** Maximum number of turns for headless execution. */
	maxTurns?: number;
	/** Timeout in seconds for headless execution. */
	timeout?: number;
	/** Use quiet mode for clean output suitable for piping. */
	quiet?: boolean;
	/** Disable streaming output; buffer full response before writing. */
	noStream?: boolean;
}

/**
 * Adapter for controlling Deep Agents via its CLI interface.
 */
export class DeepAgentsAdapter implements HarnessDriver {
	public readonly id = "deepagents";
	public readonly name = "Deep Agents";

	private config: DeepAgentsAdapterConfig;
	private processes = new Map<string, ChildProcess>();
	private readlines = new Map<string, ReadLineInterface>();
	private sessions = new Map<string, HarnessSession>();
	private eventConsumers = new Map<
		string,
		Set<{ resolve: (event: HarnessEvent) => void }>
	>();
	private turnNumbers = new Map<string, number>();

	constructor(config: DeepAgentsAdapterConfig = {}) {
		this.config = config;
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
			structuredOutput: true,
			protocol: "structured_cli",
		};
	}

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `deepagents-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

 	const executable = this.config.executable || "dcode";
 	const cliArgs: string[] = [
 		"-n",
 		request.task,
 		"--json",
 	];

 	const model = this.config.model || request.model;
 	if (model) {
 		cliArgs.push("-M", model);
 	}
 	if (this.config.maxTurns) {
 		cliArgs.push("--max-turns", String(this.config.maxTurns));
 	}
 	if (this.config.timeout) {
 		cliArgs.push("--timeout", String(this.config.timeout));
 	}
 	if (this.config.quiet) {
 		cliArgs.push("-q");
 	}
 	if (this.config.noStream) {
 		cliArgs.push("--no-stream");
 	}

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
		throw new Error(`Harness "${this.id}" does not support live steering`);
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
		const sessionId = `deepagents-resumed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

 	const executable = this.config.executable || "dcode";
 	const cliArgs: string[] = [
 		"-n",
 		"continue",
 		"--json",
 	];

		const childEnv = {
			...globalThis.process.env,
			...(session.resumeData as Record<string, string> || {}),
		};

		const childProcess = spawn(executable, cliArgs, {
			cwd: session.workspacePath || globalThis.process.cwd(),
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

		const resumedSession: HarnessSession = {
			...session,
			id: sessionId,
			state: "running",
			createdAt: now,
			updatedAt: now,
			processId: childProcess.pid,
		};

		this.sessions.set(sessionId, resumedSession);
		this.startReading(sessionId, readline, childProcess);

		this.deliverEvent(sessionId, {
			type: "session_resumed",
			timestamp: now,
			sessionId,
			session: resumedSession,
		} as any);

		return resumedSession;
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

	private startReading(
		sessionId: string,
		readline: ReadLineInterface,
		process: ChildProcess,
	): void {
		readline.on("line", (line: string) => {
			try {
				const frame = JSON.parse(line) as DeepAgentsJsonFrame;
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
		frame: DeepAgentsJsonFrame,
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
			case "assistant":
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
export function createDeepAgentsAdapter(
	config?: DeepAgentsAdapterConfig,
): HarnessDriver {
	return new DeepAgentsAdapter(config);
}
