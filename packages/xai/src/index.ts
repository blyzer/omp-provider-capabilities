/** xAI provider extension for OMPv1. */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  BatchStore,
  CredentialResolver,
  CapabilityRegistry,
  BatchEligibility,
  OpenAICompatibleBatchClient,
} from "@omp-provider-capabilities/core";

export interface xAIAgenticToolConfig {
  webBrowse: boolean;
  xSearch: boolean;
  codeExecution: boolean;
  documentRetrieval: boolean;
}

export const DEFAULT_XAI_CONFIG: xAIAgenticToolConfig = {
  webBrowse: false,
  xSearch: false,
  codeExecution: false,
  documentRetrieval: false,
};

export class xAIDirectHttpClient {
  private apiKey: string;
  private config: xAIAgenticToolConfig;

  constructor(apiKey: string, config: xAIAgenticToolConfig) {
    this.apiKey = apiKey;
    this.config = config;
  }

  async sendMessage(messages: Array<{ role: string; content: string }>, model: string): Promise<unknown> {
    const body: Record<string, unknown> = { model, messages };
    const tools: Array<Record<string, unknown>> = [];
    if (this.config.webBrowse) tools.push({ type: "function", function: { name: "web_browse" } });
    if (this.config.xSearch) tools.push({ type: "function", function: { name: "x_search" } });
    if (this.config.codeExecution) tools.push({ type: "function", function: { name: "code_execution" } });
    if (this.config.documentRetrieval) tools.push({ type: "function", function: { name: "document_retrieval" } });
    if (tools.length > 0) body.tools = tools;

    const response = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`xAI direct HTTP failed: ${response.status} ${errorText}`);
    }
    return response.json();
  }
}

export default function xaiExtension(pi: ExtensionAPI) {
  const store = new BatchStore();
  const credentialResolver = new CredentialResolver();
  const registry = new CapabilityRegistry();
  const eligibility = new BatchEligibility(registry);

  let batchClient: OpenAICompatibleBatchClient | null = null;
  let directClient: xAIDirectHttpClient | null = null;
  let agenticConfig: xAIAgenticToolConfig = DEFAULT_XAI_CONFIG;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("xAI provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("xai", ctx);
    if (creds && credentialResolver.isBatchEligible(creds)) {
      const apiKey = process.env.XAI_API_KEY || "";
      if (apiKey) {
        batchClient = new OpenAICompatibleBatchClient(
          { baseUrl: "https://api.x.ai", apiKey },
          store,
          "xai",
        );
        directClient = new xAIDirectHttpClient(apiKey, agenticConfig);
      }
    }
    await store.restore();
  });

  pi.registerTool({
    name: "xai_batch_submit",
    label: "xAI Batch Submit",
    description: "Submit a batch job to xAI.",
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
        return { content: [{ type: "text", text: "xAI batch client not available." }], isError: true };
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
    name: "xai_agentic_call",
    label: "xAI Agentic Call",
    description:
      "Direct xAI call with hosted agentic tools (prefer code_execution). Prefer OMPv1 web_search for browse/search.",
    parameters: pi.zod.object({
      model: pi.zod.string().describe("Model (e.g., grok-4.1-fast)"),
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
        return { content: [{ type: "text", text: "xAI direct HTTP client not available." }], isError: true };
      }
      try {
        const result = await directClient.sendMessage(p.messages, p.model);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], details: { result } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `xAI agentic call failed: ${msg}` }], isError: true };
      }
    },
  });

  pi.on("session_shutdown", async () => {
    await store.save();
  });
}
