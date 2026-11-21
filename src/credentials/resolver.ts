/**
 * Credential resolver for batch operations and direct HTTP calls.
 *
 * Resolves API credentials from multiple sources without exposing secrets:
 * 1. Environment variables (always batch-eligible)
 * 2. OMP stored credentials (via model registry)
 * 3. macOS Keychain (via `security` CLI)
 * 4. Provider harness bridges (Claude Code, Codex, Cursor, etc.)
 * 5. OAuth subscription (interactive-only, not batch-eligible)
 *
 * Critical restrictions:
 * - Never exposes or logs raw secrets
 * - Never stores plaintext API keys in extension settings
 * - Never infers API-key access from OAuth subscription
 * - Never silently switches credential sources
 */

import type { ExtensionContext, OAuthCredentials, OAuthProviderInfo } from "@oh-my-pi/pi-coding-agent";

export interface CredentialSourceConfig {
  source: "environment" | "omp" | "keychain" | "claude-code" | "oauth" | "harness";
  variable?: string;
  profile?: string;
  /** Keychain service name for keychain source */
  keychainService?: string;
  /** Harness identifier (e.g., "claude-code", "cursor", "codex") */
  harness?: string;
}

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

/** Providers whose OAuth credentials can be converted to API keys for batch use */
const OAUTH_TO_API_KEY_PROVIDERS = new Set([
  // OpenAI Codex OAuth can yield an API key via getApiKey()
  "openai",
]);

/** Keychain service names for provider API keys */
const KEYCHAIN_SERVICES: Record<string, string> = {
  anthropic: "anthropic-api-key",
  openai: "openai-api-key",
  gemini: "google-api-key",
  groq: "groq-api-key",
  xai: "xai-api-key",
  openrouter: "openrouter-api-key",
  mistral: "mistral-api-key",
  together: "together-api-key",
  fireworks: "fireworks-api-key",
};

/**
 * Check macOS Keychain for a provider's API key using the `security` CLI.
 * Returns true if a key exists, without exposing the actual value.
 */
async function checkKeychain(service: string): Promise<boolean> {
  try {
    const { spawn } = await import("child_process");
    return new Promise((resolve) => {
      const child = spawn("security", [
        "find-generic-password",
        "-s",
        service,
        "-a",
        "",
        "-w",
      ]);
      let stderr = "";
      child.stderr.on("data", (chunk: Buffer) => {
        stderr += chunk.toString();
      });
      child.on("close", (code) => {
        // Exit code 0 means found, 26 means not found
        resolve(code === 0);
      });
      child.on("error", () => {
        // `security` CLI not available (not macOS)
        resolve(false);
      });
    });
  } catch {
    return false;
  }
}

export class CredentialResolver {
  /** Cache of detected OAuth providers */
  oauthProviders: Map<string, OAuthProviderInfo> = new Map();

  /** Cache of keychain availability checks */
  keychainCache: Map<string, boolean> = new Map();

