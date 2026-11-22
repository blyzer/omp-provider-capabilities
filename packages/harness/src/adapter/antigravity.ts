/**
 * Antigravity CLI Harness Adapter
 *
 * Google's Antigravity CLI (`agy`) is a coding-agent harness that replaces
 * the older Gemini CLI. It supports headless mode via `agy -p` with JSON
 * output, stdin pipe for programmatic control, and various flags for model
 * selection, agent mode, and effort level.
 *
 * ## Control Interface
 *
 * - `agy -p "task"` — Headless mode, reads task from argument
 * - `--output-format json` — Structured JSON output
 * - `--model MODEL` — Model selection
 * - `--agent AGENT` — Agent mode selection
 * - `--effort EFFORT` — Effort level (low/medium/high)
 * - stdin pipe — Programmatic input via stdin
 *
 * ## Protocol
 *
 * Structured CLI with JSON output, similar to Claude Code's `-p` mode.
 * Events are parsed from JSONL output and normalized to HarnessEvent format.
 */

import { StructuredCliAdapter, CliJsonFrame } from "./structured-cli";
import type {
	HarnessCapabilities,
	HarnessTaskRequest,
	HarnessEvent,
} from "../types";

export interface AntigravityConfig {
	/** Path to the agy binary. Defaults to "agy". */
	executable?: string;
	/** Google account email for authentication. */
	account?: string;
	/** Model to use. */
	model?: string;
	/** Agent mode. */
	agent?: string;
	/** Effort level. */
	effort?: "low" | "medium" | "high";
}

export class AntigravityAdapter extends StructuredCliAdapter {
	public readonly id = "antigravity";
	public readonly name = "Google Antigravity CLI";
	readonly privateConfig: AntigravityConfig;

	constructor(config: AntigravityConfig = {}) {
		super({ executable: config.executable || "agy" });
		this.privateConfig = config;
	}

	capabilities(): HarnessCapabilities {
		return {
			protocol: "structured_cli",
			persistentSessions: false,
			liveSteering: false,
			structuredEvents: true,
			cancellation: true,
			resumption: false,
			permissionHandling: false,
			usageReporting: false,
			modelSelection: true,
			workspaceIsolation: false,
			concurrentSessions: false,
			structuredOutput: false,
		};
	}

	protected buildCliArgs(request: HarnessTaskRequest): string[] {
		const args = ["-p", request.task, "--output-format", "json"];

		if (this.privateConfig.model) {
			args.push("--model", this.privateConfig.model);
		}
		if (this.privateConfig.agent) {
			args.push("--agent", this.privateConfig.agent);
		}
		if (this.privateConfig.effort) {
			args.push("--effort", this.privateConfig.effort);
		}

		return args;
	}

	protected normalizeEvent(sessionId: string, frame: CliJsonFrame): HarnessEvent | null {
		const parsed = frame;
		const ts = new Date().toISOString();
		const turnId = `turn-${Date.now()}`;
		const base = { timestamp: ts, sessionId, original: parsed };

		if (parsed.type === "text" || parsed.text) {
			return {
				...base,
				type: "message",
				turnId,
				text: parsed.text || parsed.content || "",
				isFinal: false,
			} as any;
		}

		if (parsed.type === "tool_call" || parsed.tool_call) {
			const tc = parsed.tool_call as any;
			return {
				...base,
				type: "tool_requested",
				toolExecutionId: `tool-${Date.now()}`,
				turnId,
				toolName: tc?.name || parsed.tool || "unknown",
				parameters: tc?.input || parsed.input || {},
			} as any;
		}

		if (parsed.type === "tool_result" || parsed.tool_result) {
			const tr = parsed.tool_result as any;
			return {
				...base,
				type: "tool_completed",
				toolExecutionId: `tool-${Date.now()}`,
				turnId,
				toolName: tr?.name || parsed.tool || "unknown",
				success: true,
				durationMs: 0,
			} as any;
		}

		if (parsed.type === "done" || parsed.done) {
			return {
				...base,
				type: "turn_completed",
				turnId,
				turnNumber: 1,
				durationMs: 0,
			} as any;
		}

		if (parsed.type === "error" || parsed.error) {
			return {
				...base,
				type: "turn_failed",
				turnId,
				turnNumber: 1,
				error: parsed.error || String(parsed),
			} as any;
		}

		return null;
	}
}

export function createAntigravityAdapter(config: AntigravityConfig = {}): AntigravityAdapter {
	return new AntigravityAdapter(config);
}
