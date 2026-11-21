/**
 * Multi-provider direct HTTP clients for server-side tool features.
 *
 * Each provider has unique server-side tool capabilities that can be accessed
 * via direct HTTP calls outside OMP's request pipeline. This module provides
 * clients for:
 *
 * - OpenAI: Server-side tools (Code Interpreter, Web Search, File Search)
 * - Gemini: Server-side Google Search, Map, and context circulation
 * - Groq: Built-in tools (web search, code execution, Wolfram) + Compound agent
 * - xAI: Agentic server-side tool calling (web browse, X search, code execution)
 *
 * Credentials are resolved through environment variables or Keychain,
 * never stored in extension settings.
 */

// ============================================================================
// OpenAI — Server-Side Tools (Responses API)
// ============================================================================

export interface OpenAIServerSideToolConfig {
  /** Enable Code Interpreter (server-side code execution) */
  codeInterpreter: boolean;
  /** Enable Web Search (server-side web search) */
  webSearch: boolean;
  /** Enable File Search (server-side document retrieval) */
  fileSearch: boolean;
  /** Vector store IDs for file search */
  fileSearchVectorStoreIds?: string[];
}

export interface OpenAIDirectHttpConfig {
  baseUrl: string;
  apiKeySource: "environment" | "omp";
  envVar?: string;
  serverSideTools: OpenAIServerSideToolConfig;
}

/**
 * Direct HTTP client for OpenAI's Responses API with server-side tools.
 * Supports: Code Interpreter, Web Search, File Search.
 */
export class OpenAIDirectHttpClient {
  private config: OpenAIDirectHttpConfig;

  constructor(config: OpenAIDirectHttpConfig) {
    this.config = config;
  }

