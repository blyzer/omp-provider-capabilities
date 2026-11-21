/**
 * Provider Capabilities & Batch Execution Extension for OMPv1.
 *
 * Provides:
 * - Provider capability registry
 * - Anthropic Message Batches API integration
 * - OpenAI Batch API integration
 * - Credential resolution
 * - Beta features (Advisor, Tool Search)
 * - Batch eligibility evaluator
 *
 * Usage:
 * 1. Copy this file to ~/.omp/agent/extensions/ or your project's .omp/extensions/
 * 2. Use /batch commands to manage batch jobs
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { CapabilityRegistry } from "./providers/capabilities.js";
import { BatchStore } from "./batch/persistence.js";
import { BatchEligibility } from "./batch/eligibility.js";
import { CredentialResolver } from "./credentials/resolver.js";
import { BetaFeatureRegistry } from "./features/beta-features.js";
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

  // Initialize on session start
  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Provider Capabilities extension loaded");

    // Initialize batch clients with resolved credentials
    const anthropicCreds = await credentialResolver.resolveForProvider("anthropic", ctx);
    if (anthropicCreds && credentialResolver.isBatchEligible(anthropicCreds)) {
      const apiKey = process.env.ANTHROPIC_API_KEY || "";
      if (apiKey) {
        anthropicClient = new AnthropicBatchClient(apiKey, batchStore);
      }
    }

    const openaiCreds = await credentialResolver.resolveForProvider("openai", ctx);
    if (openaiCreds && credentialResolver.isBatchEligible(openaiCreds)) {
      const apiKey = process.env.OPENAI_API_KEY || "";
      if (apiKey) {
        openaiClient = new OpenAIBatchClient(apiKey, batchStore);
      }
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

  // Persist batch state on session shutdown
  pi.on("session_shutdown", async () => {
    await batchStore.save();
  });
}
