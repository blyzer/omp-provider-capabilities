/**
 * Credential resolver for batch operations and direct HTTP calls.
 *
 * Resolves API credentials from multiple sources without exposing secrets:
 * 1. Environment variables
 * 2. OMP stored credentials (via model registry)
 * 3. Additional credential adapters (e.g., Keychain, harness bridges)
 *
 * OAuth credentials are used for interactive requests through OMP's auth system.
 * Batch and direct HTTP operations use API keys from any available source.
 *
 * Critical restrictions:
 * - Never exposes or logs raw secrets
 * - Never stores plaintext API keys in extension settings
 * - Never silently switches a user from subscription to API billing
 * - Never reads private credential stores through unsupported mechanisms
 */

import type { ExtensionContext } from "@oh-my-pi/pi-coding-agent";

export interface ResolvedCredential {
  provider: string;
  source: string;
  hasKey: boolean;
  isOAuth: boolean;
  /** OAuth account email, if available */
  email?: string;
  /** OAuth organization, if available */
  orgName?: string;
  /** Whether this credential can be used for interactive requests */
  eligibleForInteractive: boolean;
  /** Whether this credential can be used for batch APIs */
  eligibleForBatch: boolean;
  /** Whether this credential can be used for direct HTTP calls */
  eligibleForDirectHttp: boolean;
  /** Additional sources available for this provider (e.g. OAuth for interactive) */
  additionalSources?: string[];
}

/**
 * A credential adapter that can resolve credentials for a provider.
 * Adapters are tried in order until one returns a result.
 */
export interface CredentialAdapter {
  name: string;
  resolve(provider: string): Promise<ResolvedCredential | null>;
  /** Optional: get the actual API key from this adapter */
  getApiKey?(provider: string): Promise<string | null>;
}

/** Providers known to support OAuth login in OMP */
const OAUTH_CAPABLE_PROVIDERS = new Set([
  "anthropic",
  "openai",
  "gemini",
  "google",
  "xai",
  "mistral",
  "perplexity",
]);

/** Providers whose OAuth can also yield an API key for batch/direct-HTTP use */
const OAUTH_CAN_YIELD_API_KEY = new Set(["openai"]);

/** Environment variable names for each provider */
const ENV_VAR_MAP: Record<string, string> = {
  anthropic: "ANTHROPIC_API_KEY",
  openai: "OPENAI_API_KEY",
  gemini: "GOOGLE_API_KEY",
  groq: "GROQ_API_KEY",
  xai: "XAI_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
  mistral: "MISTRAL_API_KEY",
  together: "TOGETHER_API_KEY",
  qwen: "DASHSCOPE_API_KEY",
  cloudflare: "CLOUDFLARE_API_TOKEN",
  fireworks: "FIREWORKS_API_KEY",
  cerebras: "CEREBRAS_API_KEY",
  cohere: "COHERE_API_KEY",
  deepinfra: "DEEPINFRA_API_KEY",
};

/**
 * Built-in environment variable credential adapter.
 */
class EnvironmentCredentialAdapter implements CredentialAdapter {
  name = "environment";

  async resolve(provider: string): Promise<ResolvedCredential | null> {
    const envVar = ENV_VAR_MAP[provider.toLowerCase()];
    if (!envVar || !process.env[envVar]) return null;

    const additionalSources: string[] = [];
    if (OAUTH_CAPABLE_PROVIDERS.has(provider.toLowerCase())) {
      additionalSources.push("oauth:subscription");
    }

    return {
      provider,
      source: `environment:${envVar}`,
      hasKey: true,
      isOAuth: false,
      eligibleForInteractive: true,
      eligibleForBatch: true,
      eligibleForDirectHttp: true,
      additionalSources: additionalSources.length ? additionalSources : undefined,
    };
  }

  async getApiKey(provider: string): Promise<string | null> {
    const envVar = ENV_VAR_MAP[provider.toLowerCase()];
    return envVar ? process.env[envVar] || null : null;
  }
}

/**
 * Built-in OMP stored credentials adapter.
 */
class OMPStoredCredentialAdapter implements CredentialAdapter {
  name = "omp";

  async resolve(
    provider: string,
    ctx?: ExtensionContext,
  ): Promise<ResolvedCredential | null> {
    if (!ctx?.models) return null;

    try {
      const models = ctx.models.list();
      const providerModels = models.filter((m) => m.provider === provider.toLowerCase());

      if (providerModels.length === 0) return null;

      const hasOAuthModel = providerModels.some((m) => m.authType === "oauth");
      const hasApiKeyModel = providerModels.some((m) => m.authType === "api-key" || !m.authType);

      if (hasApiKeyModel) {
        const additionalSources: string[] = [];
        if (hasOAuthModel) additionalSources.push("oauth:subscription");
        return {
          provider,
          source: "omp:stored:api-key",
          hasKey: true,
          isOAuth: false,
          eligibleForInteractive: true,
          eligibleForBatch: true,
          eligibleForDirectHttp: true,
          additionalSources: additionalSources.length ? additionalSources : undefined,
        };
      }

      if (hasOAuthModel) {
        const canYieldApiKey = OAUTH_CAN_YIELD_API_KEY.has(provider.toLowerCase());
        return {
          provider,
          source: "omp:stored:oauth",
          hasKey: canYieldApiKey,
          isOAuth: true,
          eligibleForInteractive: true,
          eligibleForBatch: canYieldApiKey,
          eligibleForDirectHttp: canYieldApiKey,
        };
      }

      return {
        provider,
        source: "omp:stored",
        hasKey: true,
        isOAuth: false,
        eligibleForInteractive: true,
        eligibleForBatch: true,
        eligibleForDirectHttp: true,
      };
    } catch {
      return null;
    }
  }
}

