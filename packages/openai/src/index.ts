/**
 * OpenAI provider extension for OMPv1.
 *
 * Provides:
 * - OpenAI Batch API
 * - Server-side tools: Code Interpreter, File Search
 *   (Web Search is OMPv1-native via the web_search tool — not duplicated here)
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  BatchStore,
  CredentialResolver,
  CapabilityRegistry,
  BatchEligibility,
} from "@omp-provider-capabilities/core";
import { OpenAIBatchClient } from "./batch-client.js";

export interface OpenAIServerSideToolConfig {
  codeInterpreter: boolean;
  webSearch: boolean;
  fileSearch: boolean;
  fileSearchVectorStoreIds?: string[];
}

export const DEFAULT_OPENAI_CONFIG: OpenAIServerSideToolConfig = {
  codeInterpreter: false,
  webSearch: false,
  fileSearch: false,
};

export class OpenAIDirectHttpClient {
  private config: OpenAIServerSideToolConfig;
  private apiKey: string;

  constructor(apiKey: string, config: OpenAIServerSideToolConfig) {
    this.apiKey = apiKey;
    this.config = config;
  }

  async sendMessage(input: string, model: string): Promise<unknown> {
    const body: Record<string, unknown> = { model, input };
    const tools: Array<Record<string, unknown>> = [];

    if (this.config.codeInterpreter) tools.push({ type: "code_interpreter" });
    if (this.config.webSearch) tools.push({ type: "web_search" });
    if (this.config.fileSearch) {
      const fs: Record<string, unknown> = { type: "file_search" };
      if (this.config.fileSearchVectorStoreIds?.length) {
        fs.vector_store_ids = this.config.fileSearchVectorStoreIds;
      }
      tools.push(fs);
    }

    if (tools.length > 0) body.tools = tools;

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI direct HTTP failed: ${response.status} ${errorText}`);
    }
    return response.json();
  }
}

// For Codex harness, install separately:
//   omp plugin install @omp-provider-capabilities/codex

export default function openaiExtension(pi: ExtensionAPI) {
  const store = new BatchStore();
  const credentialResolver = new CredentialResolver();
  const registry = new CapabilityRegistry();
  const eligibility = new BatchEligibility(registry);

  let batchClient: OpenAIBatchClient | null = null;
  let directClient: OpenAIDirectHttpClient | null = null;
  let serverSideConfig: OpenAIServerSideToolConfig = DEFAULT_OPENAI_CONFIG;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("OpenAI provider extension loaded");

    const creds = await credentialResolver.resolveForProvider("openai", ctx);
    if (creds && credentialResolver.isBatchEligible(creds)) {
      const apiKey = process.env.OPENAI_API_KEY || "";
      if (apiKey) {
        batchClient = new OpenAIBatchClient(apiKey, store);
        directClient = new OpenAIDirectHttpClient(apiKey, serverSideConfig);
      }
    }

    await store.restore();
  });

  // Register batch submit tool
  pi.registerTool({
    name: "openai_batch_submit",
    label: "OpenAI Batch Submit",
    description: "Submit a batch job to OpenAI Batch API.",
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
          content: [{ type: "text", text: "OpenAI batch client not available. Ensure OPENAI_API_KEY is set." }],
          isError: true,
        };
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

  // Register server-side tools call
  pi.registerTool({
    name: "openai_server_side_call",
    label: "OpenAI Server-Side Call",
    description:
      "Direct OpenAI Responses call with hosted Code Interpreter and/or File Search. Prefer OMPv1 web_search for search.",
    parameters: pi.zod.object({
      model: pi.zod.string().describe("Model (e.g., gpt-4o)"),
      input: pi.zod.string().describe("Input message"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as { model: string; input: string };
      if (!directClient) {
        return {
          content: [{ type: "text", text: "OpenAI direct HTTP client not available." }],
          isError: true,
        };
      }
      try {
        const result = await directClient.sendMessage(p.input, p.model);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], details: { result } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `OpenAI server-side call failed: ${msg}` }], isError: true };
      }
    },
  });

  pi.on("session_shutdown", async () => {
    await store.save();
  });
}
