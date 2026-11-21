/**
 * Beta features registry for Anthropic and other providers.
 *
 * Tracks beta features that require special headers or request modifications.
 */

export interface BetaFeatureConfig {
  name: string;
  provider: string;
  betaHeader?: string;
  betaHeaderValue?: string;
  description: string;
  enabled: boolean;
  compatibleModels?: string[];
  requiresNativeChange: boolean;
  docsUrl?: string;
}

export class BetaFeatureRegistry {
  private features: Map<string, BetaFeatureConfig> = new Map();

  constructor() {
    this.registerDefaults();
  }

  private registerDefaults(): void {
    this.register({
      name: "advisor",
      provider: "anthropic",
      betaHeader: "anthropic-beta",
      betaHeaderValue: "advisor-tool-2025-06-18",
      description: "Anthropic Advisor Tool — server-side agent for research and analysis",
      enabled: false,
      compatibleModels: ["claude-sonnet-4-20250514", "claude-opus-4-20250514"],
      requiresNativeChange: true,
      docsUrl: "https://docs.anthropic.com/en/docs/agents-and-tools/advisor",
    });

    this.register({
      name: "tool_search",
      provider: "anthropic",
      betaHeader: "anthropic-beta",
      betaHeaderValue: "tool-search-2025-02-24",
      description: "Anthropic Tool Search — server-side tool discovery",
      enabled: false,
      compatibleModels: ["claude-sonnet-4-20250514"],
      requiresNativeChange: true,
      docsUrl: "https://docs.anthropic.com/en/docs/agents-and-tools/tool-search",
    });

    this.register({
      name: "programmatic_tools",
      provider: "anthropic",
      betaHeader: "anthropic-beta",
      betaHeaderValue: "programmatic-tool-use-2025-04-09",
      description: "Programmatic Tool Calling — provider-defined tool execution",
      enabled: false,
      requiresNativeChange: true,
      docsUrl: "https://docs.anthropic.com/en/docs/agents-and-tools/programmatic-tool-calling",
    });
  }

  register(config: BetaFeatureConfig): void {
    this.features.set(`${config.provider}:${config.name}`, config);
  }

  get(provider: string, name: string): BetaFeatureConfig | undefined {
    return this.features.get(`${provider}:${name}`);
  }

  getAll(provider?: string): BetaFeatureConfig[] {
    const all = Array.from(this.features.values());
    if (provider) return all.filter((f) => f.provider === provider);
    return all;
  }

  isEnabled(provider: string, name: string): boolean {
    return this.features.get(`${provider}:${name}`)?.enabled ?? false;
  }

  enable(provider: string, name: string): boolean {
    const feature = this.features.get(`${provider}:${name}`);
    if (!feature) return false;
    feature.enabled = true;
    return true;
  }

  disable(provider: string, name: string): boolean {
    const feature = this.features.get(`${provider}:${name}`);
    if (!feature) return false;
    feature.enabled = false;
    return true;
  }

  /** Get all features that require native OMP changes. */
  getRequiresNativeChange(): BetaFeatureConfig[] {
    return this.getAll().filter((f) => f.requiresNativeChange);
  }
}