export class CredentialResolver {
  private adapters: CredentialAdapter[] = [];
  /** Cache of detected OAuth providers */
  oauthProviders: Map<string, OAuthProviderInfo> = new Map();

  constructor() {
    // Register built-in adapters in priority order
    this.adapters.push(new EnvironmentCredentialAdapter());
    this.adapters.push(new OMPStoredCredentialAdapter());
  }

  /**
   * Add a credential adapter (e.g., Keychain adapter).
   * Adapters are tried in the order they are registered.
   */
  addAdapter(adapter: CredentialAdapter): void {
    this.adapters.push(adapter);
  }

  /**
   * Resolve credentials for a provider.
   * Tries all registered adapters in order and returns the first match.
   */
  async resolveForProvider(
    provider: string,
    ctx?: ExtensionContext,
  ): Promise<ResolvedCredential | null> {
    const lowerProvider = provider.toLowerCase();

    for (const adapter of this.adapters) {
      // OMP adapter needs context; others don't
      if (adapter.name === "omp") {
        const result = await (adapter as OMPStoredCredentialAdapter).resolve(lowerProvider, ctx);
        if (result) return result;
      } else {
        const result = await adapter.resolve(lowerProvider);
        if (result) return result;
      }
    }

    // If no adapter found credentials, report OAuth availability if applicable
    if (OAUTH_CAPABLE_PROVIDERS.has(lowerProvider)) {
      return {
        provider,
        source: "oauth:subscription",
        hasKey: false,
        isOAuth: true,
        eligibleForInteractive: true,
        eligibleForBatch: false,
        eligibleForDirectHttp: false,
      };
    }

    return null;
  }

  /**
   * Get the actual API key from a resolved credential source.
   */
  async getApiKey(cred: ResolvedCredential | null): Promise<string | null> {
    if (!cred || !cred.hasKey) return null;

    // Find the adapter that matches this credential's source
    for (const adapter of this.adapters) {
      if (adapter.getApiKey) {
        const key = await adapter.getApiKey(cred.provider);
        if (key) return key;
      }
    }

    // Environment variable source
    if (cred.source.startsWith("environment:")) {
      const envVar = cred.source.split(":")[1];
      return process.env[envVar] || null;
    }

    return null;
  }

  /** Check whether a provider supports OAuth login. */
  supportsOAuth(provider: string): boolean {
    return OAUTH_CAPABLE_PROVIDERS.has(provider.toLowerCase());
  }

  /** List providers that support OAuth login. */
  listOAuthProviders(): string[] {
    return Array.from(OAUTH_CAPABLE_PROVIDERS);
  }

  /** Get the environment variable name for a provider. */
  getEnvVarForProvider(provider: string): string | undefined {
    return ENV_VAR_MAP[provider.toLowerCase()];
  }

  /** Check if a credential is eligible for batch API. */
  isBatchEligible(cred: ResolvedCredential | null): boolean {
    if (!cred) return false;
    return cred.eligibleForBatch;
  }

  /** Check if a credential is eligible for interactive use. */
  isInteractiveEligible(cred: ResolvedCredential | null): boolean {
    if (!cred) return false;
    return cred.eligibleForInteractive;
  }

  /** Check if a credential is eligible for direct HTTP calls. */
  isDirectHttpEligible(cred: ResolvedCredential | null): boolean {
    if (!cred) return false;
    return cred.eligibleForDirectHttp;
  }

  /** Get a safe description of the credential source for logging. */
  describeSource(cred: ResolvedCredential | null): string {
    if (!cred) return "No credentials available";
    if (cred.isOAuth) {
      const batchNote = cred.eligibleForBatch
        ? "OAuth credential convertible to API key"
        : "OAuth subscription (API key needed for batch)";
      const orgNote = cred.orgName ? ` (org: ${cred.orgName})` : "";
      const emailNote = cred.email ? ` (account: ${cred.email})` : "";
      return `${cred.provider}: ${batchNote}${orgNote}${emailNote}`;
    }
    const additional = cred.additionalSources
      ? ` (also: ${cred.additionalSources.join(", ")})`
      : "";
    return `${cred.provider}: ${cred.source}${additional}`;
  }

  /** Get a human-readable message explaining why batch is not available. */
  explainBatchIneligibility(cred: ResolvedCredential | null): string {
    if (!cred) {
      return "No credentials found. Set an API key or log in via OMP.";
    }
    if (cred.isOAuth && !cred.eligibleForBatch) {
      const envVar = this.getEnvVarForProvider(cred.provider);
      const envHint = envVar ? ` Set ${envVar} or configure an API key in OMP.` : "";
      return `${cred.provider} OAuth subscription detected. Batch APIs require an API key.${envHint}`;
    }
    return "Batch API is not available for this credential source.";
  }
}

interface OAuthProviderInfo {
  provider: string;
  supportsOAuth: boolean;
}
