/**
 * Meta Muse Code CLI harness adapter.
 *
 * Controls Meta Muse Code via its headless CLI interface (`muse exec`).
 * Muse Code is Meta's coding agent built on Muse Spark 1.2 model.
 *
 * Key features:
 * - `muse exec "prompt"` — headless one-shot execution
 * - `muse exec --json "prompt"` — JSONL event streaming for CI
 * - `muse exec --session-id <id> "prompt"` — resume previous session
 * - `muse resume --last` — resume most recent session
 * - `muse export --session <id>` — export session as JSON
 *
 * Authentication: `META_API_KEY` environment variable or interactive login.
 *
 * References:
 * - https://dev.meta.ai/docs/muse-code
 * - https://github.com/meta-llama/muse-code (if available)
 */

import type { HarnessCapabilities, HarnessTaskRequest, HarnessEvent, HarnessSession } from "../types";
import { StructuredCliAdapter, type CliJsonFrame } from "./structured-cli";

export interface MuseCodeAdapterConfig {
	/** Path to the executable. Defaults to "muse". */
	executable?: string;
	/** API key environment variable name. Defaults to "META_API_KEY". */
	apiKeyEnv?: string;
	/** Disable contributor mode (content training). */
	contributorMode?: "on" | "off";
}

export class MuseCodeAdapter extends StructuredCliAdapter {
	public readonly id = "muse-code";
	public readonly name = "Meta Muse Code";

	protected config: MuseCodeAdapterConfig;

	constructor(config: MuseCodeAdapterConfig = {}) {
		super(config);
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
			modelSelection: false,
			workspaceIsolation: true,
			concurrentSessions: true,
			structuredOutput: true,
			protocol: "structured_cli",
		};
	}

	protected getExecutable(): string {
		return this.config.executable || "muse";
	}

	protected buildCliArgs(request: HarnessTaskRequest): string[] {
		const args = ["exec", "--json"];

		// Contributor mode control
		if (this.config.contributorMode !== undefined) {
			args.push("--contributor-mode", this.config.contributorMode);
		}

		// The prompt is always last
		args.push(request.task);

		return args;
	}

	protected normalizeEvent(sessionId: string, frame: CliJsonFrame): HarnessEvent | null {
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		const base = { timestamp: new Date().toISOString(), sessionId, original: frame };

		switch (frame.type) {
			// Session/start events
			case "session":
			case "start":
				this.turnNumbers.set(sessionId, turnNumber + 1);
				return {
					...base,
					type: "turn_started",
					turnId: `turn-${turnNumber + 1}`,
					turnNumber: turnNumber + 1,
				} as HarnessEvent;

			// Text output from the agent
			case "text":
			case "message":
				return {
					...base,
					type: "message",
					turnId: `turn-${turnNumber}`,
					text: (frame.text as string) || "",
					isFinal: false,
				} as HarnessEvent;

			// Tool calls
			case "tool_call":
			case "tool_use":
				return {
					...base,
					type: "tool_requested",
					toolExecutionId: (frame.tool_call_id as string) || (frame.id as string) || `tool-${Date.now()}`,
					turnId: `turn-${turnNumber}`,
					toolName: (frame.name as string) || "",
					parameters: (frame.input as Record<string, unknown>) || (frame.parameters as Record<string, unknown>) || {},
				} as HarnessEvent;

			// Tool results
			case "tool_result":
			case "tool_output":
				return {
					...base,
					type: "tool_completed",
					toolExecutionId: (frame.tool_call_id as string) || (frame.id as string) || "",
					turnId: `turn-${turnNumber}`,
					toolName: "",
					success: !(frame.is_error as boolean),
					durationMs: 0,
				} as HarnessEvent;

			// Thinking/reasoning output
			case "thinking":
				return {
					...base,
					type: "message",
					turnId: `turn-${turnNumber}`,
					text: (frame.text as string) || "",
					isFinal: false,
				} as HarnessEvent;

			// Completion events
			case "done":
			case "end":
			case "final":
				return {
					...base,
					type: "turn_completed",
					turnId: `turn-${turnNumber}`,
					turnNumber,
					durationMs: (frame.duration_ms as number) || 0,
				} as HarnessEvent;

			// Error events
			case "error":
				return {
					...base,
					type: "turn_failed",
					turnId: `turn-${turnNumber}`,
					turnNumber,
					error: (frame.error as string) || (frame.message as string) || "Unknown error",
				} as HarnessEvent;

			default:
				return null;
		}
	}
}

export function createMuseCodeAdapter(config?: MuseCodeAdapterConfig) {
	return new MuseCodeAdapter(config);
}
