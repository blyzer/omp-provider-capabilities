/**
 * Compile-time checks for the typed provider-registration subset in
 * `oh-my-pi.d.ts` (backlog B-02). Checked by `bun run build` (tsc --noEmit);
 * contains no runtime behaviour.
 */
import type { ExtensionAPI, ProviderConfig, ProviderModelConfig } from "@oh-my-pi/pi-coding-agent";

const model = {
  id: "example-model",
  name: "Example",
  input: ["text"],
  cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
  contextWindow: 128_000,
  maxTokens: 8_192,
} satisfies ProviderModelConfig;

export const exampleProvider = {
  baseUrl: "https://api.example.invalid/v1",
  apiKey: "EXAMPLE_API_KEY",
  api: "openai-completions",
  authHeader: true,
  models: [model],
  fetchDynamicModels: async () => [model],
} satisfies ProviderConfig;

export function registerExample(pi: Pick<ExtensionAPI, "registerProvider" | "unregisterProvider">): () => void {
  pi.registerProvider("example", exampleProvider);
  return () => pi.unregisterProvider("example");
}

// A model without a context window must not type-check.
// @ts-expect-error contextWindow is required
export const incompleteModel: ProviderModelConfig = { id: "x", name: "x", input: ["text"], cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }, maxTokens: 1 };
