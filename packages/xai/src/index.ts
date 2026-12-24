/**
 * xAI provider extension for OMPv1.
 *
 * Maker surfaces (case-by-case):
 * - Batch API (async lifecycle)
 * - Responses built-in tools: code execution, x_search, collections search,
 *   image_generation, remote mcp, optional web_search (prefer OMPv1 browse)
 *
 * Chat catalog streaming stays OMPv1-native.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  BatchStore,
  CredentialResolver,
  CapabilityRegistry,
  BatchEligibility,
  OpenAICompatibleBatchClient,
} from "@omp-provider-capabilities/core";

/** Remote MCP server the maker connects to on its side. */
export interface RemoteMcpServer {
  serverLabel: string;
  serverUrl: string;
  allowedTools?: string[];
}

export interface xAIAgenticToolConfig {
  webSearch: boolean;
  xSearch: boolean;
  codeExecution: boolean;
  collectionsSearch: boolean;
  /** Collection ids; required by collections search. */
  collectionIds?: string[];
  imageGeneration?: boolean;
  mcpServers?: RemoteMcpServer[];
}

export const DEFAULT_XAI_CONFIG: xAIAgenticToolConfig = {
  webSearch: false,
  xSearch: false,
  codeExecution: false,
  collectionsSearch: false,
};

/**
 * Build xAI Responses API built-in tool list (pure; unit-tested).
 *
 * The Responses wire names differ from the feature names: code execution is
 * `code_interpreter` and collections search is `file_search`.
 */
export function buildXaiServerTools(
  config: xAIAgenticToolConfig,
): Array<Record<string, unknown>> {
  const tools: Array<Record<string, unknown>> = [];
  if (config.webSearch) tools.push({ type: "web_search" });
  if (config.xSearch) tools.push({ type: "x_search" });
  if (config.codeExecution) tools.push({ type: "code_interpreter" });
  if (config.collectionsSearch) {
    tools.push({ type: "file_search", vector_store_ids: config.collectionIds ?? [] });
  }
  if (config.imageGeneration) tools.push({ type: "image_generation" });
  for (const server of config.mcpServers ?? []) {
    // Only an omitted list means "all tools"; an empty one must not widen access.
    if (server.allowedTools?.length === 0) {
      throw new Error(
        `MCP server "${server.serverLabel}" has an empty allowedTools list. Omit allowedTools to allow every tool, or leave the server out.`,
      );
    }
    tools.push({
      type: "mcp",
      server_label: server.serverLabel,
      server_url: server.serverUrl,
      ...(server.allowedTools && { allowed_tools: server.allowedTools }),
    });
  }
  return tools;
}

export class xAIDirectHttpClient {
  private apiKey: string;
  private config: xAIAgenticToolConfig;

  constructor(apiKey: string, config: xAIAgenticToolConfig) {
    this.apiKey = apiKey;
    this.config = config;
  }

  async sendMessage(
    input: string | Array<{ role: string; content: string }>,
    model: string,
  ): Promise<unknown> {
    const body: Record<string, unknown> = { model, input };
    const tools = buildXaiServerTools(this.config);
    if (tools.length > 0) body.tools = tools;

    const response = await fetch("https://api.x.ai/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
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
  let apiKey = "";
  void eligibility;
  void registry;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("xAI provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("xai", ctx);
    if (creds && credentialResolver.isBatchEligible(creds)) {
      apiKey = process.env.XAI_API_KEY || "";
      if (apiKey) {
        batchClient = new OpenAICompatibleBatchClient(
          { baseUrl: "https://api.x.ai", apiKey },
          store,
          "xai",
        );
      }
    }
    await store.restore();
  });

  pi.registerTool({
    name: "xai_batch_submit",
    label: "xAI Batch Submit",
    description: "Submit a batch job to xAI Batch API (async discounted lifecycle).",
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
      "Direct xAI Responses call with maker built-in tools (code execution, x_search, collections search, image generation, remote MCP; optional web_search). Prefer OMPv1 web_search for browse.",
    parameters: pi.zod.object({
      model: pi.zod.string().describe("Model (e.g., grok-4.6, grok-4.7)"),
      input: pi.zod.string().optional().describe("Single input string (Responses API)"),
      messages: pi.zod
        .array(
          pi.zod.object({
            role: pi.zod.enum(["system", "user", "assistant"]).describe("Message role"),
            content: pi.zod.string().describe("Message content"),
          }),
        )
        .optional()
        .describe("Messages (used as Responses input when input omitted)"),
      codeExecution: pi.zod.boolean().optional().describe("Enable code execution (default: true)"),
      xSearch: pi.zod.boolean().optional().describe("Enable x_search (default: false)"),
      collectionsSearch: pi.zod
        .boolean()
        .optional()
        .describe("Enable collections search (default: false; needs collectionIds)"),
      collectionIds: pi.zod
        .array(pi.zod.string())
        .optional()
        .describe("Collection IDs, required when collectionsSearch is true"),
      imageGeneration: pi.zod.boolean().optional().describe("Enable image_generation (default: false)"),
      mcpServers: pi.zod
        .array(
          pi.zod.object({
            serverLabel: pi.zod.string().describe("Label used in tool-call names"),
            serverUrl: pi.zod.string().describe("Public URL of the MCP server"),
            allowedTools: pi.zod.array(pi.zod.string()).min(1).optional().describe("Limit to these tools (all tools when omitted)"),
          }),
        )
        .optional()
        .describe("Remote MCP servers xAI may call. Tools run WITHOUT approval: list only trusted servers"),
      webSearch: pi.zod
        .boolean()
        .optional()
        .describe("Enable xAI hosted web_search (default: false; prefer OMPv1 web_search)"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as {
        model: string;
        input?: string;
        messages?: Array<{ role: string; content: string }>;
        codeExecution?: boolean;
        xSearch?: boolean;
        collectionsSearch?: boolean;
        collectionIds?: string[];
        imageGeneration?: boolean;
        mcpServers?: RemoteMcpServer[];
        webSearch?: boolean;
      };
      if (!apiKey) {
        return { content: [{ type: "text", text: "xAI direct HTTP client not available." }], isError: true };
      }
      const input = p.input ?? p.messages;
      if (!input) {
        return {
          content: [{ type: "text", text: "Provide input or messages." }],
          isError: true,
        };
      }
      if (p.collectionsSearch && !p.collectionIds?.length) {
        return {
          content: [{ type: "text", text: "collectionsSearch needs at least one id in collectionIds." }],
          isError: true,
        };
      }
      try {
        const config: xAIAgenticToolConfig = {
          codeExecution: p.codeExecution !== false,
          xSearch: p.xSearch === true,
          collectionsSearch: p.collectionsSearch === true,
          collectionIds: p.collectionIds,
          imageGeneration: p.imageGeneration === true,
          mcpServers: p.mcpServers,
          webSearch: p.webSearch === true,
        };
        const client = new xAIDirectHttpClient(apiKey, config);
        const result = await client.sendMessage(input, p.model);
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
