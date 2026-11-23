/**
 * AI SDK compatibility layer.
 *
 * Wraps our `HarnessDriver` to expose an AI SDK-compatible interface, enabling:
 * - Integration with `useChat` React hooks
 * - UI rendering via `toUIMessageStream()`
 * - Compatibility with other AI SDK surfaces
 *
 * ## Event Conversion
 *
 * Our `HarnessEvent` types map to AI SDK `TextStreamPart` types:
 *
 * | HarnessEvent | AI SDK Part |
 * |---|---|
 * | `message` | `text-delta` |
 * | `tool_requested` | `tool-call` |
 * | `tool_completed` | `tool-result` |
 * | `usage` | `finish` with usage data |
 * | `turn_completed` | `step-map` update |
 *
 * ## Example
 *
 * ```typescript
 * import { createHarnessRegistry } from "@omp-provider-capabilities/harness";
 * import { AISDKHarnessAgent } from "@omp-provider-capabilities/harness";
 *
 * const registry = createHarnessRegistry();
 * // Register harnesses...
 *
 * const agent = new AISDKHarnessAgent(registry, "claude-code");
 *
 * // Stream a response
 * const result = await agent.stream({ prompt: "Fix the bug in main.ts" });
 *
 * // Use with AI SDK's useChat hook
 * for await (const part of result.fullStream) {
 *   if (part.type === "text-delta") {
 *     console.log(part.textDelta);
 *   }
 * }
 * ```
 */

import type { HarnessDriver } from "./driver";
import type { HarnessEvent } from "./types";
import type { HarnessRegistry } from "./orchestrator";
import type {
	AISDKTextStreamPart,
	AISDKStreamTextResult,
	AISDKGenerateTextResult,
	AISDKStreamOptions,
	AISDKGenerateOptions,
	AISDKCreateSessionOptions,
	AISDKUsage,
	AISDKResponse,
	AISDKSandboxTemplate,
	AISDKToolCallPart,
	AISDKToolResultPart,
} from "./ai-sdk-types";

// ============================================================================
// AISDKHarnessAgent
// ============================================================================

/**
 * AI SDK-compatible wrapper around a HarnessDriver.
 *
 * Converts our normalized `HarnessEvent` streams to AI SDK `StreamTextResult`
 * for seamless integration with AI SDK UI components.
 */
export class AISDKHarnessAgent {
	readonly harnessId: string;
	private driver: HarnessDriver | null = null;
	private registry: HarnessRegistry;
	private sandboxTemplate?: AISDKSandboxTemplate;

	constructor(registry: HarnessRegistry, harnessId: string) {
		this.registry = registry;
		this.harnessId = harnessId;
	}

	/**
	 * Get the sandbox template for this harness.
	 * Returns undefined if no sandbox is configured.
	 */
	async getSandboxTemplate(): Promise<AISDKSandboxTemplate | undefined> {
		return this.sandboxTemplate;
	}

	/**
	 * Create a session for this harness.
	 */
	async createSession(
		options?: AISDKCreateSessionOptions
	): Promise<string> {
		const driver = await this.getDriver();
		const session = await driver.start({
			task: "",
			workspacePath: options?.workspacePath,
			env: options?.env,
		});
		return session.id;
	}

	/**
	 * Stream a response from the harness.
	 *
	 * Returns an AI SDK-compatible `StreamTextResult` with:
	 * - `fullStream`: AsyncIterable of text stream parts
	 * - `textStream`: AsyncIterable of text only
	 * - `response`: Promise that resolves with the full response
	 */
	async stream(options: AISDKStreamOptions): Promise<AISDKStreamTextResult> {
		const driver = await this.getDriver();

		// Build the task prompt
		const task = options.system
			? `${options.system}\n\n${options.prompt}`
			: options.prompt;

		// Start the harness session
		const session = await driver.start({
			task,
			model: options.model,
		});

		// Collect response data
		const textParts: string[] = [];
		const toolCalls: AISDKToolCallPart[] = [];
		const toolResults: AISDKToolResultPart[] = [];
		let usage: AISDKUsage = { usage: 0, output: 0, total: 0 };
		let stepMap = [0];
		let finishReason: "stop" | "error" | "cancelled" = "stop";

		// Create the event stream
		const eventStream = driver.events(session);

		// Convert harness events to AI SDK parts
		const partsStream = (async function* () {
			try {
				for await (const event of eventStream) {
					const part = convertHarnessEventToPart(
						event,
						textParts,
						toolCalls,
						toolResults,
						stepMap
					);

					if (part) {
						if (part.type === "usage") {
							usage = part.usage;
						} else {
							yield part;
						}
					}

					// Check for terminal events
					if (
						event.type === "turn_completed" ||
						event.type === "session_cancelled" ||
						event.type === "session_terminated"
					) {
						if (event.type === "session_cancelled") {
							finishReason = "cancelled";
						}
						break;
					}
				}

				// Yield finish part
				yield {
					type: "finish",
					content: textParts.join(""),
					usage,
				} satisfies AISDKTextStreamPart;
			} catch (error) {
				finishReason = "error";
				yield {
					type: "error",
					error: error instanceof Error ? error.message : String(error),
				} satisfies AISDKTextStreamPart;
			}
		})();

		// Text-only stream
		const textStream = (async function* () {
			for await (const part of partsStream) {
				if (part.type === "text-delta") {
					yield part.textDelta;
				}
			}
		})();

		// Full response promise
		const responsePromise: Promise<AISDKResponse> = (async () => {
			// Consume the full stream to collect all data
			const allParts: AISDKTextStreamPart[] = [];
			for await (const part of partsStream) {
				allParts.push(part);
			}

			return {
				text: textParts.join(""),
				usage,
				toolCalls,
				toolResults,
				stepMap,
			};
		})();

		return {
			fullStream: partsStream,
			textStream,
			response: responsePromise,
		};
	}

