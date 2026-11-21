/**
 * Provider Capabilities & Batch Execution Extension for OMPv1.
 *
 * Provides:
 * - Provider capability registry
 * - Anthropic Message Batches API integration
 * - OpenAI Batch API integration
 * - Credential resolution (env vars, OMP stored, Keychain)
 * - Direct HTTP scripting for Anthropic beta features:
 *   - Advisor Tool
 *   - Tool Search
 *   - Programmatic Tool Calling
 * - Batch eligibility evaluator
 *
 * Architecture:
 * - Beta features (Advisor, Tool Search, Programmatic Tools) are implemented
 *   by scripting the Anthropic API endpoint directly, outside OMP's request
 *   pipeline. This avoids the need for native OMP changes.
 * - Credentials are handled by OMP or resolved through environment variables
 *   and macOS Keychain — never stored in extension settings.
 * - Settings use the existing OMP extension config pattern (JSON files).
 *
 * Usage:
 * 1. Copy this file to ~/.omp/agent/extensions/ or your project's .omp/extensions/
 * 2. Use /batch commands to manage batch jobs
 * 3. Use /advisor, /tool-search commands for beta features
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { CapabilityRegistry } from "./providers/capabilities.js";
import { BatchStore } from "./batch/persistence.js";
import { BatchEligibility } from "./batch/eligibility.js";
import { CredentialResolver } from "./credentials/resolver.js";
import { BetaFeatureRegistry } from "./features/beta-features.js";
import {
  AnthropicDirectHttpClient,
  DEFAULT_DIRECT_HTTP_CONFIG,
  DirectHttpFeaturesConfig,
} from "./features/direct-http.js";
import { registerBatchTools } from "./commands/batch-tools.js";
import { registerProviderTools } from "./commands/provider-tools.js";
import { registerCommands } from "./commands/commands.js";
import { AnthropicBatchClient } from "./batch/anthropic.js";
import { OpenAIBatchClient } from "./batch/openai.js";

export default function providerCapabilitiesExtension(pi: ExtensionAPI) {
  // Initialize core components
  const capabilityRegistry = new CapabilityRegistry();
  const betaFeatureRegistry = new BetaFeatureRegistry();
  const batchStore = new BatchStore();
  const eligibility = new BatchEligibility(capabilityRegistry);
  const credentialResolver = new CredentialResolver();

  // Provider-specific batch clients
  let anthropicClient: AnthropicBatchClient | null = null;
  let openaiClient: OpenAIBatchClient | null = null;

  // Direct HTTP client for Anthropic beta features
  let directHttpClient: AnthropicDirectHttpClient | null = null;
  let directHttpConfig: DirectHttpFeaturesConfig = DEFAULT_DIRECT_HTTP_CONFIG;

  // Initialize on session start
  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Provider Capabilities extension loaded");

    // Resolve credentials for all providers
    const anthropicCreds = await credentialResolver.resolveForProvider("anthropic", ctx);
    const openaiCreds = await credentialResolver.resolveForProvider("openai", ctx);

    // Initialize batch clients with resolved credentials
    if (anthropicCreds && credentialResolver.isBatchEligible(anthropicCreds)) {
      const apiKey = process.env.ANTHROPIC_API_KEY || "";
      if (apiKey) {
        anthropicClient = new AnthropicBatchClient(apiKey, batchStore);
      }
    }

    if (openaiCreds && credentialResolver.isBatchEligible(openaiCreds)) {
      const apiKey = process.env.OPENAI_API_KEY || "";
      if (apiKey) {
        openaiClient = new OpenAIBatchClient(apiKey, batchStore);
      }
    }

    // Initialize direct HTTP client for beta features
    if (anthropicCreds && credentialResolver.isDirectHttpEligible(anthropicCreds)) {
      directHttpClient = new AnthropicDirectHttpClient(
        {
          baseUrl: "https://api.anthropic.com",
          apiKeySource: "environment",
          envVar: "ANTHROPIC_API_KEY",
        },
        directHttpConfig,
      );
    }

    // Restore batch job state from persistence
    await batchStore.restore();
  });

  // Register batch management tools
  registerBatchTools(pi, {
    capabilityRegistry,
    batchStore,
    eligibility,
    credentialResolver,
    getAnthropicClient: () => anthropicClient,
    getOpenAIClient: () => openaiClient,
  });

  // Register provider info tools
  registerProviderTools(pi, { capabilityRegistry, betaFeatureRegistry });

  // Register slash commands
  registerCommands(pi, {
    capabilityRegistry,
    batchStore,
    eligibility,
    getAnthropicClient: () => anthropicClient,
    getOpenAIClient: () => openaiClient,
  });

  // Register direct HTTP tools for beta features
  pi.registerTool({
    name: "advisor_call",
    label: "Advisor Call",
    description:
      "Make a direct API call to Anthropic with the Advisor Tool enabled. " +
      "This bypasses OMP's request pipeline and calls Anthropic directly.",
    parameters: pi.zod.object({
      model: pi.zod.string().describe("Executor model (e.g., claude-sonnet-4-20250514)"),
      messages: pi.zod
        .array(
          pi.zod.object({
            role: pi.zod.enum(["system", "user", "assistant"]).describe("Message role"),
            content: pi.zod.string().describe("Message content"),
          }),
        )
        .describe("Messages for the request"),
      maxTokens: pi.zod.number().optional().describe("Max tokens (default: 4096)"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { model: string; messages: Array<{ role: string; content: string }>; maxTokens?: number };

      if (!directHttpClient) {
        return {
          content: [
            {
              type: "text",
              text: "Direct HTTP client not available. Ensure ANTHROPIC_API_KEY is set and Advisor is enabled.",
            },
          ],
          isError: true,
        };
      }

      try {
        const result = await directHttpClient.sendMessage(p.messages, p.model, p.maxTokens || 4096);
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
          details: { result },
        };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text", text: `Advisor call failed: ${msg}` }],
          isError: true,
        };
      }
    },
  });

  // Register tool to enable/disable beta features
  pi.registerTool({
    name: "beta_feature_toggle",
    label: "Beta Feature Toggle",
    description: "Enable or disable a provider beta feature (advisor, tool_search, programmatic_tools)",
    parameters: pi.zod.object({
      provider: pi.zod.string().describe("Provider (e.g., anthropic)"),
      feature: pi.zod.string().describe("Feature name (advisor, tool_search, programmatic_tools)"),
      enabled: pi.zod.boolean().describe("Whether to enable or disable the feature"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { provider: string; feature: string; enabled: boolean };

      if (p.enabled) {
        betaFeatureRegistry.enable(p.provider, p.feature);
      } else {
        betaFeatureRegistry.disable(p.provider, p.feature);
      }

      const feature = betaFeatureRegistry.get(p.provider, p.feature);
      return {
        content: [
          {
            type: "text",
            text: `${p.provider}:${p.feature} is now ${p.enabled ? "enabled" : "disabled"}.`,
          },
        ],
        details: { feature },
      };
    },
  });

  // Persist batch state on session shutdown
  pi.on("session_shutdown", async () => {
    await batchStore.save();
  });
}
