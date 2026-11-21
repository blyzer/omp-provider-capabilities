/**
 * Tests for credential resolver.
 */

import { CredentialResolver } from "../src/credentials/resolver.js";

describe("CredentialResolver", () => {
  let resolver: CredentialResolver;

  beforeEach(() => {
    resolver = new CredentialResolver();
  });

  test("maps Anthropic env var", () => {
    expect(resolver.getEnvVarForProvider("anthropic")).toBe("ANTHROPIC_API_KEY");
  });

  test("maps OpenAI env var", () => {
    expect(resolver.getEnvVarForProvider("openai")).toBe("OPENAI_API_KEY");
  });

  test("maps Gemini env var", () => {
    expect(resolver.getEnvVarForProvider("gemini")).toBe("GOOGLE_API_KEY");
  });

  test("returns undefined for unknown provider", () => {
    expect(resolver.getEnvVarForProvider("unknown")).toBeUndefined();
  });

  test("resolves from environment variable", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    const cred = await resolver.resolveForProvider("anthropic");
    expect(cred).not.toBeNull();
    expect(cred!.hasKey).toBe(true);
    expect(cred!.isOAuth).toBe(false);
    expect(cred!.source).toContain("ANTHROPIC_API_KEY");
    delete process.env.ANTHROPIC_API_KEY;
  });

  test("OAuth credential is not batch eligible", () => {
    const cred = { provider: "anthropic", source: "oauth", hasKey: false, isOAuth: true, eligibleForInteractive: true, eligibleForBatch: false, eligibleForDirectHttp: false };
    expect(resolver.isBatchEligible(cred)).toBe(false);
  });

  test("API key credential is batch eligible", () => {
    const cred = { provider: "anthropic", source: "env", hasKey: true, isOAuth: false, eligibleForInteractive: true, eligibleForBatch: true, eligibleForDirectHttp: true };
    expect(resolver.isBatchEligible(cred)).toBe(true);
  });

  test("null credential is not batch eligible", () => {
    expect(resolver.isBatchEligible(null)).toBe(false);
  });

  test("describeSource never leaks secrets", () => {
    const cred = { provider: "anthropic", source: "env:ANTHROPIC_API_KEY", hasKey: true, isOAuth: false, eligibleForInteractive: true, eligibleForBatch: true, eligibleForDirectHttp: true };
    const desc = resolver.describeSource(cred);
    expect(desc).not.toContain("sk-");
    expect(desc).not.toContain("test-key");
  });

  test("describeSource handles OAuth", () => {
    const cred = { provider: "anthropic", source: "oauth", hasKey: false, isOAuth: true, eligibleForInteractive: true, eligibleForBatch: false, eligibleForDirectHttp: false };
    const desc = resolver.describeSource(cred);
    expect(desc).toContain("not eligible for batch API");
  });

  test("direct HTTP eligibility check", () => {
    const credWithKey = { provider: "anthropic", source: "env:ANTHROPIC_API_KEY", hasKey: true, isOAuth: false, eligibleForInteractive: true, eligibleForBatch: true, eligibleForDirectHttp: true };
    const credOAuth = { provider: "anthropic", source: "oauth", hasKey: false, isOAuth: true, eligibleForInteractive: true, eligibleForBatch: false, eligibleForDirectHttp: false };
    expect(resolver.isDirectHttpEligible(credWithKey)).toBe(true);
    expect(resolver.isDirectHttpEligible(credOAuth)).toBe(false);
    expect(resolver.isDirectHttpEligible(null)).toBe(false);
  });

  test("interactive eligibility check", () => {
    const credWithKey = { provider: "anthropic", source: "env:ANTHROPIC_API_KEY", hasKey: true, isOAuth: false, eligibleForInteractive: true, eligibleForBatch: true, eligibleForDirectHttp: true };
    const credOAuth = { provider: "anthropic", source: "oauth", hasKey: false, isOAuth: true, eligibleForInteractive: true, eligibleForBatch: false, eligibleForDirectHttp: false };
    expect(resolver.isInteractiveEligible(credWithKey)).toBe(true);
    expect(resolver.isInteractiveEligible(credOAuth)).toBe(true);
    expect(resolver.isInteractiveEligible(null)).toBe(false);
  });
});
