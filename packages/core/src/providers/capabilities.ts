/**
 * Provider capability registry.
 *
 * Tracks provider-specific features, model compatibility, beta status, and
 * known incompatibilities without modifying OMP's native catalog.
 */

export enum FeatureStatus {
  STABLE = "stable",
  BETA = "beta",
  DEPRECATED = "deprecated",
  EXPERIMENTAL = "experimental",
}

export enum ProviderId {
  ANTHROPIC = "anthropic",
  OPENAI = "openai",
  GEMINI = "gemini",
  GROQ = "groq",
  XAI = "xai",
  OPENROUTER = "openrouter",
  MISTRAL = "mistral",
  TOGETHER = "together",
  QWEN = "qwen",
  CLOUDFLARE = "cloudflare",
  AZURE = "azure",
  BEDROCK = "bedrock",
  FIREWORKS = "fireworks",
  CEREBRAS = "cerebras",
  COHERE = "cohere",
  DEEPINFRA = "deepinfra",
}

export interface FeatureDef {
  name: string;
  status: FeatureStatus;
  description: string;
  betaHeader?: string;
  requiredTools?: string[];
  requiredResponseBlocks?: string[];
  compatibleModels?: string[];
  incompatibleModels?: string[];
  docsUrl?: string;
  notes?: string;
}

export interface BatchCapability {
  supported: boolean;
  endpointBase: string;
  maxRequestsPerBatch?: number;
  maxRequestSizeBytes?: number;
  expirationHours?: number;
  resultDownloadTtlHours?: number;
  pricingDiscount?: number; // e.g., 0.5 = 50% discount
  eligibleModels?: string[];
  docsUrl?: string;
}

export interface ProviderCapability {
  provider: ProviderId;
  name: string;
  features: FeatureDef[];
  batch: BatchCapability;
  authModes: string[];
  openaiCompatible: boolean;
  notes?: string;
}

/**
 * Current Claude models on the Anthropic API (OMPv1 catalog, 2026-12-24).
 * Dated Claude 4.0 / 3.5 ids are retired upstream and must not be used as defaults.
 */
const CLAUDE_MODELS = [
  "claude-fable-5-2",
  "claude-fable-5-1",
  "claude-fable-5",
  "claude-opus-5-6",
  "claude-opus-5-5",
  "claude-opus-5",
  "claude-opus-4-8",
  "claude-opus-4-7",
  "claude-opus-4-6",
  "claude-sonnet-5-6",
  "claude-sonnet-5-5",
  "claude-sonnet-5",
  "claude-sonnet-4-6",
  "claude-haiku-5-5",
  "claude-haiku-4-5",
];

/** Current OpenAI text models (OMPv1 catalog, 2026-12-24). */
const OPENAI_MODELS = [
  "gpt-6.3-astra",
  "gpt-6.2-astra",
  "gpt-6.2-sol",
  "gpt-6.1-sol",
  "gpt-6.1-terra",
  "gpt-6-astra",
  "gpt-6-sol",
  "gpt-6-luna",
  "gpt-5.6-sol",
  "gpt-5.6-terra",
  "gpt-5.6-luna",
  "gpt-5.5",
  "gpt-5.4",
  "gpt-5.4-mini",
];

/**
 * @deprecated Nothing in these packages uses it, and it will be removed in a later release. Each provider's batch client
 * holds the limits it enforces, and OMP's own catalog lists the models.
 */
export class CapabilityRegistry {
  private providers: Map<ProviderId, ProviderCapability> = new Map();
  private features: Map<string, FeatureDef> = new Map();

  constructor() {
    this.registerDefaults();
  }

