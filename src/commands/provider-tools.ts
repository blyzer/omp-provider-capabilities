/**
 * Provider info tools for LLM invocation.
 */

import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { CapabilityRegistry } from "../providers/capabilities.js";
import { BetaFeatureRegistry } from "../features/beta-features.js";
import { ProviderServerSideFeatureRegistry } from "../features/direct-http-multi.js";

export interface ProviderToolsDeps {
  capabilityRegistry: CapabilityRegistry;
  betaFeatureRegistry: BetaFeatureRegistry;
  serverSideFeatureRegistry?: ProviderServerSideFeatureRegistry;
}

export function registerProviderTools(pi: ExtensionAPI, deps: ProviderToolsDeps) {
  const z = pi.zod;

  pi.registerTool({
    name: "provider_info",
    label: "Provider Info",
    description: "Get information about a provider's capabilities, batch support, and features",
    parameters: z.object({
      provider: z.string().optional().describe("Provider name (e.g., anthropic, openai). Omit for all providers."),
      includeBeta: z.boolean().describe("Include beta features"),
    }),
    async execute(_toolCallId, params) {
      const p = params as { provider?: string; includeBeta?: boolean };
      const { provider, includeBeta = false } = p;

      if (provider) {
        const cap = deps.capabilityRegistry.getProvider(provider as any);
        if (!cap) {
          return {
            content: [{ type: "text", text: `Provider not found: ${provider}` }],
            isError: true,
          };
        }

        const lines = [
          `Provider: ${cap.name} (${cap.provider})`,
          `OpenAI Compatible: ${cap.openaiCompatible}`,
          `Auth Modes: ${cap.authModes.join(", ")}`,
          `Batch Supported: ${cap.batch.supported}`,
          cap.batch.docsUrl ? `Batch Docs: ${cap.batch.docsUrl}` : "",
          "",
          "Features:",
        ].filter(Boolean);

        for (const feature of cap.features) {
          const show = includeBeta || feature.status !== "beta";
          if (show) {
            lines.push(`  - ${feature.name} (${feature.status}): ${feature.description}`);
          }
        }

        const betaFeatures = deps.betaFeatureRegistry.getAll(cap.provider);
        if (includeBeta && betaFeatures.length > 0) {
          lines.push("");
          lines.push("Beta Features:");
          for (const bf of betaFeatures) {
            lines.push(
              `  - ${bf.name}: ${bf.description} (direct HTTP: ${bf.directHttpSupported})`,
            );
          }
        }

        // Add server-side features from multi-provider registry
        if (deps.serverSideFeatureRegistry) {
          const serverSideFeatures = deps.serverSideFeatureRegistry.getByProvider(cap.provider);
          if (serverSideFeatures.length > 0) {
            lines.push("");
            lines.push("Server-Side Tools (direct HTTP):");
            for (const sf of serverSideFeatures) {
              const status = sf.enabled ? "✓ enabled" : "✗ disabled";
              lines.push(`  - ${sf.feature} (${status}): ${sf.description}`);
            }
          }
        }

        return { content: [{ type: "text", text: lines.join("\n") }] };
      }

      // List all providers
      const providers = deps.capabilityRegistry.getAllProviders();
      const lines = providers.map((p) => {
        const batch = p.batch.supported ? "✓ batch" : "✗ no batch";
        return `- ${p.name} (${p.provider}): ${batch}`;
      });

      return {
        content: [{ type: "text", text: `Available Providers:\n${lines.join("\n")}` }],
      };
    },
  });
}
