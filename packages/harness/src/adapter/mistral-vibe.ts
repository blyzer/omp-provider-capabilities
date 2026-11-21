/**
 * Mistral Vibe CLI harness adapter.
 *
 * Controls Mistral Vibe via its structured CLI interface (`vibe --prompt`).
 * Mistral Vibe is an open-source coding agent by Mistral AI (Apache 2.0).
 *
 * References:
 * - https://github.com/mistralai/vibe
 * - https://mistral.ai/
 */

import type { HarnessCapabilities, HarnessTaskRequest, HarnessEvent } from "../types";
import { StructuredCliAdapter, type CliJsonFrame, type StructuredCliConfig } from "./structured-cli";

export interface MistralVibeAdapterConfig extends StructuredCliConfig {
	/** API key environment variable name. Defaults to "MISTRAL_API_KEY". */
	apiKeyEnv?: string;
}

export class MistralVibeAdapter extends StructuredCliAdapter {
	public readonly id = "mistral-vibe";
	public readonly name = "Mistral Vibe";

	constructor(config: MistralVibeAdapterConfig = {}) {
		super(config);
	}

	capabilities(): HarnessCapabilities {
		return {
			persistentSessions: false,
			liveSteering: false,
			structuredEvents: true,
			cancellation: true,
			resumption: false,
			permissionHandling: false,
			usageReporting: false,
			modelSelection: true,
			workspaceIsolation: true,
			concurrentSessions: true,
			structuredOutput: true,
			protocol: "structured_cli",
		};
	}

	protected getExecutable(): string {
		return this.config.executable || "vibe";
	}

	protected buildCliArgs(request: HarnessTaskRequest): string[] {
		const args = ["--prompt", request.task, "--output", "json"];
		if (request.model) {
			args.push("--model", request.model);
		}
		return args;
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

export function createMistralVibeAdapter(config?: MistralVibeAdapterConfig) {
	return new MistralVibeAdapter(config);
}
