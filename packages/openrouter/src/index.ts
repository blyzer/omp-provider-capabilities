/**
 * OpenRouter provider extension for OMPv1.
 *
 * Maker surfaces (case-by-case):
 * - Batch API (upstream-dependent)
 * - Server tools: advisor, subagent, fusion, web_fetch, image_generation
 * - Optional server tools: shell, web_search (prefer OMPv1 bash / web_search)
 */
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
  webFetch?: boolean;
  imageGeneration?: boolean;
  fusion?: boolean;
  /** Model consulted for advice; enables the advisor tool. */
  advisorModel?: string;
  /** Worker model for delegated tasks; enables the subagent tool. */
  subagentModel?: string;
}

export const DEFAULT_OPENROUTER_CONFIG: OpenRouterServerToolConfig = {
  shell: false,
  webSearch: false,
};

/** Build OpenRouter server tool list (pure; unit-tested). */
export function buildOpenRouterServerTools(
  config: OpenRouterServerToolConfig,
): Array<Record<string, unknown>> {
  const tools: Array<Record<string, unknown>> = [];
  if (config.shell) {
    tools.push({ type: "openrouter:shell", parameters: { engine: "openrouter" } });
  }
  if (config.webSearch) tools.push({ type: "openrouter:web_search" });
  if (config.webFetch) tools.push({ type: "openrouter:web_fetch" });
  if (config.imageGeneration) tools.push({ type: "openrouter:image_generation" });
  if (config.fusion) tools.push({ type: "openrouter:fusion" });
  if (config.advisorModel) {
    tools.push({ type: "openrouter:advisor", parameters: { model: config.advisorModel } });
  }
  if (config.subagentModel) {
    tools.push({ type: "openrouter:subagent", parameters: { model: config.subagentModel } });
  }
  return tools;
}

/**
 * Convert chat messages to Responses API input items. Replayed assistant turns
 * need an id, a status and `output_text` parts; other roles use `input_text`.
 */
export function toResponsesInput(
  messages: Array<{ role: string; content: string }>,
): Array<Record<string, unknown>> {
  return messages.map((message, index) =>
    message.role === "assistant"
      ? {
          type: "message",
          role: "assistant",
          id: `msg_${index}`,
          status: "completed",
          content: [{ type: "output_text", text: message.content, annotations: [] }],
        }
      : {
          type: "message",
          role: message.role,
          content: [{ type: "input_text", text: message.content }],
        },
  );
}

export class OpenRouterDirectHttpClient {
  private apiKey: string;
  private config: OpenRouterServerToolConfig;

  constructor(apiKey: string, config: OpenRouterServerToolConfig) {
    this.apiKey = apiKey;
    this.config = config;
  }

  async sendMessage(
    messages: Array<{ role: string; content: string }>,
    model: string,
  ): Promise<unknown> {
    const body: Record<string, unknown> = { model, input: toResponsesInput(messages) };
    const tools = buildOpenRouterServerTools(this.config);
    if (tools.length > 0) body.tools = tools;

    // Responses API: the hosted shell is not available on Chat Completions.
    const response = await fetch("https://openrouter.ai/api/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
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
  let apiKey = "";
  void eligibility;
  void registry;

  pi.on("session_start", async (_event, ctx) => {
    pi.logger.debug("OpenRouter provider extension loaded");
    const creds = await credentialResolver.resolveForProvider("openrouter", ctx);
    if (creds && credentialResolver.isBatchEligible(creds)) {
      apiKey = process.env.OPENROUTER_API_KEY || "";
      if (apiKey) {
        batchClient = new OpenAICompatibleBatchClient(
          { baseUrl: "https://openrouter.ai/api", apiKey },
          store,
          "openrouter",
        );
      }
    }
    await store.restore();
  });

  pi.registerTool({
    name: "openrouter_batch_submit",
    label: "OpenRouter Batch Submit",
    description: "Submit a batch job to OpenRouter (async; upstream-dependent).",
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
    description:
      "Direct OpenRouter call with maker server tools (advisor, subagent, fusion, web_fetch, image_generation; optional shell, web_search). Prefer OMPv1 bash + web_search; these remain available as maker paths.",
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
      shell: pi.zod
        .boolean()
        .optional()
        .describe("Enable OpenRouter shell (default: false; prefer OMPv1 bash)"),
      webSearch: pi.zod
        .boolean()
        .optional()
        .describe("Enable OpenRouter web_search (default: false; prefer OMPv1 web_search)"),
      webFetch: pi.zod.boolean().optional().describe("Enable web_fetch (default: false)"),
      imageGeneration: pi.zod.boolean().optional().describe("Enable image_generation (default: false)"),
      fusion: pi.zod
        .boolean()
        .optional()
        .describe("Enable fusion: a panel of models plus an analyst (default: false; bills every panel model)"),
      advisorModel: pi.zod
        .string()
        .optional()
        .describe("Enable the advisor tool with this stronger model (e.g., ~anthropic/claude-opus-latest)"),
      subagentModel: pi.zod
        .string()
        .optional()
        .describe("Enable the subagent tool with this worker model (e.g., ~anthropic/claude-haiku-latest)"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      const p = params as {
        model: string;
        messages: Array<{ role: string; content: string }>;
        shell?: boolean;
        webSearch?: boolean;
        webFetch?: boolean;
        imageGeneration?: boolean;
        fusion?: boolean;
        advisorModel?: string;
        subagentModel?: string;
      };
      if (!apiKey) {
        return {
          content: [{ type: "text", text: "OpenRouter direct HTTP client not available." }],
          isError: true,
        };
      }
      try {
        const config: OpenRouterServerToolConfig = {
          shell: p.shell === true,
          webSearch: p.webSearch === true,
          webFetch: p.webFetch === true,
          imageGeneration: p.imageGeneration === true,
          fusion: p.fusion === true,
          advisorModel: p.advisorModel,
          subagentModel: p.subagentModel,
        };
        const client = new OpenRouterDirectHttpClient(apiKey, config);
        const result = await client.sendMessage(p.messages, p.model);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], details: { result } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text", text: `OpenRouter server-side call failed: ${msg}` }],
          isError: true,
        };
      }
    },
  });

  pi.on("session_shutdown", async () => {
    await store.save();
  });
}

export { OpenRouterAgentSDK } from "./agent-sdk";
