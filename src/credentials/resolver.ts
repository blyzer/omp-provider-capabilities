/**
 * Credential resolver for batch operations.
 *
 * Resolves API credentials from multiple sources without exposing secrets.
 */

import type { ExtensionContext } from "@oh-my-pi/pi-coding-agent";

export interface CredentialSourceConfig {
  source: "environment" | "omp" | "keychain" | "claude-code";
  variable?: string;
  profile?: string;
}

export interface ResolvedCredential {
  provider: string;
  source: string;
  hasKey: boolean;
  isOAuth: boolean;
}

export class CredentialResolver {
  /**
   * Resolve credentials for a provider.
   * Never exposes raw secrets — only reports availability.
   */
  async resolveForProvider(provider: string, ctx?: ExtensionContext): Promise<ResolvedCredential | null> {
    // Check environment variables first
    const envVar = this.getEnvVarForProvider(provider);
    if (envVar && process.env[envVar]) {
      return {
        provider,
        source: `environment:${envVar}`,
        hasKey: true,
        isOAuth: false,
      };
    }

    // Check OMP model registry
    if (ctx?.modelRegistry) {
      try {
        // Check if the model registry has credentials for this provider
        const models = ctx.models?.list() || [];
        const providerModels = models.filter((m) => m.provider === provider);
        if (providerModels.length > 0) {
          return {
            provider,
            source: "omp:stored",
            hasKey: true,
            isOAuth: false,
          };
        }
      } catch {
        // Model registry not available
      }
    }

    // Check for OAuth (Claude subscription) — NOT eligible for batch API
    if (provider === "anthropic") {
      // If only OAuth is available, batch API cannot be used
      return {
        provider,
        source: "oauth:subscription",
        hasKey: false,
        isOAuth: true,
      };
    }

    return null;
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
   * OAuth/subscription credentials are NOT eligible.
   */
  isBatchEligible(cred: ResolvedCredential | null): boolean {
    if (!cred) return false;
    if (cred.isOAuth) return false;
    return cred.hasKey;
  }

  /**
   * Get a safe description of the credential source for logging.
   * Never includes the actual key value.
   */
  describeSource(cred: ResolvedCredential | null): string {
    if (!cred) return "No credentials available";
    if (cred.isOAuth) return `${cred.provider}: OAuth subscription (not eligible for batch API)`;
    return `${cred.provider}: ${cred.source}`;
  }
}
