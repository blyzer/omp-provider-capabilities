/**
 * Qwen Code CLI harness adapter.
 *
 * Controls Qwen Code via its structured CLI interface (`qwen -p`).
 * Supports session resume via project-scoped sessions.
 *
 * References:
 * - https://github.com/QwenLM/qwen-code
 */

import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import type { HarnessCapabilities, HarnessSession, HarnessTaskRequest, HarnessEvent } from "../types";
import { StructuredCliAdapter, type CliJsonFrame, type StructuredCliConfig } from "./structured-cli";

export interface QwenCodeAdapterConfig extends StructuredCliConfig {
	apiKeyEnv?: string;
	baseUrl?: string;
}

export class QwenCodeAdapter extends StructuredCliAdapter {
	public readonly id = "qwen-code";
	public readonly name = "Qwen Code";

	private cfg: QwenCodeAdapterConfig;

	constructor(config: QwenCodeAdapterConfig = {}) {
		super(config);
		this.cfg = config;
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

	protected buildCliArgs(request: HarnessTaskRequest): string[] {
		const args = ["-p", request.task, "--output-format", "stream-json"];
		if (request.model) args.push("--model", request.model);
		return args;
	}

	async resume(session: HarnessSession): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const sessionId = `qwen-resumed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
		const executable = this.getExecutable();
		const cliArgs = ["-p", "continue", "--output-format", "stream-json"];
		const childEnv = { ...globalThis.process.env, ...(session.resumeData as Record<string, string> || {}) };
		const childProcess = spawn(executable, cliArgs, {
			cwd: session.workspacePath || globalThis.process.cwd(),
			env: childEnv,
			stdio: ["pipe", "pipe", "inherit"],
		});
		const readline = createInterface({ input: childProcess.stdout!, crlfDelay: Number.POSITIVE_INFINITY });

		this.processes.set(sessionId, childProcess);
		this.readlines.set(sessionId, readline);
		this.turnNumbers.set(sessionId, 0);

		const resumed: HarnessSession = { ...session, id: sessionId, state: "running", createdAt: now, updatedAt: now, processId: childProcess.pid };
		this.sessions.set(sessionId, resumed);
		this.startReading(sessionId, readline, childProcess);
		this.deliverEvent(sessionId, { type: "session_resumed", timestamp: now, sessionId, session: resumed } as HarnessEvent);
		return resumed;
	}

	protected normalizeEvent(sessionId: string, frame: CliJsonFrame): HarnessEvent | null {
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		const base = { timestamp: new Date().toISOString(), sessionId, original: frame };

		switch (frame.type) {
			case "prompt":
				this.turnNumbers.set(sessionId, turnNumber + 1);
				return { ...base, type: "turn_started", turnId: `turn-${turnNumber + 1}`, turnNumber: turnNumber + 1 } as HarnessEvent;
			case "text":
				return { ...base, type: "message", turnId: `turn-${turnNumber}`, text: (frame.text as string) || "", isFinal: false } as HarnessEvent;
			case "tool_use":
				return { ...base, type: "tool_requested", toolExecutionId: (frame.tool_use_id as string) || `tool-${Date.now()}`, turnId: `turn-${turnNumber}`, toolName: (frame.name as string) || "", parameters: (frame.input as Record<string, unknown>) || {} } as HarnessEvent;
			case "tool_result":
				return { ...base, type: "tool_completed", toolExecutionId: (frame.tool_use_id as string) || "", turnId: `turn-${turnNumber}`, toolName: "", success: !(frame.is_error as boolean), durationMs: 0 } as HarnessEvent;
			case "usage":
				return { ...base, type: "usage", usage: { inputTokens: (frame.input_tokens as number) || 0, outputTokens: (frame.output_tokens as number) || 0, requests: 1, durationMs: 0 } } as HarnessEvent;
			case "end":
			case "done":
				return { ...base, type: "turn_completed", turnId: `turn-${turnNumber}`, turnNumber, durationMs: (frame.duration_ms as number) || 0 } as HarnessEvent;
			case "error":
				return { ...base, type: "turn_failed", turnId: `turn-${turnNumber}`, turnNumber, error: (frame.error as string) || "Unknown error" } as HarnessEvent;
			default:
				return null;
		}
	}
}

export function createQwenCodeAdapter(config?: QwenCodeAdapterConfig) {
	return new QwenCodeAdapter(config);
}
