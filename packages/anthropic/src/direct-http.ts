/**
 * Direct HTTP scripting for Anthropic provider-native features.
 *
 * Instead of trying to inject beta headers or server-side tools into OMP's
 * request pipeline, this module makes direct HTTP calls to Anthropic's API
 * endpoints for features that require special handling:
 *
 * - Tool Search: server-side tool discovery
 * - Programmatic Tool Calling: provider-defined tool execution
 *
 * Note: Advisor Tool is NOT implemented here — OMPv1 provides native
 * Advisor/Watchdog via `packages/coding-agent/src/advisor/` (WATCHDOG.yml).
 *
 * Credentials are resolved through OMP's auth system or environment variables,
 * never stored in extension settings.
 */

export interface DirectHttpConfig {
  /** Base URL for Anthropic API */
  baseUrl: string;
  /** API key source — resolved at call time, never stored */
  apiKeySource: "environment" | "omp";
  /** Environment variable name if using environment source */
  envVar?: string;
}

export interface ToolSearchConfig {
  /** Enable Tool Search */
  enabled: boolean;
  /** Beta header value */
  betaHeader: string;
}

export interface ProgrammaticToolConfig {
  /** Enable Programmatic Tool Calling */
  enabled: boolean;
  /** Beta header value */
  betaHeader: string;
}

export interface DirectHttpFeaturesConfig {
  toolSearch: ToolSearchConfig;
  programmaticTools: ProgrammaticToolConfig;
}

/** Default configuration for direct HTTP features */
export const DEFAULT_DIRECT_HTTP_CONFIG: DirectHttpFeaturesConfig = {
  toolSearch: {
    enabled: false,
    betaHeader: "tool-search-2025-02-24",
  },
  programmaticTools: {
    enabled: false,
    betaHeader: "programmatic-tool-use-2025-04-09",
  },
};

/**
 * Resolve the API key from the configured source.
 * Never caches or logs the actual key.
 */
export function resolveApiKey(config: DirectHttpConfig): string | null {
  if (config.apiKeySource === "environment" && config.envVar) {
    return process.env[config.envVar] || null;
  }
  // For "omp" source, the key is resolved at runtime through OMP's credential system
  // This function returns null to indicate the caller should use OMP's auth
  return null;
}

/**
 * Build the Anthropic-beta header value from enabled features.
 * Multiple features can be comma-separated in the beta header.
 */
export function buildBetaHeader(config: DirectHttpFeaturesConfig): string | undefined {
  const headers: string[] = [];

  if (config.toolSearch.enabled) {
    headers.push(config.toolSearch.betaHeader);
  }
  if (config.programmaticTools.enabled) {
    headers.push(config.programmaticTools.betaHeader);
  }

  return headers.length > 0 ? headers.join(",") : undefined;
}

/**
 * Build the server_tools array for Tool Search requests.
 */
export function buildToolSearchDefinition(config: ToolSearchConfig) {
  if (!config.enabled) return undefined;

  return {
    type: "tool_search_20250224" as const,
  };
}

/**
 * Validate that the configured models are compatible with the requested features.
 */
export function validateFeatureCompatibility(
  config: DirectHttpFeaturesConfig,
  model: string,
): string[] {
  const errors: string[] = [];

  // Tool Search requires specific models
  if (config.toolSearch.enabled) {
    const compatibleModels = ["claude-sonnet-4-20250514", "claude-sonnet-4-20250514:beta"];
    if (!compatibleModels.includes(model)) {
      errors.push(
        `Tool Search requires a compatible model. Supported: ${compatibleModels.join(", ")}. Got: ${model}`,
      );
    }
  }

  return errors;
}

/**
 * Direct HTTP client for Anthropic features that require beta headers
 * or server-side tools not supported through OMP's request pipeline.
 */
export class AnthropicDirectHttpClient {
  private config: DirectHttpConfig;
  private features: DirectHttpFeaturesConfig;

  constructor(config: DirectHttpConfig, features: DirectHttpFeaturesConfig) {
    this.config = config;
    this.features = features;
  }

  /**
   * Make a direct message request with beta features enabled.
   * This bypasses OMP's request pipeline and calls Anthropic directly.
   */
  async sendMessage(
    messages: Array<{ role: string; content: string }>,
    model: string,
    maxTokens: number,
  ): Promise<unknown> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error(
        "No API key available for direct HTTP call. Set ANTHROPIC_API_KEY or configure OMP credentials.",
      );
    }

    const betaHeader = buildBetaHeader(this.features);
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    };

    if (betaHeader) {
      headers["anthropic-beta"] = betaHeader;
    }

    const body: Record<string, unknown> = {
      model,
      messages,
      max_tokens: maxTokens,
    };

    // Add server_tools if Tool Search is enabled
    const toolSearch = buildToolSearchDefinition(this.features.toolSearch);
    if (toolSearch) {
      body.tools = body.tools || [];
      (body.tools as unknown[]).push(toolSearch);
    }

    const response = await fetch(`${this.config.baseUrl}/v1/messages`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Anthropic direct HTTP failed: ${response.status} ${errorText}`);
    }

    return response.json();
  }

  /**
   * Get the API key from the configured source.
   */
  private getApiKey(): string | null {
    if (this.config.apiKeySource === "environment" && this.config.envVar) {
      return process.env[this.config.envVar] || null;
    }
    // Fallback to ANTHROPIC_API_KEY for direct HTTP calls
    return process.env.ANTHROPIC_API_KEY || null;
  }
}