  /** Register known provider capabilities from research. */
  private registerDefaults(): void {
    // --- Anthropic ---
    this.registerProvider({
      provider: ProviderId.ANTHROPIC,
      name: "Anthropic",
      features: [
        {
          name: "advisor",
          status: FeatureStatus.BETA,
          description:
            "Anthropic Advisor Tool (advisor_20260301) — maker server tool; not OMPv1 Watchdog Advisor",
          betaHeader: "anthropic-beta",
          requiredTools: ["advisor"],
          compatibleModels: CLAUDE_MODELS,
          docsUrl: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/advisor-tool",
          notes:
            "Extension surface via anthropic_advisor_call (direct HTTP). OMP Watchdog Advisor is a separate native product.",
        },
        {
          name: "tool_search",
          status: FeatureStatus.STABLE,
          description: "Anthropic Tool Search — server-side discovery of deferred tools",
          compatibleModels: CLAUDE_MODELS,
          docsUrl: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool",
          notes: "Extension via anthropic_tool_search_call; no beta header",
        },
        {
          name: "programmatic_tools",
          status: FeatureStatus.STABLE,
          description: "Programmatic Tool Calling — Claude calls your tools from code execution",
          requiredTools: ["code_execution"],
          compatibleModels: CLAUDE_MODELS.filter((m) => m !== "claude-haiku-4-5"),
          incompatibleModels: ["claude-haiku-4-5"],
          docsUrl:
            "https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling",
          notes: "Extension via anthropic_programmatic_call; no beta header",
        },
        {
          name: "prompt_caching",
          status: FeatureStatus.STABLE,
          description: "Prompt caching via explicit cache control markers",
          compatibleModels: CLAUDE_MODELS,
          docsUrl: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching",
          notes: "Supported via OMP PromptCacheCaps / ContextSpec",
        },
        {
          name: "structured_output",
          status: FeatureStatus.STABLE,
          description: "JSON schema-based structured outputs",
          compatibleModels: CLAUDE_MODELS,
          docsUrl: "https://platform.claude.com/docs/en/build-with-claude/structured-outputs",
          notes: "Supported via OMP ChatCaps.structured_output",
        },
      ],
      batch: {
        supported: true,
        endpointBase: "https://api.anthropic.com/v1/messages/batches",
        maxRequestsPerBatch: 100000,
        maxRequestSizeBytes: 256 * 1024 * 1024, // whole batch
        expirationHours: 24,
        resultDownloadTtlHours: 29 * 24,
        pricingDiscount: 0.5, // ~50% discount
        eligibleModels: CLAUDE_MODELS,
        docsUrl: "https://platform.claude.com/docs/en/build-with-claude/batch-processing",
      },
      authModes: ["api_key"],
      openaiCompatible: false,
    });

    // --- OpenAI ---
    this.registerProvider({
      provider: ProviderId.OPENAI,
      name: "OpenAI",
      features: [
        {
          name: "structured_output",
          status: FeatureStatus.STABLE,
          description: "JSON schema-based structured outputs",
          compatibleModels: OPENAI_MODELS,
          docsUrl: "https://platform.openai.com/docs/guides/structured-outputs",
          notes: "OMPv1 ChatCaps — chat pipeline",
        },
        {
          name: "prompt_caching",
          status: FeatureStatus.BETA,
          description: "Prompt caching via suffix caching",
          compatibleModels: OPENAI_MODELS,
          docsUrl: "https://platform.openai.com/docs/guides/prompt-caching",
          notes: "Chat-pipeline feature — OMPv1 PromptCacheCaps; not an extension tool",
        },
        {
          name: "code_interpreter",
          status: FeatureStatus.STABLE,
          description: "Responses hosted code_interpreter",
          docsUrl: "https://platform.openai.com/docs/guides/tools-code-interpreter",
          notes: "Extension via openai_server_side_call",
        },
        {
          name: "file_search",
          status: FeatureStatus.STABLE,
          description: "Responses hosted file_search",
          docsUrl: "https://platform.openai.com/docs/guides/tools-file-search",
          notes: "Extension via openai_server_side_call",
        },
        {
          name: "web_search",
          status: FeatureStatus.STABLE,
          description: "Responses hosted web_search",
          docsUrl: "https://platform.openai.com/docs/guides/tools-web-search",
          notes: "Optional extension path; prefer OMPv1 web_search for browse",
        },
        {
          name: "shell",
          status: FeatureStatus.STABLE,
          description: "Responses hosted shell (OpenAI-managed container)",
          docsUrl: "https://developers.openai.com/api/docs/guides/tools-shell",
          notes: "Optional extension path; prefer OMPv1 bash + approvals",
        },
        {
          name: "image_generation",
          status: FeatureStatus.STABLE,
          description: "Responses hosted image_generation",
          docsUrl: "https://developers.openai.com/api/docs/guides/tools-image-generation",
          notes: "Extension via openai_server_side_call; OMPv1 generate_image is native",
        },
        {
          name: "mcp",
          status: FeatureStatus.STABLE,
          description: "Responses hosted remote MCP client",
          docsUrl: "https://developers.openai.com/api/docs/guides/tools-connectors-mcp",
          notes: "Extension via openai_server_side_call; local MCP servers stay OMPv1-native",
        },
      ],
      batch: {
        supported: true,
        endpointBase: "https://api.openai.com/v1/batches",
        maxRequestsPerBatch: 50000,
        maxRequestSizeBytes: 200 * 1024 * 1024, // whole input file
        expirationHours: 24,
        resultDownloadTtlHours: 720,
        pricingDiscount: 0.5, // ~50% discount
        eligibleModels: OPENAI_MODELS,
        docsUrl: "https://platform.openai.com/docs/guides/batch",
      },
      authModes: ["api_key"],
      openaiCompatible: true,
    });

    // --- Google Gemini ---
    this.registerProvider({
      provider: ProviderId.GEMINI,
      name: "Google Gemini",
      features: [
        {
          name: "structured_output",
          status: FeatureStatus.STABLE,
          description: "JSON schema-based structured outputs",
          compatibleModels: ["gemini-4-argon", "gemini-4-carbon", "gemini-4-neon", "gemini-4-hydrogen", "gemini-helium", "gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-2.5-pro"],
          docsUrl: "https://ai.google.dev/gemini-api/docs/structured-output",
        },
      ],
      batch: {
        supported: false,
        endpointBase: "",
        docsUrl: "https://ai.google.dev/gemini-api/docs/batch-api",
      },
      authModes: ["api_key", "oauth"],
      openaiCompatible: false,
      notes: "Google offers a Batch API (batchGenerateContent); no client in this repo yet",
    });

    // --- Groq ---
    this.registerProvider({
      provider: ProviderId.GROQ,
      name: "Groq",
      features: [],
      batch: {
        supported: false,
        endpointBase: "",
      },
      authModes: ["api_key"],
      openaiCompatible: true,
    });

    // --- xAI ---
    this.registerProvider({
      provider: ProviderId.XAI,
      name: "xAI (Grok)",
      features: [
        {
          name: "code_execution",
          status: FeatureStatus.STABLE,
          description: "xAI code execution (Responses wire type: code_interpreter)",
          docsUrl: "https://docs.grok.com/developers/tools/code-execution",
          notes: "Extension via xai_agentic_call",
        },
        {
          name: "x_search",
          status: FeatureStatus.STABLE,
          description: "xAI X Search built-in tool",
          docsUrl: "https://docs.grok.com/developers/tools/x-search",
          notes: "Extension via xai_agentic_call — not OMPv1 browse",
        },
        {
          name: "web_search",
          status: FeatureStatus.STABLE,
          description: "xAI hosted web_search",
          notes: "Optional extension path; prefer OMPv1 web_search for browse",
        },
        {
          name: "collections_search",
          status: FeatureStatus.STABLE,
          description: "xAI collections search (Responses wire type: file_search)",
          docsUrl: "https://docs.grok.com/developers/tools/collections-search",
          notes: "Extension via xai_agentic_call; needs collection ids",
        },
        {
          name: "image_generation",
          status: FeatureStatus.STABLE,
          description: "xAI hosted image generation and editing",
          docsUrl: "https://docs.grok.com/developers/tools/image-generation",
          notes: "Extension via xai_agentic_call",
        },
        {
          name: "mcp",
          status: FeatureStatus.STABLE,
          description: "xAI hosted remote MCP client",
          docsUrl: "https://docs.grok.com/developers/tools/remote-mcp",
          notes: "Extension via xai_agentic_call; local MCP servers stay OMPv1-native",
        },
      ],
      batch: {
        supported: true,
        endpointBase: "https://api.grok.com/v1/batches",
        pricingDiscount: 0.2,
        docsUrl: "https://docs.grok.com/developers/advanced-api-usage/batch-api",
      },
      authModes: ["api_key"],
      openaiCompatible: true,
      notes: "Batch + Responses built-in tools via extension; catalog streaming OMPv1-native",
    });

    // --- OpenRouter ---
    this.registerProvider({
      provider: ProviderId.OPENROUTER,
      name: "OpenRouter",
      features: [
        {
          name: "shell",
          status: FeatureStatus.BETA,
          description: "OpenRouter hosted shell tool",
          notes: "Optional extension path; prefer OMPv1 bash + approvals",
        },
        {
          name: "web_search",
          status: FeatureStatus.BETA,
          description: "OpenRouter hosted web_search",
          notes: "Optional extension path; prefer OMPv1 web_search for browse",
        },
        {
          name: "web_fetch",
          status: FeatureStatus.BETA,
          description: "OpenRouter hosted URL fetch",
          notes: "Extension via openrouter_server_side_call",
        },
        {
          name: "image_generation",
          status: FeatureStatus.BETA,
          description: "OpenRouter hosted image generation",
          notes: "Extension via openrouter_server_side_call",
        },
        {
          name: "advisor",
          status: FeatureStatus.BETA,
          description: "OpenRouter advisor: consult a stronger model mid-generation",
          docsUrl: "https://openrouter.ai/docs/guides/features/server-tools/advisor",
          notes: "Extension via openrouter_server_side_call — not OMPv1 Watchdog Advisor",
        },
        {
          name: "subagent",
          status: FeatureStatus.BETA,
          description: "OpenRouter subagent: delegate tasks to a cheaper worker model",
          docsUrl: "https://openrouter.ai/docs/guides/features/server-tools/subagent",
          notes: "Extension via openrouter_server_side_call",
        },
        {
          name: "fusion",
          status: FeatureStatus.BETA,
          description: "OpenRouter fusion: panel of models plus an analyst",
          docsUrl: "https://openrouter.ai/docs/guides/features/server-tools/fusion",
          notes: "Extension via openrouter_server_side_call",
        },
      ],
      batch: {
        supported: true,
        endpointBase: "https://openrouter.ai/api/v1/batches",
        docsUrl: "https://openrouter.ai/docs/guides/features/batch-api",
      },
      authModes: ["api_key"],
      openaiCompatible: true,
      notes: "Aggregator API — batch/tools depend on upstream route",
    });

    // --- Mistral ---
    this.registerProvider({
      provider: ProviderId.MISTRAL,
      name: "Mistral",
      features: [
        {
          name: "code_execution",
          status: FeatureStatus.STABLE,
          description: "Mistral code execution (Conversations wire type: code_interpreter)",
          notes: "Extension via mistral_agent_call",
        },
        {
          name: "image_gen",
          status: FeatureStatus.BETA,
          description: "Mistral image generation (wire type: image_generation)",
          notes: "Extension via mistral_agent_call",
        },
        {
          name: "web_search",
          status: FeatureStatus.STABLE,
          description: "Mistral hosted web_search",
          notes: "Optional extension path; prefer OMPv1 web_search for browse",
        },
        {
          name: "document_library",
          status: FeatureStatus.BETA,
          description: "Mistral document library retrieval",
          notes: "Extension via mistral_agent_call; needs library ids",
        },
        {
          name: "connector",
          status: FeatureStatus.BETA,
          description: "Mistral connectors (hosted MCP servers registered in Studio)",
          docsUrl: "https://docs.mistral.ai/studio/connectors/conversations",
          notes: "Extension via mistral_agent_call; replaces the undocumented mcp type",
        },
      ],
      batch: {
        supported: true,
        endpointBase: "https://api.mistral.ai/v1/batch/jobs",
        pricingDiscount: 0.5,
        docsUrl: "https://docs.mistral.ai/inference/batch-processing",
      },
      authModes: ["api_key"],
      openaiCompatible: true,
    });

    // --- Together AI ---
    this.registerProvider({
      provider: ProviderId.TOGETHER,
      name: "Together AI",
      features: [],
      batch: {
        supported: true,
        endpointBase: "https://api.together.ai/v1/batches",
        maxRequestsPerBatch: 50000,
        docsUrl: "https://docs.together.ai/docs/inference/batch/overview",
      },
      authModes: ["api_key"],
      openaiCompatible: true,
      notes: "Batch only in this extension — no unique maker server tools surfaced",
    });

    // --- Qwen / Dashscope ---
    this.registerProvider({
      provider: ProviderId.QWEN,
      name: "Qwen (Dashscope)",
      features: [],
      batch: {
        supported: true,
        endpointBase: "https://dashscope.aliyuncs.com/compatible-mode/v1/batches",
        maxRequestsPerBatch: 50000,
        pricingDiscount: 0.5,
      },
      authModes: ["api_key"],
      openaiCompatible: true,
      notes: "Batch via Dashscope OpenAI-compatible API; catalog streaming is OMPv1-native",
    });

    // --- Cloudflare Workers AI ---
    this.registerProvider({
      provider: ProviderId.CLOUDFLARE,
      name: "Cloudflare Workers AI",
      features: [],
      batch: {
        supported: true,
        endpointBase: "https://api.cloudflare.com/client/v4/accounts",
      },
      authModes: ["api_key"],
      openaiCompatible: false,
      notes:
        "Queue-based async (queueRequest) — not OpenAI Batches shape; no maker advisor-style server tool in this package",
    });

    // --- Azure OpenAI ---
    this.registerProvider({
      provider: ProviderId.AZURE,
      name: "Azure OpenAI",
      features: [],
      batch: {
        supported: false,
        endpointBase: "",
      },
      authModes: ["api_key", "oauth"],
      openaiCompatible: true,
      notes: "Cloud-hosted deployment — batch support depends on Azure configuration",
    });

    // --- Amazon Bedrock ---
    this.registerProvider({
      provider: ProviderId.BEDROCK,
      name: "Amazon Bedrock",
      features: [],
      batch: {
        supported: false,
        endpointBase: "",
      },
      authModes: ["aws_credentials"],
      openaiCompatible: false,
      notes: "Cloud-hosted — uses AWS SigV4 authentication",
    });

    // --- Fireworks AI ---
    this.registerProvider({
      provider: ProviderId.FIREWORKS,
      name: "Fireworks AI",
      features: [],
      batch: {
        supported: false,
        endpointBase: "",
      },
      authModes: ["api_key"],
      openaiCompatible: true,
    });

    // --- Cerebras ---
    this.registerProvider({
      provider: ProviderId.CEREBRAS,
      name: "Cerebras",
      features: [],
      batch: {
        supported: false,
        endpointBase: "",
      },
      authModes: ["api_key"],
      openaiCompatible: true,
    });

    // --- Cohere ---
    this.registerProvider({
      provider: ProviderId.COHERE,
      name: "Cohere",
      features: [],
      batch: {
        supported: false,
        endpointBase: "",
      },
      authModes: ["api_key"],
      openaiCompatible: false,
    });

    // --- DeepInfra ---
    this.registerProvider({
      provider: ProviderId.DEEPINFRA,
      name: "DeepInfra",
      features: [],
      batch: {
        supported: false,
        endpointBase: "",
      },
      authModes: ["api_key"],
      openaiCompatible: true,
    });
  }

