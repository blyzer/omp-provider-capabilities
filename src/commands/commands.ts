/**
 * Slash commands for user interaction.
 */

import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { CapabilityRegistry } from "../providers/capabilities.js";
import { BatchStore } from "../batch/persistence.js";
import { BatchEligibility } from "../batch/eligibility.js";
import { AnthropicBatchClient } from "../batch/anthropic.js";
import { OpenAIBatchClient } from "../batch/openai.js";

export interface CommandsDeps {
  capabilityRegistry: CapabilityRegistry;
  batchStore: BatchStore;
  eligibility: BatchEligibility;
  getAnthropicClient: () => AnthropicBatchClient | null;
  getOpenAIClient: () => OpenAIBatchClient | null;
}

export function registerCommands(pi: ExtensionAPI, deps: CommandsDeps) {
  // /provider-capabilities command
  pi.registerCommand("provider-capabilities", {
    description: "Show provider capabilities and batch support",
    async handler(_args, ctx) {
      const providers = deps.capabilityRegistry.getAllProviders();
      const lines = providers.map((p) => {
        const batch = p.batch.supported ? "✓ batch" : "✗ no batch";
        return `  - ${p.name} (${p.provider}): ${batch}`;
      });

      ctx.ui?.notify?.(`Provider Capabilities:\n${lines.join("\n")}`, "info");
    },
  });

  // /batch list command
  pi.registerCommand("batch", {
    description: "Batch job management (list, status, cancel)",
    async handler(args, ctx) {
      const subCmd = (args || "list").toString().trim();

      if (subCmd === "list" || subCmd === "") {
        const jobs = deps.batchStore.listJobs();
        if (jobs.length === 0) {
          ctx.ui?.notify?.("No batch jobs found.", "info");
          return;
        }
        const lines = jobs.map((j) => {
          return `  ${j.id}: ${j.provider} | ${j.status} | ${j.requests.length} reqs`;
        });
        ctx.ui?.notify?.(`Batch Jobs:\n${lines.join("\n")}`, "info");
      } else if (subCmd.startsWith("status ")) {
        const jobId = subCmd.slice(7).trim();
        const job = deps.batchStore.getJob(jobId);
        if (!job) {
          ctx.ui?.notify?.(`Job not found: ${jobId}`, "error");
          return;
        }
        ctx.ui?.notify?.(
          `${job.provider} | ${job.status} | ${job.requests.length} reqs | ${job.results.length} results`,
          "info",
        );
      } else if (subCmd.startsWith("cancel ")) {
        const jobId = subCmd.slice(7).trim();
        const job = deps.batchStore.getJob(jobId);
        if (!job) {
          ctx.ui?.notify?.(`Job not found: ${jobId}`, "error");
          return;
        }
        const client =
          job.provider === "anthropic" ? deps.getAnthropicClient() : deps.getOpenAIClient();
        if (client) {
          await client.cancel(jobId);
          ctx.ui?.notify?.(`Cancellation requested for ${jobId}`, "info");
        } else {
          ctx.ui?.notify?.(`No client available for ${job.provider}`, "error");
        }
      } else {
        ctx.ui?.notify?.("Usage: /batch [list|status <id>|cancel <id>]", "warning");
      }
    },
  });
}
