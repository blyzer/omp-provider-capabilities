/**
 * Tests for provider capability registry.
 */

import { CapabilityRegistry, ProviderId, FeatureStatus } from "@omp-provider-capabilities/core";

describe("CapabilityRegistry", () => {
  let registry: CapabilityRegistry;

  beforeEach(() => {
    registry = new CapabilityRegistry();
  });

  test("registers Anthropic provider", () => {
    const cap = registry.getProvider(ProviderId.ANTHROPIC);
    expect(cap).toBeDefined();
    expect(cap!.name).toBe("Anthropic");
    expect(cap!.batch.supported).toBe(true);
  });

  test("registers OpenAI provider", () => {
    const cap = registry.getProvider(ProviderId.OPENAI);
    expect(cap).toBeDefined();
    expect(cap!.name).toBe("OpenAI");
    expect(cap!.batch.supported).toBe(true);
  });

  test("registers all 16 providers", () => {
    const providers = registry.getAllProviders();
    expect(providers.length).toBe(16);
  });

  test("identifies batch-capable providers", () => {
    const batchProviders = registry.getBatchProviders();
    expect(batchProviders.length).toBe(8);
    expect(batchProviders.some((p) => p.provider === ProviderId.ANTHROPIC)).toBe(true);
    expect(batchProviders.some((p) => p.provider === ProviderId.OPENAI)).toBe(true);
    expect(batchProviders.some((p) => p.provider === ProviderId.XAI)).toBe(true);
    expect(batchProviders.some((p) => p.provider === ProviderId.OPENROUTER)).toBe(true);
    expect(batchProviders.some((p) => p.provider === ProviderId.MISTRAL)).toBe(true);
    expect(batchProviders.some((p) => p.provider === ProviderId.TOGETHER)).toBe(true);
    expect(batchProviders.some((p) => p.provider === ProviderId.QWEN)).toBe(true);
    expect(batchProviders.some((p) => p.provider === ProviderId.CLOUDFLARE)).toBe(true);
  });

  test("registers OpenAI and xAI maker server-tool features", () => {
    expect(registry.getFeature(ProviderId.OPENAI, "code_interpreter")).toBeDefined();
    expect(registry.getFeature(ProviderId.XAI, "x_search")).toBeDefined();
    expect(registry.getFeature(ProviderId.MISTRAL, "code_execution")).toBeDefined();
  });

  test("checks model eligibility for batch", () => {
    expect(registry.isModelEligibleForBatch(ProviderId.ANTHROPIC, "claude-sonnet-4-20250514")).toBe(true);
    expect(registry.isModelEligibleForBatch(ProviderId.ANTHROPIC, "claude-opus-4-20250514")).toBe(true);
    expect(registry.isModelEligibleForBatch(ProviderId.ANTHROPIC, "gpt-4o")).toBe(false);
  });

  test("retrieves feature definitions", () => {
    const advisor = registry.getFeature(ProviderId.ANTHROPIC, "advisor");
    expect(advisor).toBeDefined();
    expect(advisor!.status).toBe(FeatureStatus.BETA);
    expect(advisor!.betaHeader).toBe("anthropic-beta");
  });

  test("OpenAI is OpenAI-compatible", () => {
    const cap = registry.getProvider(ProviderId.OPENAI);
    expect(cap!.openaiCompatible).toBe(true);
  });

  test("Groq is OpenAI-compatible", () => {
    const cap = registry.getProvider(ProviderId.GROQ);
    expect(cap!.openaiCompatible).toBe(true);
  });

  test("Bedrock uses AWS credentials", () => {
    const cap = registry.getProvider(ProviderId.BEDROCK);
    expect(cap!.authModes).toContain("aws_credentials");
  });

  test("unknown provider returns undefined", () => {
    expect(registry.getProvider("unknown" as any)).toBeUndefined();
  });
});