  /** Register a provider capability profile. */
  registerProvider(capability: ProviderCapability): void {
    this.providers.set(capability.provider, capability);
    for (const feature of capability.features) {
      this.features.set(`${capability.provider}:${feature.name}`, feature);
    }
  }

  /** Get capability profile for a provider. */
  getProvider(provider: ProviderId): ProviderCapability | undefined {
    return this.providers.get(provider);
  }

  /** Get all registered providers. */
  getAllProviders(): ProviderCapability[] {
    return Array.from(this.providers.values());
  }

  /** Get a specific feature definition. */
  getFeature(provider: ProviderId, featureName: string): FeatureDef | undefined {
    return this.features.get(`${provider}:${featureName}`);
  }

  /** Check if a provider supports batch API. */
  supportsBatch(provider: ProviderId): boolean {
    return this.providers.get(provider)?.batch.supported ?? false;
  }

  /** Get batch capability for a provider. */
  getBatchCapability(provider: ProviderId): BatchCapability | undefined {
    return this.providers.get(provider)?.batch;
  }

  /** Check if a model is eligible for batching on a provider. */
  isModelEligibleForBatch(provider: ProviderId, model: string): boolean {
    const batch = this.getBatchCapability(provider);
    if (!batch || !batch.supported) return false;
    if (!batch.eligibleModels || batch.eligibleModels.length === 0) return true;
    return batch.eligibleModels.some((m) => model.includes(m.split("-")[0]));
  }

  /** Get all providers that support batch API. */
  getBatchProviders(): ProviderCapability[] {
    return this.getAllProviders().filter((p) => p.batch.supported);
  }
}
