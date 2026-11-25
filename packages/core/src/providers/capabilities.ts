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
          compatibleModels: ["claude-sonnet-4-20250514", "claude-opus-4-20250514"],
          docsUrl: "https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/advisor-tool",
          notes:
            "Extension surface via anthropic_advisor_call (direct HTTP). OMP Watchdog Advisor is a separate native product.",
        },
        {
          name: "tool_search",
          status: FeatureStatus.BETA,
          description: "Anthropic Tool Search — server-side tool discovery",
          betaHeader: "anthropic-beta",
          compatibleModels: ["claude-sonnet-4-20250514"],
          docsUrl: "https://docs.anthropic.com/en/docs/agents-and-tools/tool-search",
          notes: "Requires native OMP change: server-side tool definitions in request body",
        },
        {
          name: "programmatic_tools",
          status: FeatureStatus.BETA,
          description: "Programmatic Tool Calling — provider-defined tool execution",
          betaHeader: "anthropic-beta",
          docsUrl: "https://docs.anthropic.com/en/docs/agents-and-tools/programmatic-tool-calling",
          notes: "Requires native OMP change: server-side tool support",
        },
        {
          name: "prompt_caching",
          status: FeatureStatus.STABLE,
          description: "Prompt caching via explicit cache control markers",
          compatibleModels: [
            "claude-sonnet-4-20250514",
            "claude-opus-4-20250514",
            "claude-haiku-3-5-20241022",
          ],
          docsUrl: "https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching",
          notes: "Supported via OMP PromptCacheCaps / ContextSpec",
        },
        {
          name: "structured_output",
          status: FeatureStatus.STABLE,
          description: "JSON schema-based structured outputs",
          compatibleModels: ["claude-sonnet-4-20250514", "claude-opus-4-20250514"],
          docsUrl: "https://docs.anthropic.com/en/docs/build-with-claude/structured-outputs",
          notes: "Supported via OMP ChatCaps.structured_output",
        },
      ],
      batch: {
        supported: true,
        endpointBase: "https://api.anthropic.com/v1/message_batches",
        maxRequestsPerBatch: 1000,
        expirationHours: 720, // 30 days
        resultDownloadTtlHours: 720,
        pricingDiscount: 0.5, // ~50% discount
        eligibleModels: [
          "claude-sonnet-4-20250514",
          "claude-opus-4-20250514",
          "claude-haiku-3-5-20241022",
        ],
        docsUrl: "https://docs.anthropic.com/en/docs/build-with-claude/batching",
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
          compatibleModels: ["gpt-4o", "gpt-4o-mini", "o1", "o3-mini"],
          docsUrl: "https://platform.openai.com/docs/guides/structured-outputs",
          notes: "OMPv1 ChatCaps — chat pipeline",
        },
        {
          name: "prompt_caching",
          status: FeatureStatus.BETA,
          description: "Prompt caching via suffix caching",
          compatibleModels: ["gpt-4o"],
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
      ],
      batch: {
        supported: true,
        endpointBase: "https://api.openai.com/v1/batches",
        maxRequestsPerBatch: 50000,
        maxRequestSizeBytes: 51200, // 50MB input file
        expirationHours: 720,
        resultDownloadTtlHours: 24,
        pricingDiscount: 0.5, // ~50% discount
        eligibleModels: ["gpt-4o", "gpt-4o-mini", "gpt-4o-2024-08-06"],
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
          compatibleModels: ["gemini-2.0-flash", "gemini-2.5-pro"],
          docsUrl: "https://ai.google.dev/gemini-api/docs/structured-output",
        },
      ],
      batch: {
        supported: false,
        endpointBase: "",
        docsUrl: "https://ai.google.dev/gemini-api/docs",
      },
      authModes: ["api_key", "oauth"],
      openaiCompatible: false,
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
          description: "xAI Responses built-in code_execution",
          docsUrl: "https://docs.x.ai/docs/guides/tools/code-execution",
          notes: "Extension via xai_agentic_call",
        },
        {
          name: "x_search",
          status: FeatureStatus.STABLE,
          description: "xAI X Search built-in tool",
          docsUrl: "https://docs.x.ai/docs/guides/tools/x-search",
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
          description: "xAI collections / document retrieval",
          notes: "Extension via xai_agentic_call",
        },
      ],
      batch: {
        supported: true,
        endpointBase: "https://api.x.ai/v1/batches",
        docsUrl: "https://docs.x.ai/docs/guides/batch-api",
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
      ],
      batch: {
        supported: true,
        endpointBase: "https://openrouter.ai/api/v1/batches",
        docsUrl: "https://openrouter.ai/docs",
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
          description: "Mistral Agents code_execution",
          notes: "Extension via mistral_agent_call",
        },
        {
          name: "image_gen",
          status: FeatureStatus.BETA,
          description: "Mistral image generation tool",
          notes: "Extension via mistral_agent_call",
        },
        {
          name: "web_search",
          status: FeatureStatus.STABLE,
          description: "Mistral hosted web_search",
          notes: "Optional extension path; prefer OMPv1 web_search for browse",
        },
      ],
      batch: {
        supported: true,
        endpointBase: "https://api.mistral.ai/v1/batch",
        docsUrl: "https://docs.mistral.ai/",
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
        endpointBase: "https://api.together.xyz/v1/batches",
        docsUrl: "https://docs.together.ai/",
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
