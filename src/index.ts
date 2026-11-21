/**
 * Provider Capabilities & Batch Execution Extension for OMPv1.
 *
 * Provides:
 * - Provider capability registry
 * - Anthropic Message Batches API integration
 * - OpenAI Batch API integration
 * - Credential resolution (env vars, OMP stored, Swift Keychain)
 * - Direct HTTP scripting for provider-native server-side tools:
 *   - Anthropic: Advisor Tool, Tool Search, Programmatic Tool Calling
 *   - OpenAI: MCP server-side tools via Responses API
 *   - Gemini: Server-side Google Search, Map, Context Circulation
 *   - Groq: Built-in tools (web search, code execution) + Compound agent
 *   - xAI: Agentic tools (web browse, X search, code execution)
 * - Batch eligibility evaluator
 *
 * Architecture:
 * - Server-side features are implemented by scripting each provider's API
 *   endpoint directly, outside OMP's request pipeline. This avoids the need
 *   for native OMP changes.
 * - Credentials are handled by OMP or resolved through environment variables
 *   and macOS Keychain (via Swift Security.framework) — never stored in
 *   extension settings.
 * - Settings use the existing OMP extension config pattern (JSON files).
 *
 * Usage:
 * 1. Copy this file to ~/.omp/agent/extensions/ or your project's .omp/extensions/
 * 2. Use /batch commands to manage batch jobs
 * 3. Use provider-specific tools for server-side features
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
import {
  OpenAIDirectHttpClient,
  GeminiDirectHttpClient,
  GroqDirectHttpClient,
  xAIDirectHttpClient,
  ProviderServerSideFeatureRegistry,
  DEFAULT_OPENAI_DIRECT_HTTP_CONFIG,
  DEFAULT_GEMINI_DIRECT_HTTP_CONFIG,
  DEFAULT_GROQ_DIRECT_HTTP_CONFIG,
  DEFAULT_XAI_DIRECT_HTTP_CONFIG,
} from "./features/direct-http-multi.js";
import { registerBatchTools } from "./commands/batch-tools.js";
import { registerProviderTools } from "./commands/provider-tools.js";
import { registerCommands } from "./commands/commands.js";
import { AnthropicBatchClient } from "./batch/anthropic.js";
import { OpenAIBatchClient } from "./batch/openai.js";

export default function providerCapabilitiesExtension(pi: ExtensionAPI) {
  // Initialize core components
  const capabilityRegistry = new CapabilityRegistry();
  const betaFeatureRegistry = new BetaFeatureRegistry();
  const serverSideFeatureRegistry = new ProviderServerSideFeatureRegistry();
  const batchStore = new BatchStore();
  const eligibility = new BatchEligibility(capabilityRegistry);
  const credentialResolver = new CredentialResolver();

  // Provider-specific batch clients
  let anthropicClient: AnthropicBatchClient | null = null;
  let openaiClient: OpenAIBatchClient | null = null;

  // Direct HTTP clients for provider-native server-side tools
  let anthropicDirectClient: AnthropicDirectHttpClient | null = null;
  let anthropicDirectConfig: DirectHttpFeaturesConfig = DEFAULT_DIRECT_HTTP_CONFIG;

  let openaiDirectClient: OpenAIDirectHttpClient | null = null;
  let openaiDirectConfig = DEFAULT_OPENAI_DIRECT_HTTP_CONFIG;

  let geminiDirectClient: GeminiDirectHttpClient | null = null;
  let geminiDirectConfig = DEFAULT_GEMINI_DIRECT_HTTP_CONFIG;

  let groqDirectClient: GroqDirectHttpClient | null = null;
  let groqDirectConfig = DEFAULT_GROQ_DIRECT_HTTP_CONFIG;

  let xaiDirectClient: xAIDirectHttpClient | null = null;
  let xaiDirectConfig = DEFAULT_XAI_DIRECT_HTTP_CONFIG;

  // Initialize on session start
  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Provider Capabilities extension loaded");

    // Resolve credentials for all providers
    const anthropicCreds = await credentialResolver.resolveForProvider("anthropic", ctx);
    const openaiCreds = await credentialResolver.resolveForProvider("openai", ctx);
    const geminiCreds = await credentialResolver.resolveForProvider("gemini", ctx);
    const groqCreds = await credentialResolver.resolveForProvider("groq", ctx);
    const xaiCreds = await credentialResolver.resolveForProvider("xai", ctx);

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

    // Initialize direct HTTP clients for server-side tools
    if (anthropicCreds && credentialResolver.isDirectHttpEligible(anthropicCreds)) {
      anthropicDirectClient = new AnthropicDirectHttpClient(
        {
          baseUrl: "https://api.anthropic.com",
          apiKeySource: "environment",
          envVar: "ANTHROPIC_API_KEY",
        },
        anthropicDirectConfig,
      );
    }

    if (openaiCreds && credentialResolver.isDirectHttpEligible(openaiCreds)) {
      openaiDirectClient = new OpenAIDirectHttpClient(openaiDirectConfig);
    }

    if (geminiCreds && credentialResolver.isDirectHttpEligible(geminiCreds)) {
      geminiDirectClient = new GeminiDirectHttpClient(geminiDirectConfig);
    }

    if (groqCreds && credentialResolver.isDirectHttpEligible(groqCreds)) {
      groqDirectClient = new GroqDirectHttpClient(groqDirectConfig);
    }

    if (xaiCreds && credentialResolver.isDirectHttpEligible(xaiCreds)) {
      xaiDirectClient = new xAIDirectHttpClient(xaiDirectConfig);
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
  registerProviderTools(pi, { capabilityRegistry, betaFeatureRegistry, serverSideFeatureRegistry });

  // Register slash commands
  registerCommands(pi, {
    capabilityRegistry,
    batchStore,
    eligibility,
    getAnthropicClient: () => anthropicClient,
    getOpenAIClient: () => openaiClient,
  });

  // Register direct HTTP tool for Anthropic Advisor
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

      if (!anthropicDirectClient) {
        return {
          content: [
            {
              type: "text",
              text: "Anthropic direct HTTP client not available. Ensure ANTHROPIC_API_KEY is set.",
            },
          ],
          isError: true,
        };
      }

      try {
        const result = await anthropicDirectClient.sendMessage(p.messages, p.model, p.maxTokens || 4096);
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

  // Register direct HTTP tool for OpenAI server-side tools
  pi.registerTool({
    name: "openai_server_side_call",
    label: "OpenAI Server-Side Call",
    description:
      "Make a direct API call to OpenAI's Responses API with server-side tools. " +
      "Supports: Code Interpreter, Web Search, File Search.",
    parameters: pi.zod.object({
      model: pi.zod.string().describe("Model (e.g., gpt-4o, gpt-6.2-astra)"),
      input: pi.zod.string().describe("Input message or conversation"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { model: string; input: string };

      if (!openaiDirectClient) {
        return {
          content: [{ type: "text", text: "OpenAI direct HTTP client not available. Ensure OPENAI_API_KEY is set." }],
          isError: true,
        };
      }

      try {
        const result = await openaiDirectClient.sendMessage(p.input, p.model);
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
          details: { result },
        };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text", text: `OpenAI server-side call failed: ${msg}` }],
          isError: true,
        };
      }
    },
  });

  // Register direct HTTP tool for Gemini server-side tools
  pi.registerTool({
    name: "gemini_server_side_call",
    label: "Gemini Server-Side Call",
    description:
      "Make a direct API call to Gemini with server-side Google Search, Map, or context circulation enabled.",
    parameters: pi.zod.object({
      model: pi.zod.string().describe("Model (e.g., gemini-2.0-flash, gemini-3.8-flash)"),
      content: pi.zod.string().describe("Input content"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { model: string; content: string };

      if (!geminiDirectClient) {
        return {
          content: [{ type: "text", text: "Gemini direct HTTP client not available. Ensure GOOGLE_API_KEY is set." }],
          isError: true,
        };
      }

      try {
        const result = await geminiDirectClient.sendMessage(
          [{ role: "user", parts: [{ text: p.content }] }],
          p.model,
        );
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
          details: { result },
        };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text", text: `Gemini server-side call failed: ${msg}` }],
          isError: true,
        };
      }
    },
  });

  // Register direct HTTP tool for Groq built-in tools
  pi.registerTool({
    name: "groq_server_side_call",
    label: "Groq Server-Side Call",
    description:
      "Make a direct API call to Groq with built-in server-side tools (web search, code execution) or Compound agent.",
    parameters: pi.zod.object({
      model: pi.zod.string().describe("Model (e.g., openai/gpt-oss-20b, compound)"),
      messages: pi.zod
        .array(
          pi.zod.object({
            role: pi.zod.enum(["system", "user", "assistant"]).describe("Message role"),
            content: pi.zod.string().describe("Message content"),
          }),
        )
        .describe("Messages for the request"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { model: string; messages: Array<{ role: string; content: string }> };

      if (!groqDirectClient) {
        return {
          content: [{ type: "text", text: "Groq direct HTTP client not available. Ensure GROQ_API_KEY is set." }],
          isError: true,
        };
      }

      try {
        const result = await groqDirectClient.sendMessage(p.messages, p.model);
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
          details: { result },
        };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text", text: `Groq server-side call failed: ${msg}` }],
          isError: true,
        };
      }
    },
  });

  // Register direct HTTP tool for xAI agentic tools
  pi.registerTool({
    name: "xai_agentic_call",
    label: "xAI Agentic Call",
    description:
      "Make a direct API call to xAI with agentic server-side tools (web browse, X search, code execution).",
    parameters: pi.zod.object({
      model: pi.zod.string().describe("Model (e.g., grok-4.1-fast)"),
      messages: pi.zod
        .array(
          pi.zod.object({
            role: pi.zod.enum(["system", "user", "assistant"]).describe("Message role"),
            content: pi.zod.string().describe("Message content"),
          }),
        )
        .describe("Messages for the request"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { model: string; messages: Array<{ role: string; content: string }> };

      if (!xaiDirectClient) {
        return {
          content: [{ type: "text", text: "xAI direct HTTP client not available. Ensure XAI_API_KEY is set." }],
          isError: true,
        };
      }

      try {
        const result = await xaiDirectClient.sendMessage(p.messages, p.model);
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
          details: { result },
        };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text", text: `xAI agentic call failed: ${msg}` }],
          isError: true,
        };
      }
    },
  });

  // Register tool to enable/disable server-side features across all providers
  pi.registerTool({
    name: "server_side_feature_toggle",
    label: "Server-Side Feature Toggle",
    description:
      "Enable or disable a provider server-side feature (anthropic:advisor, openai:code_interpreter, openai:web_search, openai:file_search, gemini:google_search, groq:web_search, xai:web_browse, etc.)",
    parameters: pi.zod.object({
      provider: pi.zod.string().describe("Provider (anthropic, openai, gemini, groq, xai)"),
      feature: pi.zod.string().describe("Feature name"),
      enabled: pi.zod.boolean().describe("Whether to enable or disable the feature"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { provider: string; feature: string; enabled: boolean };

      // Try server-side feature registry first
      let success = serverSideFeatureRegistry.enable(p.provider, p.feature);
      if (!success && p.enabled) {
        success = serverSideFeatureRegistry.enable(p.provider, p.feature);
      } else if (!success && !p.enabled) {
        success = serverSideFeatureRegistry.disable(p.provider, p.feature);
      }

      // Fall back to beta feature registry for Anthropic features
      if (!success) {
        if (p.enabled) {
          betaFeatureRegistry.enable(p.provider, p.feature);
        } else {
          betaFeatureRegistry.disable(p.provider, p.feature);
        }
        success = true;
      }

      const feature = serverSideFeatureRegistry.get(p.provider, p.feature);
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