  /**
   * Make a direct request to OpenAI's Responses API with server-side tools.
   */
  async sendMessage(
    input: string | Array<{ role: string; content: string }>,
    model: string,
  ): Promise<unknown> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error(
        "No API key available for OpenAI direct HTTP call. Set OPENAI_API_KEY or configure OMP credentials.",
      );
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    };

    const body: Record<string, unknown> = {
      model,
      input: typeof input === "string" ? input : input,
    };

    // Add server-side tools if enabled
    const tools: Array<Record<string, unknown>> = [];

    if (this.config.serverSideTools.codeInterpreter) {
      tools.push({ type: "code_interpreter" });
    }

    if (this.config.serverSideTools.webSearch) {
      tools.push({ type: "web_search" });
    }

    if (this.config.serverSideTools.fileSearch) {
      const fileSearchTool: Record<string, unknown> = { type: "file_search" };
      if (this.config.serverSideTools.fileSearchVectorStoreIds?.length) {
        fileSearchTool.vector_store_ids = this.config.serverSideTools.fileSearchVectorStoreIds;
      }
      tools.push(fileSearchTool);
    }

    if (tools.length > 0) {
      body.tools = tools;
    }

    const response = await fetch(`${this.config.baseUrl}/v1/responses`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI direct HTTP failed: ${response.status} ${errorText}`);
    }

    return response.json();
  }

  private getApiKey(): string | null {
    if (this.config.apiKeySource === "environment" && this.config.envVar) {
      return process.env[this.config.envVar] || null;
    }
    return process.env.OPENAI_API_KEY || null;
  }
}

// ============================================================================
// Gemini — Server-Side Google Search & Context Circulation
// ============================================================================

export interface GeminiServerSideToolConfig {
  /** Enable server-side Google Search */
  googleSearch: boolean;
  /** Enable server-side Google Map */
  googleMap: boolean;
  /** Enable context circulation (combine built-in + custom tools) */
  contextCirculation: boolean;
  /** Include server-side tool invocations in response */
  includeServerSideToolInvocations: boolean;
}

export interface GeminiDirectHttpConfig {
  baseUrl: string;
  apiKeySource: "environment" | "omp";
  envVar?: string;
  serverSideTools: GeminiServerSideToolConfig;
}

/**
 * Direct HTTP client for Gemini's server-side tools.
 */
export class GeminiDirectHttpClient {
  private config: GeminiDirectHttpConfig;

  constructor(config: GeminiDirectHttpConfig) {
    this.config = config;
  }

  /**
   * Make a direct request to Gemini with server-side tools enabled.
   */
  async sendMessage(
    contents: Array<{ role: string; parts: Array<{ text: string }> }>,
    model: string,
  ): Promise<unknown> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error(
        "No API key available for Gemini direct HTTP call. Set GOOGLE_API_KEY or configure OMP credentials.",
      );
    }

    const body: Record<string, unknown> = {
      contents,
      model,
    };

    // Build server-side tools array
    const tools: Array<Record<string, unknown>> = [];

    if (this.config.serverSideTools.googleSearch) {
      tools.push({
        function_declarations: [],
        google_search: {},
      });
    }

    if (this.config.serverSideTools.googleMap) {
      tools.push({
        function_declarations: [],
        google_maps: {},
      });
    }

    if (tools.length > 0) {
      body.tools = tools;
    }

    // Enable context circulation for Gemini 3+ models
    if (this.config.serverSideTools.contextCirculation) {
      body.include_server_side_tool_invocations =
        this.config.serverSideTools.includeServerSideToolInvocations;
    }

    const response = await fetch(
      `${this.config.baseUrl}/v1beta/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini direct HTTP failed: ${response.status} ${errorText}`);
    }

    return response.json();
  }

  private getApiKey(): string | null {
    if (this.config.apiKeySource === "environment" && this.config.envVar) {
      return process.env[this.config.envVar] || null;
    }
    return process.env.GOOGLE_API_KEY || null;
  }
}

// ============================================================================
// Groq — Built-in Tools & Compound Agent
// ============================================================================

export interface GroqBuiltInToolConfig {
  /** Enable web search (Tavily) */
  webSearch: boolean;
  /** Enable browser search (Exa) */
  browserSearch: boolean;
  /** Enable Python code execution (E2B) */
  codeExecution: boolean;
  /** Enable Wolfram Alpha (requires enterprise key) */
  wolframAlpha: boolean;
}

export interface GroqCompoundConfig {
  /** Enable Compound agentic system */
  enabled: boolean;
  /** Use Compound Mini (1 tool call) instead of full Compound (up to 10) */
  useMini: boolean;
}

export interface GroqDirectHttpConfig {
  baseUrl: string;
  apiKeySource: "environment" | "omp";
  envVar?: string;
  builtInTools: GroqBuiltInToolConfig;
  compound: GroqCompoundConfig;
}

/**
 * Direct HTTP client for Groq's built-in server-side tools and Compound agent.
 */
export class GroqDirectHttpClient {
  private config: GroqDirectHttpConfig;

  constructor(config: GroqDirectHttpConfig) {
    this.config = config;
  }

  /**
   * Make a direct request to Groq with built-in server-side tools.
   */
  async sendMessage(
    messages: Array<{ role: string; content: string }>,
    model: string,
  ): Promise<unknown> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error(
        "No API key available for Groq direct HTTP call. Set GROQ_API_KEY or configure OMP credentials.",
      );
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    };

    const body: Record<string, unknown> = {
      model,
      messages,
    };

    // Add built-in server-side tools
    const tools: Array<Record<string, unknown>> = [];

    if (this.config.builtInTools.webSearch) {
      tools.push({ type: "function", function: { name: "web_search" } });
    }
    if (this.config.builtInTools.browserSearch) {
      tools.push({ type: "function", function: { name: "browser_search" } });
    }
    if (this.config.builtInTools.codeExecution) {
      tools.push({ type: "function", function: { name: "code_interpreter" } });
    }
    if (this.config.builtInTools.wolframAlpha) {
      tools.push({ type: "function", function: { name: "wolfram_alpha" } });
    }

    if (tools.length > 0) {
      body.tools = tools;
    }

    // Use Compound model if enabled
    let targetModel = model;
    if (this.config.compound.enabled) {
      targetModel = this.config.compound.useMini ? "compound-mini" : "compound";
    }

    body.model = targetModel;

    const response = await fetch(`${this.config.baseUrl}/openai/v1/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Groq direct HTTP failed: ${response.status} ${errorText}`);
    }

    return response.json();
  }

  private getApiKey(): string | null {
    if (this.config.apiKeySource === "environment" && this.config.envVar) {
      return process.env[this.config.envVar] || null;
    }
    return process.env.GROQ_API_KEY || null;
  }
}

// ============================================================================
// xAI — Agentic Server-Side Tool Calling
// ============================================================================

export interface xAIAgenticToolConfig {
  /** Enable web browsing */
  webBrowse: boolean;
  /** Enable X (Twitter) search */
  xSearch: boolean;
  /** Enable code execution */
  codeExecution: boolean;
  /** Enable document retrieval */
  documentRetrieval: boolean;
}

export interface xAIDirectHttpConfig {
  baseUrl: string;
  apiKeySource: "environment" | "omp";
  envVar?: string;
  agenticTools: xAIAgenticToolConfig;
}

/**
 * Direct HTTP client for xAI's agentic server-side tool calling.
 */
export class xAIDirectHttpClient {
  private config: xAIDirectHttpConfig;

  constructor(config: xAIDirectHttpConfig) {
    this.config = config;
  }

  /**
   * Make a direct request to xAI with agentic server-side tools.
   */
  async sendMessage(
    messages: Array<{ role: string; content: string }>,
    model: string,
  ): Promise<unknown> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error(
        "No API key available for xAI direct HTTP call. Set XAI_API_KEY or configure OMP credentials.",
      );
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    };

    const body: Record<string, unknown> = {
      model,
      messages,
    };

    // Add agentic server-side tools
    const tools: Array<Record<string, unknown>> = [];

    if (this.config.agenticTools.webBrowse) {
      tools.push({ type: "function", function: { name: "web_browse" } });
    }
    if (this.config.agenticTools.xSearch) {
      tools.push({ type: "function", function: { name: "x_search" } });
    }
    if (this.config.agenticTools.codeExecution) {
      tools.push({ type: "function", function: { name: "code_execution" } });
    }
    if (this.config.agenticTools.documentRetrieval) {
      tools.push({ type: "function", function: { name: "document_retrieval" } });
    }

    if (tools.length > 0) {
      body.tools = tools;
    }

    const response = await fetch(`${this.config.baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`xAI direct HTTP failed: ${response.status} ${errorText}`);
    }

    return response.json();
  }

  private getApiKey(): string | null {
    if (this.config.apiKeySource === "environment" && this.config.envVar) {
      return process.env[this.config.envVar] || null;
    }
    return process.env.XAI_API_KEY || null;
  }
}

