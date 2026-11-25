/**
 * Beta features registry for Anthropic and other providers.
 *
 * Tracks beta features that can be enabled via direct HTTP calls outside
 * OMP's request pipeline. Features are implemented by scripting the provider
 * endpoint directly, not by injecting headers into OMP's pipeline.
 *
 * Credentials are handled by OMP or resolved through environment variables
 * and Keychain — never stored in extension settings.
 */

export interface BetaFeatureConfig {
  name: string;
  provider: string;
  betaHeader?: string;
  betaHeaderValue?: string;
  description: string;
  enabled: boolean;
  compatibleModels?: string[];
  /** Whether this feature can be implemented via direct HTTP (outside OMP pipeline) */
  directHttpSupported: boolean;
  /** Whether this feature requires native OMP changes for full integration */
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
      betaHeaderValue: "advisor-tool-2026-03-01",
      description:
        "Anthropic Advisor Tool (advisor_20260301) — maker server tool: executor consults a stronger advisor mid-turn. Distinct from OMPv1 Watchdog Advisor. Direct HTTP until OMP can mutate beta headers.",
      enabled: false,
      compatibleModels: ["claude-sonnet-4-20250514", "claude-opus-4-20250514"],
      directHttpSupported: true,
      requiresNativeChange: false,
      docsUrl: "https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/advisor-tool",
    });

    this.register({
      name: "tool_search",
      provider: "anthropic",
      betaHeader: "anthropic-beta",
      betaHeaderValue: "tool-search-2025-02-24",
      description:
        "Anthropic Tool Search — server-side tool discovery. Implemented via direct HTTP call outside OMP pipeline.",
      enabled: false,
      compatibleModels: ["claude-sonnet-4-20250514"],
      directHttpSupported: true,
      requiresNativeChange: false,
      docsUrl: "https://docs.anthropic.com/en/docs/agents-and-tools/tool-search",
    });

    this.register({
      name: "programmatic_tools",
      provider: "anthropic",
      betaHeader: "anthropic-beta",
      betaHeaderValue: "programmatic-tool-use-2025-04-09",
      description:
        "Programmatic Tool Calling — provider-defined tool execution. Implemented via direct HTTP call outside OMP pipeline.",
      enabled: false,
      directHttpSupported: true,
      requiresNativeChange: false,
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

  /** Get all features that support direct HTTP implementation. */
  getDirectHttpSupported(): BetaFeatureConfig[] {
    return this.getAll().filter((f) => f.directHttpSupported);
  }

  /** Get all features that still require native OMP changes. */
  getRequiresNativeChange(): BetaFeatureConfig[] {
    return this.getAll().filter((f) => f.requiresNativeChange);
  }
}