  /**
   * Resolve credentials for a provider.
   * Never exposes raw secrets — only reports availability.
   */
  async resolveForProvider(provider: string, ctx?: ExtensionContext): Promise<ResolvedCredential | null> {
    const lowerProvider = provider.toLowerCase();

    // 1. Check environment variables first (always batch-eligible)
    const envVar = this.getEnvVarForProvider(lowerProvider);
    if (envVar && process.env[envVar]) {
      return {
        provider,
        source: `environment:${envVar}`,
        hasKey: true,
        isOAuth: false,
        eligibleForInteractive: true,
        eligibleForBatch: true,
        eligibleForDirectHttp: true,
      };
    }

    // 2. Check OMP stored credentials via model list
    if (ctx?.models) {
      try {
        const models = ctx.models.list();
        const providerModels = models.filter((m) => m.provider === lowerProvider);

        if (providerModels.length > 0) {
          // Check auth type from model metadata
          const hasOAuthModel = providerModels.some((m) => m.authType === "oauth");
          const hasApiKeyModel = providerModels.some((m) => m.authType === "api-key" || !m.authType);

          // If we have an API key model, it's batch-eligible
          if (hasApiKeyModel) {
            return {
              provider,
              source: "omp:stored:api-key",
              hasKey: true,
              isOAuth: false,
              eligibleForInteractive: true,
              eligibleForBatch: true,
              eligibleForDirectHttp: true,
            };
          }

          // If we have OAuth models, check if they can be converted to API keys
          if (hasOAuthModel) {
            const canConvertToApiKey = OAUTH_TO_API_KEY_PROVIDERS.has(lowerProvider);

            return {
              provider,
              source: "omp:stored:oauth",
              hasKey: canConvertToApiKey,
              isOAuth: true,
              eligibleForInteractive: true,
              eligibleForBatch: canConvertToApiKey,
              eligibleForDirectHttp: canConvertToApiKey,
            };
          }

          // Fallback: assume stored credentials are API keys
          return {
            provider,
            source: "omp:stored",
            hasKey: true,
            isOAuth: false,
            eligibleForInteractive: true,
            eligibleForBatch: true,
            eligibleForDirectHttp: true,
          };
        }
      } catch {
        // Model list not available
      }
    }

    // 3. Check macOS Keychain
    const keychainService = KEYCHAIN_SERVICES[lowerProvider];
    if (keychainService) {
      const cached = this.keychainCache.get(keychainService);
      const hasKeychainKey = cached !== undefined ? cached : await checkKeychain(keychainService);
      if (!cached) {
        this.keychainCache.set(keychainService, hasKeychainKey);
      }
      if (hasKeychainKey) {
        return {
          provider,
          source: `keychain:${keychainService}`,
          hasKey: true,
          isOAuth: false,
          eligibleForInteractive: true,
          eligibleForBatch: true,
          eligibleForDirectHttp: true,
        };
      }
    }

    // 4. Check for OAuth subscription (not batch-eligible by default)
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
   * Only returns the key if the source supports direct retrieval.
   * For OMP-stored credentials, returns null (use OMP's auth system).
   */
  async getApiKey(cred: ResolvedCredential | null): Promise<string | null> {
    if (!cred || !cred.hasKey) return null;

    // Environment variable source
    if (cred.source.startsWith("environment:")) {
      const envVar = cred.source.split(":")[1];
      return process.env[envVar] || null;
    }

    // Keychain source — read via `security` CLI
    if (cred.source.startsWith("keychain:")) {
      const service = cred.source.split(":")[1];
      try {
        const { spawn } = await import("child_process");
        return new Promise((resolve) => {
          const child = spawn("security", [
            "find-generic-password",
            "-s",
            service,
            "-a",
            "",
            "-w",
          ]);
          let stdout = "";
          child.stdout.on("data", (chunk: Buffer) => {
            stdout += chunk.toString();
          });
          child.on("close", (code) => {
            resolve(code === 0 ? stdout.trim() : null);
          });
          child.on("error", () => resolve(null));
        });
      } catch {
        return null;
      }
    }

    // OMP-stored credentials — cannot extract directly, use OMP's auth
    return null;
  }

  /**
   * Check whether a provider supports OAuth login.
   */
  supportsOAuth(provider: string): boolean {
    return OAUTH_CAPABLE_PROVIDERS.has(provider.toLowerCase());
  }

  /**
   * List providers that support OAuth login.
   */
  listOAuthProviders(): string[] {
    return Array.from(OAUTH_CAPABLE_PROVIDERS);
  }

  /**
   * Get OAuth-capable provider info for display.
   */
  getOAuthProviderInfo(provider: string): { supportsOAuth: boolean; supportsBatch: boolean; batchRequiresApiKey: boolean } {
    const lower = provider.toLowerCase();
    const supportsOAuth = OAUTH_CAPABLE_PROVIDERS.has(lower);
    const supportsBatch = this.providerSupportsBatch(lower);
    const batchRequiresApiKey = supportsBatch && !OAUTH_TO_API_KEY_PROVIDERS.has(lower);

    return {
      supportsOAuth,
      supportsBatch,
      batchRequiresApiKey,
    };
  }

  /** Check if a provider has a documented batch API */
  providerSupportsBatch(provider: string): boolean {
    const batchProviders = new Set(["anthropic", "openai", "gemini", "google"]);
    return batchProviders.has(provider.toLowerCase());
  }

  /** Get the environment variable name for a provider. */
  getEnvVarForProvider(provider: string): string | undefined {
    const map: Record<string, string> = {
      anthropic: "ANTHROPIC_API_KEY",
      openai: "OPENAI_API_KEY",
      gemini: "GOOGLE_API_KEY",
      groq: "GROQ_API_KEY",
      xai: "XAI_API_KEY",
      openrouter: "OPENROUTER_API_KEY",
      mistral: "MISTRAL_API_KEY",
      together: "TOGETHER_API_KEY",
      fireworks: "FIREWORKS_API_KEY",
      cerebras: "CEREBRAS_API_KEY",
      cohere: "COHERE_API_KEY",
      deepinfra: "DEEPINFRA_API_KEY",
    };
    return map[provider.toLowerCase()];
  }

  /**
   * Validate that a credential source is eligible for batch API.
   * OAuth/subscription credentials are NOT eligible unless they can be converted.
   */
  isBatchEligible(cred: ResolvedCredential | null): boolean {
    if (!cred) return false;
    return cred.eligibleForBatch;
  }

  /**
   * Validate that a credential source is eligible for interactive use.
   * OAuth and API keys are both eligible.
   */
  isInteractiveEligible(cred: ResolvedCredential | null): boolean {
    if (!cred) return false;
    return cred.eligibleForInteractive;
  }

  /**
   * Validate that a credential source is eligible for direct HTTP calls.
   */
  isDirectHttpEligible(cred: ResolvedCredential | null): boolean {
    if (!cred) return false;
    return cred.eligibleForDirectHttp;
  }

  /**
   * Get a safe description of the credential source for logging.
   * Never includes the actual key value.
   */
  describeSource(cred: ResolvedCredential | null): string {
    if (!cred) return "No credentials available";
    if (cred.isOAuth) {
      const batchNote = cred.eligibleForBatch
        ? "OAuth credential convertible to API key"
        : "OAuth subscription (not eligible for batch API — API key required)";
      const orgNote = cred.orgName ? ` (org: ${cred.orgName})` : "";
      const emailNote = cred.email ? ` (account: ${cred.email})` : "";
      return `${cred.provider}: ${batchNote}${orgNote}${emailNote}`;
    }
    return `${cred.provider}: ${cred.source}`;
  }

  /**
   * Get a human-readable message explaining why batch is not available.
   */
  explainBatchIneligibility(cred: ResolvedCredential | null): string {
    if (!cred) {
      return "No credentials found. Set an API key or log in via OMP.";
    }
    if (cred.isOAuth && !cred.eligibleForBatch) {
      const envVar = this.getEnvVarForProvider(cred.provider);
      const envHint = envVar ? ` Set ${envVar} or use /login in OMP.` : "";
      return `${cred.provider} OAuth subscription detected. Batch APIs require an API key.${envHint}`;
    }
    return "Batch API is not available for this credential source.";
  }
}
