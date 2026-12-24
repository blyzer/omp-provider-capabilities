/**
 * Mistral provider extension for OMPv1.
 *
 * Maker surfaces (case-by-case):
 * - Batch API
 * - Conversations API built-in tools: code interpreter, image generation,
 *   document library, connectors; optional web_search
 *
 * Prefer OMPv1 web_search for browse. Chat catalog stays native.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  BatchStore,
  CredentialResolver,
  CapabilityRegistry,
  BatchEligibility,
  OpenAICompatibleBatchClient,
} from "@omp-provider-capabilities/core";

export interface MistralAgentToolConfig {
  codeExecution: boolean;
  webSearch: boolean;
  imageGen: boolean;
  /** Document library ids to search. */
  libraryIds?: string[];
  /** Connector names or ids registered in Mistral Studio. */
  connectorIds?: string[];
}

export const DEFAULT_MISTRAL_CONFIG: MistralAgentToolConfig = {
  codeExecution: false,
  webSearch: false,
  imageGen: false,
};

/** Build Conversations API built-in tool list (pure; unit-tested). */
export function buildMistralServerTools(
  config: MistralAgentToolConfig,
): Array<Record<string, unknown>> {
  const tools: Array<Record<string, unknown>> = [];
  if (config.codeExecution) tools.push({ type: "code_interpreter" });
  if (config.webSearch) tools.push({ type: "web_search" });
  if (config.imageGen) tools.push({ type: "image_generation" });
  if (config.libraryIds?.length) {
    tools.push({ type: "document_library", library_ids: config.libraryIds });
  }
  for (const id of config.connectorIds ?? []) {
    tools.push({ type: "connector", connector_id: id });
  }
  return tools;
}

/**
 * Build a `/v1/conversations` request body (pure; unit-tested).
 *
 * Chat Completions rejects the code interpreter, so built-in tools go through
 * Conversations. System messages become `instructions`; nothing is stored.
 */
export function buildMistralConversation(
  messages: Array<{ role: string; content: string }>,
  model: string,
  config: MistralAgentToolConfig,
): Record<string, unknown> {
  const instructions = messages.filter((m) => m.role === "system").map((m) => m.content);
  const tools = buildMistralServerTools(config);
  return {
    model,
    inputs: messages.filter((m) => m.role !== "system"),
    store: false,
    ...(instructions.length > 0 && { instructions: instructions.join("\n\n") }),
    ...(tools.length > 0 && { tools }),
  };
}

export class MistralDirectHttpClient {
  private apiKey: string;
  private config: MistralAgentToolConfig;

  constructor(apiKey: string, config: MistralAgentToolConfig) {
    this.apiKey = apiKey;
    this.config = config;
  }

  async sendMessage(
    messages: Array<{ role: string; content: string }>,
    model: string,
  ): Promise<unknown> {
    const response = await fetch("https://api.mistral.ai/v1/conversations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(buildMistralConversation(messages, model, this.config)),
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Mistral direct HTTP failed: ${response.status} ${errorText}`);
    }
    return response.json();
  }
}

export default function mistralExtension(pi: ExtensionAPI) {
  const store = new BatchStore();
  const credentialResolver = new CredentialResolver();
  const registry = new CapabilityRegistry();
  const eligibility = new BatchEligibility(registry);

  let batchClient: OpenAICompatibleBatchClient | null = null;
  let apiKey = "";
  void eligibility;
  void registry;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("Mistral provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("mistral", ctx);
    if (creds && credentialResolver.isBatchEligible(creds)) {
      apiKey = process.env.MISTRAL_API_KEY || "";
      if (apiKey) {
        batchClient = new OpenAICompatibleBatchClient(
          { baseUrl: "https://api.mistral.ai", apiKey },
          store,
          "mistral",
        );
      }
    }
    await store.restore();
  });

  pi.registerTool({
    name: "mistral_batch_submit",
    label: "Mistral Batch Submit",
    description: "Submit a batch job to Mistral (async lifecycle).",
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
      const p = params as {
        requests: Array<{ id: string; model: string; messages: Array<{ role: string; content: string }> }>;
      };
      if (!batchClient) {
        return { content: [{ type: "text", text: "Mistral batch client not available." }], isError: true };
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
    name: "mistral_agent_call",
    label: "Mistral Agent Call",
    description:
      "Direct Mistral Conversations call with built-in tools (code interpreter, image generation, document libraries, connectors; optional web_search). Prefer OMPv1 web_search for browse.",
    parameters: pi.zod.object({
      model: pi.zod.string().describe("Model (e.g., mistral-large-latest, mistral-medium-latest)"),
      messages: pi.zod
        .array(
          pi.zod.object({
            role: pi.zod.enum(["system", "user", "assistant"]).describe("Message role"),
            content: pi.zod.string().describe("Message content"),
          }),
        )
        .describe("Messages"),
      codeExecution: pi.zod.boolean().optional().describe("Enable the code interpreter (default: true)"),
      imageGen: pi.zod.boolean().optional().describe("Enable image generation (default: false)"),
      libraryIds: pi.zod.array(pi.zod.string()).optional().describe("Document library IDs to search"),
      connectorIds: pi.zod
        .array(pi.zod.string())
        .optional()
        .describe("Mistral Studio connector names or IDs (hosted MCP servers)"),
      webSearch: pi.zod
        .boolean()
        .optional()
        .describe("Enable Mistral hosted web_search (default: false; prefer OMPv1 web_search)"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as {
        model: string;
        messages: Array<{ role: string; content: string }>;
        codeExecution?: boolean;
        imageGen?: boolean;
        libraryIds?: string[];
        connectorIds?: string[];
        webSearch?: boolean;
      };
      if (!apiKey) {
        return { content: [{ type: "text", text: "Mistral direct HTTP client not available." }], isError: true };
      }
      try {
        const config: MistralAgentToolConfig = {
          codeExecution: p.codeExecution !== false,
          imageGen: p.imageGen === true,
          libraryIds: p.libraryIds,
          connectorIds: p.connectorIds,
          webSearch: p.webSearch === true,
        };
        const client = new MistralDirectHttpClient(apiKey, config);
        const result = await client.sendMessage(p.messages, p.model);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], details: { result } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `Mistral agent call failed: ${msg}` }], isError: true };
      }
    },
  });

  pi.on("session_shutdown", async () => {
    await store.save();
  });
}
