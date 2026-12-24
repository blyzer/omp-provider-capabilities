/**
 * OpenAI provider extension for OMPv1.
 *
 * Maker surfaces (case-by-case — not Watchdog / catalog duplicates):
 * - Batch API (async lifecycle)
 * - Responses hosted tools: code_interpreter, file_search, image_generation,
 *   remote mcp, optional shell and web_search
 *
 * Chat prompt-cache markers stay OMPv1 (`PromptCacheCaps`). Prefer OMPv1
 * `web_search` for browse; OpenAI hosted web_search remains an opt-in maker path.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import {
  BatchStore,
  CredentialResolver,
  CapabilityRegistry,
  BatchEligibility,
} from "@omp-provider-capabilities/core";
import { OpenAIBatchClient } from "./batch-client.js";

/** Remote MCP server the maker connects to on its side. */
export interface RemoteMcpServer {
  serverLabel: string;
  serverUrl: string;
  allowedTools?: string[];
}

export interface OpenAIServerSideToolConfig {
  codeInterpreter: boolean;
  webSearch: boolean;
  fileSearch: boolean;
  fileSearchVectorStoreIds?: string[];
  imageGeneration?: boolean;
  shell?: boolean;
  mcpServers?: RemoteMcpServer[];
}

export const DEFAULT_OPENAI_CONFIG: OpenAIServerSideToolConfig = {
  codeInterpreter: false,
  webSearch: false,
  fileSearch: false,
};

/** Build Responses API tool list from config (pure; unit-tested). */
export function buildOpenAIServerTools(
  config: OpenAIServerSideToolConfig,
): Array<Record<string, unknown>> {
  const tools: Array<Record<string, unknown>> = [];
  if (config.codeInterpreter) {
    tools.push({ type: "code_interpreter", container: { type: "auto" } });
  }
  if (config.webSearch) tools.push({ type: "web_search" });
  if (config.fileSearch) {
    const fs: Record<string, unknown> = { type: "file_search" };
    if (config.fileSearchVectorStoreIds?.length) {
      fs.vector_store_ids = config.fileSearchVectorStoreIds;
    }
    tools.push(fs);
  }
  if (config.imageGeneration) tools.push({ type: "image_generation" });
  if (config.shell) tools.push({ type: "shell", environment: { type: "container_auto" } });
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
      // A single call cannot answer an approval request, so approvals are off.
      require_approval: "never",
      ...(server.allowedTools && { allowed_tools: server.allowedTools }),
    });
  }
  return tools;
}

export class OpenAIDirectHttpClient {
  private config: OpenAIServerSideToolConfig;
  private apiKey: string;

  constructor(apiKey: string, config: OpenAIServerSideToolConfig) {
    this.apiKey = apiKey;
    this.config = config;
  }

  async sendMessage(input: string, model: string, effort?: string): Promise<unknown> {
    const body: Record<string, unknown> = { model, input };
    const tools = buildOpenAIServerTools(this.config);
    if (tools.length > 0) body.tools = tools;
    if (effort) body.reasoning = { effort };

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
  let apiKey = "";
  void eligibility;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("OpenAI provider extension loaded");

    const creds = await credentialResolver.resolveForProvider("openai", ctx);
    if (creds && credentialResolver.isBatchEligible(creds)) {
      apiKey = process.env.OPENAI_API_KEY || "";
      if (apiKey) {
        batchClient = new OpenAIBatchClient(apiKey, store);
      }
    }

    await store.restore();
  });

  pi.registerTool({
    name: "openai_batch_submit",
    label: "OpenAI Batch Submit",
    description: "Submit a batch job to OpenAI Batch API (async discounted lifecycle).",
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
        return {
          content: [
            {
              type: "text",
              text: "OpenAI batch client not available. Ensure OPENAI_API_KEY is set.",
            },
          ],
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

  pi.registerTool({
    name: "openai_server_side_call",
    label: "OpenAI Server-Side Call",
    description:
      "Direct OpenAI Responses call with maker hosted tools. Enable code_interpreter / file_search / image_generation / remote MCP (and optional shell, web_search). Prefer OMPv1 bash and web_search.",
    parameters: pi.zod.object({
      model: pi.zod.string().describe("Model (e.g., gpt-6.1-sol, gpt-6.3-astra, gpt-6-luna)"),
      input: pi.zod.string().describe("Input message"),
      codeInterpreter: pi.zod.boolean().optional().describe("Enable code_interpreter (default: true)"),
      fileSearch: pi.zod.boolean().optional().describe("Enable file_search (default: false)"),
      webSearch: pi.zod
        .boolean()
        .optional()
        .describe("Enable OpenAI hosted web_search (default: false; prefer OMPv1 web_search)"),
      vectorStoreIds: pi.zod
        .array(pi.zod.string())
        .optional()
        .describe("Vector store IDs required when fileSearch is true"),
      imageGeneration: pi.zod.boolean().optional().describe("Enable image_generation (default: false)"),
      shell: pi.zod
        .boolean()
        .optional()
        .describe("Enable OpenAI hosted shell container (default: false; prefer OMPv1 bash)"),
      mcpServers: pi.zod
        .array(
          pi.zod.object({
            serverLabel: pi.zod.string().describe("Label used in tool-call names"),
            serverUrl: pi.zod.string().describe("Public URL of the MCP server"),
            allowedTools: pi.zod.array(pi.zod.string()).min(1).optional().describe("Limit to these tools (all tools when omitted)"),
          }),
        )
        .optional()
        .describe("Remote MCP servers OpenAI may call. Tools run WITHOUT approval: list only trusted servers"),
      effort: pi.zod
        .string()
        .optional()
        .describe("Reasoning effort, e.g. low, medium, high (supported levels depend on the model)"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as {
        model: string;
        input: string;
        codeInterpreter?: boolean;
        fileSearch?: boolean;
        webSearch?: boolean;
        vectorStoreIds?: string[];
        imageGeneration?: boolean;
        shell?: boolean;
        mcpServers?: RemoteMcpServer[];
        effort?: string;
      };
      if (!apiKey) {
        return {
          content: [{ type: "text", text: "OpenAI direct HTTP client not available." }],
          isError: true,
        };
      }
      try {
        const config: OpenAIServerSideToolConfig = {
          codeInterpreter: p.codeInterpreter !== false,
          fileSearch: p.fileSearch === true,
          webSearch: p.webSearch === true,
          fileSearchVectorStoreIds: p.vectorStoreIds,
          imageGeneration: p.imageGeneration === true,
          shell: p.shell === true,
          mcpServers: p.mcpServers,
        };
        const client = new OpenAIDirectHttpClient(apiKey, config);
        const result = await client.sendMessage(p.input, p.model, p.effort);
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
