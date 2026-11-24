/**
 * Anthropic provider extension for OMPv1.
 *
 * Provides:
 * - Anthropic Message Batches API
 * - Tool Search (direct HTTP — beta headers until OMP RFC B)
 * - Programmatic Tool Calling (direct HTTP)
 *
 * Advisor/Watchdog is OMPv1-native — do not reimplement here.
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
  BatchJobStatus,
} from "@omp-provider-capabilities/core";
import { AnthropicBatchClient } from "./batch-client.js";
import {
  AnthropicDirectHttpClient,
  DEFAULT_DIRECT_HTTP_CONFIG,
  DirectHttpFeaturesConfig,
} from "./direct-http.js";

export default function anthropicExtension(pi: ExtensionAPI) {
  const store = new BatchStore();
  const credentialResolver = new CredentialResolver();
  const registry = new CapabilityRegistry();
  const eligibility = new BatchEligibility(registry);
  const betaRegistry = new BetaFeatureRegistry();

  let batchClient: AnthropicBatchClient | null = null;
  let directClient: AnthropicDirectHttpClient | null = null;
  let directConfig: DirectHttpFeaturesConfig = DEFAULT_DIRECT_HTTP_CONFIG;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Anthropic provider extension loaded");

    const creds = await credentialResolver.resolveForProvider("anthropic", ctx);
    if (creds && credentialResolver.isBatchEligible(creds)) {
      const apiKey = process.env.ANTHROPIC_API_KEY || "";
      if (apiKey) {
        batchClient = new AnthropicBatchClient(apiKey, store);
      }
    }

    if (creds && credentialResolver.isDirectHttpEligible(creds)) {
      directClient = new AnthropicDirectHttpClient(
        {
          baseUrl: "https://api.anthropic.com",
          apiKeySource: "environment",
          envVar: "ANTHROPIC_API_KEY",
        },
        directConfig,
      );
    }

    await store.restore();
  });

  // Register batch submit tool
  pi.registerTool({
    name: "anthropic_batch_submit",
    label: "Anthropic Batch Submit",
    description: "Submit a batch job to Anthropic Message Batches API.",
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
      const p = params as { requests: Array<{ id: string; model: string; messages: Array<{ role: string; content: string }> }> };
      if (!batchClient) {
        return {
          content: [{ type: "text", text: "Anthropic batch client not available. Ensure ANTHROPIC_API_KEY is set." }],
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

  // Tool Search via direct HTTP (OMP has no beta-header mutation API yet).
  // Advisor/Watchdog remains OMPv1-native — not registered here.
  pi.registerTool({
    name: "anthropic_tool_search_call",
    label: "Anthropic Tool Search Call",
    description:
      "Direct Anthropic Messages call with Tool Search enabled (beta). Prefer OMPv1 Advisor for watchdog review.",
    parameters: pi.zod.object({
      model: pi.zod.string().describe("Executor model compatible with Tool Search"),
      messages: pi.zod
        .array(
          pi.zod.object({
            role: pi.zod.enum(["system", "user", "assistant"]).describe("Message role"),
            content: pi.zod.string().describe("Message content"),
          }),
        )
        .describe("Messages"),
      maxTokens: pi.zod.number().optional().describe("Max tokens (default: 4096)"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as {
        model: string;
        messages: Array<{ role: string; content: string }>;
        maxTokens?: number;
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
          toolSearch: { ...directConfig.toolSearch, enabled: true },
        };
        directClient = new AnthropicDirectHttpClient(
          {
            baseUrl: "https://api.anthropic.com",
            apiKeySource: "environment",
            envVar: "ANTHROPIC_API_KEY",
          },
          directConfig,
        );
        const result = await directClient.sendMessage(p.messages, p.model, p.maxTokens || 4096);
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

  pi.on("session_shutdown", async () => {
    await store.save();
  });
}
