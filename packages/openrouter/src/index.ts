/** OpenRouter provider extension for OMPv1. */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  BatchStore,
  CredentialResolver,
  CapabilityRegistry,
  BatchEligibility,
  OpenAICompatibleBatchClient,
} from "@omp-provider-capabilities/core";

export interface OpenRouterServerToolConfig {
  shell: boolean;
  webSearch: boolean;
}

export const DEFAULT_OPENROUTER_CONFIG: OpenRouterServerToolConfig = {
  shell: false,
  webSearch: false,
};

export class OpenRouterDirectHttpClient {
  private apiKey: string;
  private config: OpenRouterServerToolConfig;

  constructor(apiKey: string, config: OpenRouterServerToolConfig) {
    this.apiKey = apiKey;
    this.config = config;
  }

  async sendMessage(messages: Array<{ role: string; content: string }>, model: string): Promise<unknown> {
    const body: Record<string, unknown> = { model, messages };
    const tools: Array<Record<string, unknown>> = [];
    if (this.config.shell) tools.push({ type: "shell" });
    if (this.config.webSearch) tools.push({ type: "web_search" });
    if (tools.length > 0) body.tools = tools;

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter direct HTTP failed: ${response.status} ${errorText}`);
    }
    return response.json();
  }
}

export default function openrouterExtension(pi: ExtensionAPI) {
  const store = new BatchStore();
  const credentialResolver = new CredentialResolver();
  const registry = new CapabilityRegistry();
  const eligibility = new BatchEligibility(registry);

  let batchClient: OpenAICompatibleBatchClient | null = null;
  let directClient: OpenRouterDirectHttpClient | null = null;
  let serverToolConfig: OpenRouterServerToolConfig = DEFAULT_OPENROUTER_CONFIG;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("OpenRouter provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("openrouter", ctx);
    if (creds && credentialResolver.isBatchEligible(creds)) {
      const apiKey = process.env.OPENROUTER_API_KEY || "";
      if (apiKey) {
        batchClient = new OpenAICompatibleBatchClient(
          { baseUrl: "https://openrouter.ai/api", apiKey },
          store,
          "openrouter",
        );
        directClient = new OpenRouterDirectHttpClient(apiKey, serverToolConfig);
      }
    }
    await store.restore();
  });

  pi.registerTool({
    name: "openrouter_batch_submit",
    label: "OpenRouter Batch Submit",
    description: "Submit a batch job to OpenRouter.",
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
        return { content: [{ type: "text", text: "OpenRouter batch client not available." }], isError: true };
      }
      try {
        const job = await batchClient.submit(p.requests);
        return { content: [{ type: "text", text: `Batch submitted: ${job.id}` }], details: { job } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `Batch submit failed: ${msg}` }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "openrouter_server_side_call",
    label: "OpenRouter Server-Side Call",
    description: "Make a direct API call to OpenRouter with server tools (shell, web search).",
    parameters: pi.zod.object({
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
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { model: string; messages: Array<{ role: string; content: string }> };
      if (!directClient) {
        return { content: [{ type: "text", text: "OpenRouter direct HTTP client not available." }], isError: true };
      }
      try {
        const result = await directClient.sendMessage(p.messages, p.model);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], details: { result } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `OpenRouter server-side call failed: ${msg}` }], isError: true };
      }
    },
  });

  pi.on("session_shutdown", async () => {
    await store.save();
  });
}
export { OpenRouterAgentSDK } from './agent-sdk';