// ============================================================================
// Default Configurations
// ============================================================================

export const DEFAULT_OPENAI_DIRECT_HTTP_CONFIG: OpenAIDirectHttpConfig = {
  baseUrl: "https://api.openai.com",
  apiKeySource: "environment",
  envVar: "OPENAI_API_KEY",
  serverSideTools: {
    codeInterpreter: false,
    webSearch: false,
    fileSearch: false,
  },
};

export const DEFAULT_GEMINI_DIRECT_HTTP_CONFIG: GeminiDirectHttpConfig = {
  baseUrl: "https://generativelanguage.googleapis.com",
  apiKeySource: "environment",
  envVar: "GOOGLE_API_KEY",
  serverSideTools: {
    googleSearch: false,
    googleMap: false,
    contextCirculation: false,
    includeServerSideToolInvocations: true,
  },
};

export const DEFAULT_GROQ_DIRECT_HTTP_CONFIG: GroqDirectHttpConfig = {
  baseUrl: "https://api.groq.com",
  apiKeySource: "environment",
  envVar: "GROQ_API_KEY",
  builtInTools: {
    webSearch: false,
    browserSearch: false,
    codeExecution: false,
    wolframAlpha: false,
  },
  compound: {
    enabled: false,
    useMini: false,
  },
};

export const DEFAULT_XAI_DIRECT_HTTP_CONFIG: xAIDirectHttpConfig = {
  baseUrl: "https://api.x.ai",
  apiKeySource: "environment",
  envVar: "XAI_API_KEY",
  agenticTools: {
    webBrowse: false,
    xSearch: false,
    codeExecution: false,
    documentRetrieval: false,
  },
};

// ============================================================================
// Provider Server-Side Feature Registry
// ============================================================================

export interface ProviderServerSideFeature {
  provider: string;
  feature: string;
  description: string;
  enabled: boolean;
  compatibleModels: string[];
  docsUrl?: string;
}

/**
 * Registry of server-side features across all providers.
 */
export class ProviderServerSideFeatureRegistry {
  private features: Map<string, ProviderServerSideFeature> = new Map();

  constructor() {
    this.initializeDefaultFeatures();
  }

