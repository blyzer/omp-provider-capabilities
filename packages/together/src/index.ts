/** Together AI provider extension for OMPv1. */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  BatchStore,
  CredentialResolver,
  CapabilityRegistry,
  BatchEligibility,
  isPluginSettingEnabled,
  registerBatchTools,
} from "@omp-provider-capabilities/core";
import { TogetherBatchClient } from "./batch-client.js";

export default function togetherExtension(pi: ExtensionAPI) {
  const store = new BatchStore();
  const credentialResolver = new CredentialResolver();
  const registry = new CapabilityRegistry();
  const eligibility = new BatchEligibility(registry);

  let batchClient: TogetherBatchClient | null = null;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Together AI provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("together", ctx);
    if (creds && credentialResolver.isBatchEligible(creds)) {
      const apiKey = process.env.TOGETHER_API_KEY || "";
      if (apiKey) {
        batchClient = new TogetherBatchClient(apiKey, store);
      }
    }
    await store.restore();
  });

  // Settings are read once: a change takes effect the next time OMP starts.
  if (isPluginSettingEnabled("together", "batch.enabled", "batch")) {
    registerBatchTools(pi, {
      provider: "together",
      label: "Together AI",
      description: "Submit a batch job to Together AI (async). One model per batch.",
      unavailable: "Together AI batch client not available. Set TOGETHER_API_KEY.",
      store,
      getClient: () => batchClient,
    });
  }

  pi.on("session_shutdown", async () => {
    await store.save();
  });
}
export { TogetherAgentSDK } from './agent-sdk';
