/** Cloudflare Workers AI provider extension for OMPv1. */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  BatchStore,
  CredentialResolver,
  CapabilityRegistry,
  BatchEligibility,
  isPluginSettingEnabled,
  registerBatchTools,
} from "@omp-provider-capabilities/core";
import { CloudflareBatchClient } from "./batch-client.js";

export { CloudflareBatchClient };

export default function cloudflareExtension(pi: ExtensionAPI) {
  const store = new BatchStore();
  const credentialResolver = new CredentialResolver();
  const registry = new CapabilityRegistry();
  const eligibility = new BatchEligibility(registry);

  let batchClient: CloudflareBatchClient | null = null;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Cloudflare provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("cloudflare", ctx);
    if (creds && credentialResolver.isBatchEligible(creds)) {
      const apiKey = process.env.CLOUDFLARE_API_TOKEN || "";
      const accountId = process.env.CLOUDFLARE_ACCOUNT_ID || "";
      if (apiKey && accountId) {
        batchClient = new CloudflareBatchClient(apiKey, accountId, store);
      }
    }
    await store.restore();
  });

  // Settings are read once: a change takes effect the next time OMP starts.
  if (isPluginSettingEnabled("cloudflare", "batch.enabled", "batch")) {
    registerBatchTools(pi, {
      provider: "cloudflare",
      label: "Cloudflare",
      description: "Submit a batch job to Cloudflare Workers AI (queue-based). One model per batch.",
      unavailable: "Cloudflare batch client not available. Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.",
      store,
      getClient: () => batchClient,
    });
  }

  pi.on("session_shutdown", async () => {
    await store.save();
  });
}
export { CloudflareAgentSDK } from './agent-sdk';