  private initializeDefaultFeatures() {
    // OpenAI server-side tools
    this.features.set("openai:code_interpreter", {
      provider: "openai",
      feature: "code_interpreter",
      description:
        "OpenAI Code Interpreter — server-side sandboxed code execution",
      enabled: false,
      compatibleModels: [
        "gpt-4o",
        "gpt-4.1",
        "gpt-4.1-mini",
        "gpt-4.1-nano",
        "gpt-6.2-astra",
        "gpt-oss-20b",
        "gpt-oss-120b",
      ],
      docsUrl: "https://platform.openai.com/docs/guides/sandboxed-code-execution",
    });

    this.features.set("openai:web_search", {
      provider: "openai",
      feature: "web_search",
      description: "OpenAI Web Search — server-side real-time web search",
      enabled: false,
      compatibleModels: [
        "gpt-4o",
        "gpt-4.1",
        "gpt-4.1-mini",
        "gpt-4.1-nano",
        "gpt-6.2-astra",
        "gpt-oss-20b",
        "gpt-oss-120b",
      ],
    });

    this.features.set("openai:file_search", {
      provider: "openai",
      feature: "file_search",
      description: "OpenAI File Search — server-side document retrieval over uploaded files",
      enabled: false,
      compatibleModels: [
        "gpt-4o",
        "gpt-4.1",
        "gpt-4.1-mini",
        "gpt-4.1-nano",
        "gpt-6.2-astra",
        "gpt-oss-20b",
        "gpt-oss-120b",
      ],
    });

    // Gemini server-side tools
    this.features.set("gemini:google_search", {
      provider: "gemini",
      feature: "google_search",
      description: "Gemini server-side Google Search — real-time web search",
      enabled: false,
      compatibleModels: [
        "gemini-2.0-flash",
        "gemini-2.5-flash",
        "gemini-3.0-flash",
        "gemini-3.8-flash",
      ],
      docsUrl: "https://ai.google.dev/gemini-api/docs/grounding",
    });

    this.features.set("gemini:google_map", {
      provider: "gemini",
      feature: "google_map",
      description: "Gemini server-side Google Maps — location-based queries",
      enabled: false,
      compatibleModels: [
        "gemini-2.0-flash",
        "gemini-2.5-flash",
        "gemini-3.0-flash",
        "gemini-3.8-flash",
      ],
    });

    this.features.set("gemini:context_circulation", {
      provider: "gemini",
      feature: "context_circulation",
      description:
        "Gemini context circulation — combine built-in tools with custom functions",
      enabled: false,
      compatibleModels: ["gemini-3.0-flash", "gemini-3.8-flash"],
    });

    // Groq built-in tools
    this.features.set("groq:web_search", {
      provider: "groq",
      feature: "web_search",
      description: "Groq built-in web search (Tavily) — real-time web search",
      enabled: false,
      compatibleModels: ["openai/gpt-oss-20b", "openai/gpt-oss-120b"],
      docsUrl: "https://console.groq.com/docs/tool-use/overview",
    });

    this.features.set("groq:code_execution", {
      provider: "groq",
      feature: "code_execution",
      description: "Groq built-in Python code execution (E2B sandboxes)",
      enabled: false,
      compatibleModels: ["openai/gpt-oss-20b", "openai/gpt-oss-120b"],
    });

    this.features.set("groq:compound", {
      provider: "groq",
      feature: "compound",
      description:
        "Groq Compound — production agentic system with up to 10 server-side tool calls",
      enabled: false,
      compatibleModels: ["compound", "compound-mini"],
    });

    // xAI agentic tools
    this.features.set("xai:web_browse", {
      provider: "xai",
      feature: "web_browse",
      description: "xAI agentic web browsing — autonomous web exploration",
      enabled: false,
      compatibleModels: ["grok-4.1-fast", "grok-4.1"],
      docsUrl: "https://docs.x.ai/blog/agent-tools",
    });

    this.features.set("xai:x_search", {
      provider: "xai",
      feature: "x_search",
      description: "xAI X (Twitter) search — search X posts",
      enabled: false,
      compatibleModels: ["grok-4.1-fast", "grok-4.1"],
    });

    this.features.set("xai:code_execution", {
      provider: "xai",
      feature: "code_execution",
      description: "xAI agentic code execution — server-side code running",
      enabled: false,
      compatibleModels: ["grok-4.1-fast", "grok-4.1"],
    });
  }

  get(provider: string, feature: string): ProviderServerSideFeature | undefined {
    return this.features.get(`${provider}:${feature}`);
  }

  enable(provider: string, feature: string): boolean {
    const key = `${provider}:${feature}`;
    const existing = this.features.get(key);
    if (!existing) return false;
    existing.enabled = true;
    return true;
  }

  disable(provider: string, feature: string): boolean {
    const key = `${provider}:${feature}`;
    const existing = this.features.get(key);
    if (!existing) return false;
    existing.enabled = false;
    return true;
  }

  getAll(): ProviderServerSideFeature[] {
    return Array.from(this.features.values());
  }

  getByProvider(provider: string): ProviderServerSideFeature[] {
    return this.getAll().filter((f) => f.provider === provider);
  }

  getEnabled(): ProviderServerSideFeature[] {
    return this.getAll().filter((f) => f.enabled);
  }
}
