/**
 * GitHub Copilot CLI harness adapter.
 *
 * Controls GitHub Copilot via its CLI interface (`copilot -p`).
 *
 * References:
 * - https://docs.github.com/en/copilot/copilot-cli
 */

import type { HarnessCapabilities, HarnessTaskRequest, HarnessEvent } from "../types";
import { StructuredCliAdapter, type CliJsonFrame, type StructuredCliConfig } from "./structured-cli";

export interface CopilotAdapterConfig extends StructuredCliConfig {
	agent?: string;
	model?: string;
	allowAllTools?: boolean;
	noAskUser?: boolean;
}

export class CopilotAdapter extends StructuredCliAdapter {
	public readonly id = "github-copilot";
	public readonly name = "GitHub Copilot";

	private cfg: CopilotAdapterConfig;

	constructor(config: CopilotAdapterConfig = {}) {
		super(config);
		this.cfg = config;
	}

	capabilities(): HarnessCapabilities {
		return {
			persistentSessions: false,
			liveSteering: false,
			structuredEvents: true,
			cancellation: true,
			resumption: false,
			permissionHandling: this.cfg.allowAllTools ? false : true,
			usageReporting: false,
			modelSelection: true,
			workspaceIsolation: true,
			concurrentSessions: true,
			structuredOutput: false,
			protocol: "structured_cli",
		};
	}

	protected buildCliArgs(request: HarnessTaskRequest): string[] {
		const args = ["-p", "-s", request.task];
		const model = this.cfg.model || request.model;
		if (model) args.push("--model", model);
		if (this.cfg.agent) args.push("--agent", this.cfg.agent);
		if (this.cfg.allowAllTools) args.push("--allow-all-tools");
		if (this.cfg.noAskUser) args.push("--no-ask-user");
		return args;
	}

	protected normalizeEvent(sessionId: string, frame: CliJsonFrame): HarnessEvent | null {
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		const base = { timestamp: new Date().toISOString(), sessionId, original: frame };

		switch (frame.type) {
			case "prompt":
			case "task":
				this.turnNumbers.set(sessionId, turnNumber + 1);
				return { ...base, type: "turn_started", turnId: `turn-${turnNumber + 1}`, turnNumber: turnNumber + 1 } as HarnessEvent;
			case "text":
			case "delta":
				return { ...base, type: "message", turnId: `turn-${turnNumber}`, text: (frame.text as string) || "", isFinal: false } as HarnessEvent;
			case "tool_use":
			case "tool_call":
				return { ...base, type: "tool_requested", toolExecutionId: (frame.tool_use_id as string) || (frame.id as string) || `tool-${Date.now()}`, turnId: `turn-${turnNumber}`, toolName: (frame.name as string) || "", parameters: (frame.input as Record<string, unknown>) || (frame.arguments as Record<string, unknown>) || {} } as HarnessEvent;
			case "tool_result":
			case "tool_output":
				return { ...base, type: "tool_completed", toolExecutionId: (frame.tool_use_id as string) || (frame.id as string) || "", turnId: `turn-${turnNumber}`, toolName: "", success: !(frame.is_error as boolean), durationMs: 0 } as HarnessEvent;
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

export function createCopilotAdapter(config?: CopilotAdapterConfig) {
	return new CopilotAdapter(config);
}
