/**
 * Anthropic provider extension for OMPv1.
 *
 * Provides maker **server** surfaces that are not OMPv1 chat/catalog:
 * - Message Batches API (async lifecycle; no OMP batch owner)
 * - Advisor Tool (Anthropic Messages server tool — not OMP Watchdog)
 * - Tool Search (direct HTTP)
 * - Programmatic Tool Calling (direct HTTP)
 *
 * Prompt caching for ordinary chat stays OMPv1 (`PromptCacheCaps` / wire
 * markers). Antigravity CLI and Watchdog Advisor stay OMPv1-native.
 *
 * For Claude Code harness, install separately:
 *   omp plugin install @omp-provider-capabilities/claude-code
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
	BatchStore,
	CredentialResolver,
	CapabilityRegistry,
	BatchEligibility,
	BetaFeatureRegistry,
} from "@omp-provider-capabilities/core";
import { AnthropicBatchClient } from "./batch-client.js";
import {
	AnthropicDirectHttpClient,
	DEFAULT_DIRECT_HTTP_CONFIG,
	DEFAULT_MAX_TOKENS,
	defaultAdvisorModel,
	type AnthropicCustomTool,
	type AnthropicMessage,
	type DirectHttpFeaturesConfig,
} from "./direct-http.js";

function recreateDirectClient(config: DirectHttpFeaturesConfig): AnthropicDirectHttpClient {
	return new AnthropicDirectHttpClient(
		{
			baseUrl: "https://api.anthropic.com",
			apiKeySource: "environment",
			envVar: "ANTHROPIC_API_KEY",
		},
		config,
	);
}

export default function anthropicExtension(pi: ExtensionAPI) {
	const store = new BatchStore();
	const credentialResolver = new CredentialResolver();
	const registry = new CapabilityRegistry();
	const eligibility = new BatchEligibility(registry);
	const betaRegistry = new BetaFeatureRegistry();

	let batchClient: AnthropicBatchClient | null = null;
	let directClient: AnthropicDirectHttpClient | null = null;
	let directConfig: DirectHttpFeaturesConfig = { ...DEFAULT_DIRECT_HTTP_CONFIG };

	void eligibility;
	void betaRegistry;

	pi.on("session_start", async (_event, ctx: ExtensionContext) => {
		pi.logger.debug("Anthropic provider extension loaded");

		const creds = await credentialResolver.resolveForProvider("anthropic", ctx);
		if (creds && credentialResolver.isBatchEligible(creds)) {
			const apiKey = process.env.ANTHROPIC_API_KEY || "";
			if (apiKey) {
				batchClient = new AnthropicBatchClient(apiKey, store);
			}
		}

		if (creds && credentialResolver.isDirectHttpEligible(creds)) {
			directClient = recreateDirectClient(directConfig);
		}

		await store.restore();
	});

	pi.registerTool({
		name: "anthropic_batch_submit",
		label: "Anthropic Batch Submit",
		description:
			"Submit a batch job to Anthropic Message Batches API (async, discounted). Server lifecycle — not a chat turn.",
		parameters: pi.zod.object({
			requests: pi.zod
				.array(
					pi.zod.object({
						id: pi.zod.string().describe("Unique request ID"),
						model: pi.zod.string().describe("Model name"),
						messages: pi.zod
							.array(
								pi.zod.object({
									role: pi.zod.enum(["system", "user", "assistant"]).describe("Message role"),
									content: pi.zod.string().describe("Message content"),
								}),
							)
							.describe("Messages"),
					}),
				)
				.describe("Batch requests"),
		}),
		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			const p = params as {
				requests: Array<{ id: string; model: string; messages: Array<{ role: string; content: string }> }>;
			};
			if (!batchClient) {
				return {
					content: [
						{
							type: "text",
							text: "Anthropic batch client not available. Ensure ANTHROPIC_API_KEY is set.",
						},
					],
					isError: true,
				};
			}
			try {
				const job = await batchClient.submit(p.requests);
				return {
					content: [{ type: "text", text: `Batch submitted: ${job.id}` }],
					details: { job },
				};
			} catch (error) {
				const msg = error instanceof Error ? error.message : String(error);
				return { content: [{ type: "text", text: `Batch submit failed: ${msg}` }], isError: true };
			}
		},
	});

	// Maker Advisor Tool (server-side) — not OMPv1 Watchdog Advisor.
	pi.registerTool({
		name: "anthropic_advisor_call",
		label: "Anthropic Advisor Tool Call",
		description:
			"Direct Anthropic Messages call with the maker Advisor Tool (advisor_20260301). Executor model consults a stronger advisor mid-turn on Anthropic’s servers. Distinct from OMPv1 Watchdog Advisor.",
		parameters: pi.zod.object({
			model: pi.zod.string().describe("Executor model (top-level Messages model)"),
			advisorModel: pi.zod
				.string()
				.optional()
				.describe("Advisor model id (default: claude-opus-5-6, or claude-fable-5-2 for Fable/Mythos 5.1+ executors). Must be at least as capable as the executor. Opus 5.6 and Fable need 30-day data retention; use claude-opus-5-5 without it"),
			messages: pi.zod
				.array(
					pi.zod.object({
						role: pi.zod.enum(["system", "user", "assistant"]).describe("Message role"),
						content: pi.zod
							.union([pi.zod.string(), pi.zod.array(pi.zod.record(pi.zod.string(), pi.zod.unknown()))])
							.describe("Text, or content blocks. To continue, send back the assistant content unchanged, then tool_result blocks"),
					}),
				)
				.describe("Messages"),
			maxTokens: pi.zod.number().optional().describe("Max tokens (default: 16000; includes thinking)"),
			effort: pi.zod
				.enum(["low", "medium", "high", "xhigh", "max"])
				.optional()
				.describe("Thinking effort (model default when omitted; Claude 4.6+; xhigh needs 4.7+)"),
			maxUses: pi.zod.number().optional().describe("Max advisor uses in this turn"),
		}),
		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			const p = params as {
				model: string;
				advisorModel?: string;
				messages: AnthropicMessage[];
				maxTokens?: number;
				effort?: string;
				maxUses?: number;
			};
			if (!directClient) {
				return {
					content: [{ type: "text", text: "Anthropic direct HTTP client not available." }],
					isError: true,
				};
			}
			try {
				directConfig = {
					...directConfig,
					advisor: {
						...directConfig.advisor,
						enabled: true,
						advisorModel: p.advisorModel || defaultAdvisorModel(p.model),
						maxUses: p.maxUses,
					},
					toolSearch: { ...directConfig.toolSearch, enabled: false },
					programmaticTools: { ...directConfig.programmaticTools, enabled: false },
				};
				directClient = recreateDirectClient(directConfig);
				const result = await directClient.sendMessage(p.messages, p.model, p.maxTokens || DEFAULT_MAX_TOKENS, {
					effort: p.effort,
				});
				return {
					content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
					details: { result },
				};
			} catch (error) {
				const msg = error instanceof Error ? error.message : String(error);
				return { content: [{ type: "text", text: `Advisor Tool call failed: ${msg}` }], isError: true };
			}
		},
	});

	pi.registerTool({
		name: "anthropic_tool_search_call",
		label: "Anthropic Tool Search Call",
		description:
			"Direct Anthropic Messages call with Tool Search: Claude searches your deferred tools and loads only the ones it needs.",
		parameters: pi.zod.object({
			model: pi.zod.string().describe("Executor model compatible with Tool Search"),
			messages: pi.zod
				.array(
					pi.zod.object({
						role: pi.zod.enum(["system", "user", "assistant"]).describe("Message role"),
						content: pi.zod
							.union([pi.zod.string(), pi.zod.array(pi.zod.record(pi.zod.string(), pi.zod.unknown()))])
							.describe("Text, or content blocks. To continue, send back the assistant content unchanged, then tool_result blocks"),
					}),
				)
				.describe("Messages"),
			tools: pi.zod
				.array(
					pi.zod.object({
						name: pi.zod.string().describe("Tool name"),
						description: pi.zod.string().optional().describe("Tool description"),
						input_schema: pi.zod.record(pi.zod.string(), pi.zod.unknown()).describe("JSON Schema"),
					}),
				)
				.min(1)
				.describe("Your tools; sent deferred so Claude finds them by search. Calls are returned, not executed"),
			maxTokens: pi.zod.number().optional().describe("Max tokens (default: 16000; includes thinking)"),
			effort: pi.zod
				.enum(["low", "medium", "high", "xhigh", "max"])
				.optional()
				.describe("Thinking effort (model default when omitted; Claude 4.6+; xhigh needs 4.7+)"),
		}),
		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			const p = params as {
				model: string;
				messages: AnthropicMessage[];
				tools: AnthropicCustomTool[];
				maxTokens?: number;
				effort?: string;
			};
			if (!directClient) {
				return {
					content: [{ type: "text", text: "Anthropic direct HTTP client not available." }],
					isError: true,
				};
			}
			try {
				directConfig = {
					...directConfig,
					advisor: { ...directConfig.advisor, enabled: false },
					toolSearch: { ...directConfig.toolSearch, enabled: true },
					programmaticTools: { ...directConfig.programmaticTools, enabled: false },
				};
				directClient = recreateDirectClient(directConfig);
				const result = await directClient.sendMessage(p.messages, p.model, p.maxTokens || DEFAULT_MAX_TOKENS, {
					effort: p.effort,
					tools: p.tools,
				});
				return {
					content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
					details: { result },
				};
			} catch (error) {
				const msg = error instanceof Error ? error.message : String(error);
				return { content: [{ type: "text", text: `Tool Search call failed: ${msg}` }], isError: true };
			}
		},
	});

	pi.registerTool({
		name: "anthropic_programmatic_call",
		label: "Anthropic Programmatic Tool Call",
		description:
			"Direct Anthropic Messages call with Programmatic Tool Calling: Claude calls your tools from code it runs in a hosted container. Not available on Haiku 4.5.",
		parameters: pi.zod.object({
			model: pi.zod.string().describe("Executor model compatible with Programmatic Tool Calling"),
			messages: pi.zod
				.array(
					pi.zod.object({
						role: pi.zod.enum(["system", "user", "assistant"]).describe("Message role"),
						content: pi.zod
							.union([pi.zod.string(), pi.zod.array(pi.zod.record(pi.zod.string(), pi.zod.unknown()))])
							.describe("Text, or content blocks. To continue, send back the assistant content unchanged, then tool_result blocks"),
					}),
				)
				.describe("Messages"),
			tools: pi.zod
				.array(
					pi.zod.object({
						name: pi.zod.string().describe("Tool name"),
						description: pi.zod.string().optional().describe("Tool description"),
						input_schema: pi.zod.record(pi.zod.string(), pi.zod.unknown()).describe("JSON Schema"),
					}),
				)
				.min(1)
				.describe("Your tools; callable only from code execution. Calls are returned, not executed"),
			container: pi.zod
				.string()
				.optional()
				.describe("container.id from the previous response; required when returning tool results"),
			maxTokens: pi.zod.number().optional().describe("Max tokens (default: 16000; includes thinking)"),
			effort: pi.zod
				.enum(["low", "medium", "high", "xhigh", "max"])
				.optional()
				.describe("Thinking effort (model default when omitted; Claude 4.6+; xhigh needs 4.7+)"),
		}),
		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			const p = params as {
				model: string;
				messages: AnthropicMessage[];
				tools: AnthropicCustomTool[];
				container?: string;
				maxTokens?: number;
				effort?: string;
			};
			if (!directClient) {
				return {
					content: [{ type: "text", text: "Anthropic direct HTTP client not available." }],
					isError: true,
				};
			}
			try {
				directConfig = {
					...directConfig,
					advisor: { ...directConfig.advisor, enabled: false },
					toolSearch: { ...directConfig.toolSearch, enabled: false },
					programmaticTools: { ...directConfig.programmaticTools, enabled: true },
				};
				directClient = recreateDirectClient(directConfig);
				const result = await directClient.sendMessage(p.messages, p.model, p.maxTokens || DEFAULT_MAX_TOKENS, {
					effort: p.effort,
					tools: p.tools,
					container: p.container,
				});
				return {
					content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
					details: { result },
				};
			} catch (error) {
				const msg = error instanceof Error ? error.message : String(error);
				return {
					content: [{ type: "text", text: `Programmatic Tool Calling failed: ${msg}` }],
					isError: true,
				};
			}
		},
	});

	pi.on("session_shutdown", async () => {
		await store.save();
	});
}