	/**
	 * Generate a non-streaming response from the harness.
	 *
	 * Waits for the harness to complete and returns the full result.
	 */
	async generate(
		options: AISDKGenerateOptions
	): Promise<AISDKGenerateTextResult> {
		const streamResult = await this.stream({
			prompt: options.prompt,
			model: options.model,
			system: options.system,
		});

		const response = await streamResult.response;

		return {
			text: response.text,
			usage: response.usage,
			toolCalls: response.toolCalls,
			toolResults: response.toolResults,
			finishReason: "stop",
		};
	}

	/**
	 * Get the underlying harness driver, lazily resolving from the registry.
	 */
	private async getDriver(): Promise<HarnessDriver> {
		if (!this.driver) {
			const found = this.registry.get(this.harnessId);
			if (!found) {
				throw new Error(`Harness not found: ${this.harnessId}`);
			}
			this.driver = found;
		}
		return this.driver;
	}
}

// ============================================================================
// Event Conversion
// ============================================================================

/**
 * Convert a HarnessEvent to an AI SDK TextStreamPart.
 *
 * Returns undefined for events that don't map to a stream part
 * (e.g., session_created, permission_requested).
 */
export function convertHarnessEventToPart(
	event: HarnessEvent,
	textParts: string[],
	toolCalls: AISDKToolCallPart[],
	toolResults: AISDKToolResultPart[],
	stepMap: number[]
): AISDKTextStreamPart | { type: "usage"; usage: AISDKUsage } | undefined {
	const e = event as any;
	switch (event.type) {
		case "message": {
			const part: AISDKTextStreamPart = {
				type: "text-delta",
				textDelta: e.text,
			};
			if (!e.isFinal) {
				textParts.push(e.text);
			}
			return part;
		}

		case "tool_requested": {
			const toolCallId = e.toolExecutionId || `tool-${Date.now()}`;
			const part: AISDKToolCallPart = {
				type: "tool-call",
				toolCallId,
				toolName: e.toolName,
				args: e.parameters,
			};
			toolCalls.push(part);
			return part;
		}

		case "tool_completed": {
			const toolCallId = e.toolExecutionId || `tool-${Date.now()}`;
			const part: AISDKToolResultPart = {
				type: "tool-result",
				toolCallId,
				toolName: e.toolName,
				result: e.success ? { success: true } : { error: e.error },
			};
			toolResults.push(part);
			return part;
		}

		case "usage": {
			const usage: AISDKUsage = {
				usage: e.usage.inputTokens,
				output: e.usage.outputTokens,
				total: e.usage.inputTokens + e.usage.outputTokens,
				cacheRead: e.usage.cacheReadTokens,
				cacheWrite: e.usage.cacheWriteTokens,
			};
			return { type: "usage", usage };
		}

		case "turn_completed": {
			const turnNumber = e.turnNumber;
			if (turnNumber >= stepMap.length) {
				stepMap.push(turnNumber);
			}
			const part: AISDKTextStreamPart = {
				type: "step-map",
				stepMap: [...stepMap],
			};
			return part;
		}

		case "turn_failed": {
			return {
				type: "error",
				error: e.error,
			};
		}

		case "session_cancelled": {
			return {
				type: "error",
				error: e.reason || "Session cancelled",
			};
		}

		default:
			return undefined;
	}
}
