/**
 * Cline CLI harness adapter.
 *
 * Controls Cline via its structured CLI interface (`cline --json`).
 *
 * References:
 * - https://github.com/cline/cline
 * - https://cline.bot/cli
 */

import type { HarnessCapabilities, HarnessTaskRequest, HarnessEvent } from "../types";
import { StructuredCliAdapter, type CliJsonFrame, type StructuredCliConfig } from "./structured-cli";

export interface ClineAdapterConfig extends StructuredCliConfig {
	autoApprove?: boolean;
}

export class ClineAdapter extends StructuredCliAdapter {
	public readonly id = "cline";
	public readonly name = "Cline";

	private cfg: ClineAdapterConfig;

	constructor(config: ClineAdapterConfig = {}) {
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
			permissionHandling: this.cfg.autoApprove ? false : true,
			usageReporting: false,
			modelSelection: false,
			workspaceIsolation: true,
			concurrentSessions: true,
			structuredOutput: true,
			protocol: "structured_cli",
		};
	}

	protected buildCliArgs(request: HarnessTaskRequest): string[] {
		const args = ["--json", request.task];
		if (this.cfg.autoApprove) args.push("--auto-approve", "true");
		return args;
	}

	protected normalizeEvent(sessionId: string, frame: CliJsonFrame): HarnessEvent | null {
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		const base = { timestamp: new Date().toISOString(), sessionId, original: frame };

		switch (frame.type) {
			case "user":
			case "task":
				this.turnNumbers.set(sessionId, turnNumber + 1);
				return { ...base, type: "turn_started", turnId: `turn-${turnNumber + 1}`, turnNumber: turnNumber + 1 } as HarnessEvent;
			case "text":
			case "assistant":
				return { ...base, type: "message", turnId: `turn-${turnNumber}`, text: (frame.text as string) || "", isFinal: false } as HarnessEvent;
			case "tool_use":
			case "tool":
				return { ...base, type: "tool_requested", toolExecutionId: (frame.tool_use_id as string) || (frame.id as string) || `tool-${Date.now()}`, turnId: `turn-${turnNumber}`, toolName: (frame.name as string) || "", parameters: (frame.input as Record<string, unknown>) || (frame.params as Record<string, unknown>) || {} } as HarnessEvent;
			case "tool_result":
			case "tool_output":
				return { ...base, type: "tool_completed", toolExecutionId: (frame.tool_use_id as string) || (frame.id as string) || "", turnId: `turn-${turnNumber}`, toolName: "", success: !(frame.is_error as boolean), durationMs: 0 } as HarnessEvent;
			case "usage":
				return { ...base, type: "usage", usage: { inputTokens: (frame.input_tokens as number) || 0, outputTokens: (frame.output_tokens as number) || 0, requests: 1, durationMs: 0 } } as HarnessEvent;
			case "end":
			case "done":
			case "run_result":
				return { ...base, type: "turn_completed", turnId: `turn-${turnNumber}`, turnNumber, durationMs: (frame.duration_ms as number) || 0 } as HarnessEvent;
			case "error":
				return { ...base, type: "turn_failed", turnId: `turn-${turnNumber}`, turnNumber, error: (frame.error as string) || "Unknown error" } as HarnessEvent;
			default:
				return null;
		}
	}
}

export function createClineAdapter(config?: ClineAdapterConfig) {
	return new ClineAdapter(config);
}
