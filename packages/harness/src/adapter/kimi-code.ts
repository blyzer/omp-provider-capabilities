/**
 * Kimi Code CLI harness adapter.
 *
 * Controls Kimi Code via its structured CLI interface (`kimi -p`) and ACP (`kimi acp`).
 * Kimi Code is an open-source coding agent by Moonshot AI (MIT license).
 *
 * Kimi Code supports:
 * - `kimi -p "prompt"` for headless one-shot execution
 * - `kimi -p --output-format stream-json` for JSONL event streaming
 * - `kimi acp` for ACP server over JSON-RPC 2.0
 * - Session resume via `--session [id]`
 *
 * This adapter uses the structured CLI mode with stream-json output as primary,
 * with ACP mode as an alternative for IDE-style integration.
 *
 * References:
 * - https://github.com/MoonshotAI/kimi-code
 * - https://www.kimi.com/code/docs/en/kimi-code-cli/reference/kimi-command.html
 * - https://moonshotai.github.io/kimi-code/en/reference/kimi-acp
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
// Kimi Code JSON Output Types
// ============================================================================

/** JSONL event from Kimi Code stream-json output. */
interface KimiJsonFrame {
	type: string;
	[key: string]: unknown;
}

// ============================================================================
// Kimi Code Adapter
// ============================================================================

/** Configuration for the Kimi Code adapter. */
export interface KimiCodeAdapterConfig {
	/** Path to the kimi executable. Defaults to "kimi". */
	executable?: string;
	/** Mode: "cli" (structured CLI, default) or "acp" (ACP protocol). */
	mode?: "cli" | "acp";
}

/**
 * Adapter for controlling Kimi Code via CLI or ACP.
 */
export class KimiCodeAdapter implements HarnessDriver {
	public readonly id = "kimi-code";
	public readonly name = "Kimi Code";

	private config: KimiCodeAdapterConfig;
	private processes = new Map<string, ChildProcess>();
	private readlines = new Map<string, ReadLineInterface>();
	private sessions = new Map<string, HarnessSession>();
	private eventConsumers = new Map<
		string,
		Set<{ resolve: (event: HarnessEvent) => void }>
	>();
	private turnNumbers = new Map<string, number>();

	constructor(config: KimiCodeAdapterConfig = {}) {
		this.config = { mode: "cli", ...config };
	}

	capabilities(): HarnessCapabilities {
		const base = {
			persistentSessions: true,
			structuredEvents: true,
			cancellation: true,
			resumption: true,
			permissionHandling: false,
			usageReporting: false,
			modelSelection: true,
			workspaceIsolation: true,
			concurrentSessions: true,
		} as const;

		if (this.config.mode === "acp") {
			return {
				...base,
				liveSteering: true,
				permissionHandling: true,
				structuredOutput: false,
				protocol: "acp" as const,
			};
		}

		return {
			...base,
			liveSteering: false,
			structuredOutput: true,
			protocol: "structured_cli" as const,
		};
	}

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		if (this.config.mode === "acp") {
			return this.startAcp(request);
		}
		return this.startCli(request);
	}

	private async startCli(request: HarnessTaskRequest): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `kimi-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		const executable = this.config.executable || "kimi";
		const cliArgs: string[] = [
			"-p",
			request.task,
			"--output-format",
			"stream-json",
		];

		if (request.model) {
			cliArgs.push("-m", request.model);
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

	private async startAcp(request: HarnessTaskRequest): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `kimi-acp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		const executable = this.config.executable || "kimi";
		const cliArgs: string[] = ["acp"];

		const childEnv = {
			...globalThis.process.env,
			...(request.env || {}),
		};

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
		this.startReadingAcp(sessionId, readline, childProcess, childProcess.stdin!);

		return session;
	}

	async send(_session: HarnessSession, _input: HarnessInput): Promise<void> {
		if (this.config.mode === "acp") {
			// ACP mode supports live steering via session/send
			throw new Error("ACP live steering not yet implemented for Kimi Code");
		}
		throw new Error(
			`Harness "${this.id}" CLI mode does not support live steering`,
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

	async resume(session: HarnessSession): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `kimi-resumed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

		const executable = this.config.executable || "kimi";
		const cliArgs: string[] = ["-p", "continue", "--output-format", "stream-json"];

		if (session.remoteId) {
			cliArgs.push("-S", session.remoteId);
		}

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
		// Kimi Code CLI handles permissions internally (auto mode in -p)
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
				const frame = JSON.parse(line) as KimiJsonFrame;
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

	private startReadingAcp(
		sessionId: string,
		readline: ReadLineInterface,
		process: ChildProcess,
		_stdin: NodeJS.WritableStream,
	): void {
		// ACP mode reads JSON-RPC messages
		readline.on("line", (line: string) => {
			try {
				const message = JSON.parse(line);
				const event = this.normalizeAcpMessage(sessionId, message);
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
		frame: KimiJsonFrame,
	): HarnessEvent | null {
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		const base = {
			timestamp: new Date().toISOString(),
			sessionId,
			original: frame,
		};

		switch (frame.type) {
			case "prompt":
				this.turnNumbers.set(sessionId, turnNumber + 1);
				return {
					...base,
					type: "turn_started",
					turnId: `turn-${turnNumber + 1}`,
					turnNumber: turnNumber + 1,
				} as any;

			case "text":
				return {
					...base,
					type: "message",
					turnId: `turn-${turnNumber}`,
					text: (frame.text as string) || "",
					isFinal: false,
				} as any;

			case "tool_use":
				return {
					...base,
					type: "tool_requested",
					toolExecutionId:
						(frame.tool_use_id as string) || `tool-${Date.now()}`,
					turnId: `turn-${turnNumber}`,
					toolName: (frame.name as string) || "",
					parameters:
						(frame.input as Record<string, unknown>) || {},
				} as any;

			case "tool_result":
				return {
					...base,
					type: "tool_completed",
					toolExecutionId:
						(frame.tool_use_id as string) || "",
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

	private normalizeAcpMessage(
		sessionId: string,
		message: Record<string, unknown>,
	): HarnessEvent | null {
		// ACP notifications don't have an 'id' field
		if ("id" in message) {
			return null; // Response, not a notification
		}

		const method = message.method as string;
		const params = (message.params || {}) as Record<string, unknown>;
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		const base = {
			timestamp: new Date().toISOString(),
			sessionId,
			original: message,
		};

		switch (method) {
			case "session/started":
				this.turnNumbers.set(sessionId, turnNumber + 1);
				return {
					...base,
					type: "turn_started",
					turnId: `turn-${turnNumber + 1}`,
					turnNumber: turnNumber + 1,
				} as any;

			case "session/message":
				return {
					...base,
					type: "message",
					turnId: `turn-${turnNumber}`,
					text: (params.text as string) || "",
					isFinal: false,
				} as any;

			case "session/completed":
				return {
					...base,
					type: "turn_completed",
					turnId: `turn-${turnNumber}`,
					turnNumber,
					durationMs: 0,
				} as any;

			case "session/failed":
				return {
					...base,
					type: "turn_failed",
					turnId: `turn-${turnNumber}`,
					turnNumber,
					error: (params.error as string) || "Unknown error",
				} as any;

			default:
				return null;
		}
	}
}

/** Factory function. */
export function createKimiCodeAdapter(
	config?: KimiCodeAdapterConfig,
): HarnessDriver {
	return new KimiCodeAdapter(config);
}
