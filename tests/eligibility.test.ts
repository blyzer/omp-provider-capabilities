/**
 * Tests for batch eligibility evaluator.
 */

import { CapabilityRegistry, ProviderId } from "../src/providers/capabilities.js";
import { BatchEligibility } from "../src/batch/eligibility.js";
import { BatchRequest } from "../src/batch/state-machine.js";

describe("BatchEligibility", () => {
  let registry: CapabilityRegistry;
  let eligibility: BatchEligibility;

  beforeEach(() => {
    registry = new CapabilityRegistry();
    eligibility = new BatchEligibility(registry);
  });

  test("rejects unsupported provider", () => {
    const result = eligibility.evaluate(ProviderId.GROQ, [
      { id: "1", model: "llama-3.1-8b", messages: [{ role: "user", content: "hi" }] },
    ]);
    expect(result.eligible).toBe(false);
    expect(result.reasons.some((r) => r.includes("does not support batch"))).toBe(true);
  });

  test("rejects empty requests", () => {
    const result = eligibility.evaluate(ProviderId.ANTHROPIC, []);
    expect(result.eligible).toBe(false);
    expect(result.reasons).toContain("No requests provided");
  });

  test("accepts valid Anthropic batch", () => {
    const requests: BatchRequest[] = [
      { id: "1", model: "claude-sonnet-4-20250514", messages: [{ role: "user", content: "hi" }] },
    ];
    const result = eligibility.evaluate(ProviderId.ANTHROPIC, requests);
    expect(result.eligible).toBe(true);
  });

  test("rejects ineligible model", () => {
    const requests: BatchRequest[] = [
      { id: "1", model: "gpt-4o", messages: [{ role: "user", content: "hi" }] },
    ];
    const result = eligibility.evaluate(ProviderId.ANTHROPIC, requests);
    expect(result.eligible).toBe(false);
    expect(result.reasons.some((r) => r.includes("not eligible"))).toBe(true);
  });

  test("rejects request with no messages", () => {
    const requests: BatchRequest[] = [{ id: "1", model: "claude-sonnet-4-20250514", messages: [] }];
    const result = eligibility.evaluate(ProviderId.ANTHROPIC, requests);
    expect(result.eligible).toBe(false);
  });

  test("warns on tight deadline", () => {
    const requests: BatchRequest[] = [
      { id: "1", model: "claude-sonnet-4-20250514", messages: [{ role: "user", content: "hi" }] },
    ];
    const result = eligibility.evaluate(ProviderId.ANTHROPIC, requests, {
      deadline: Date.now() + 1800000, // 30 min
    });
    expect(result.warnings.some((w) => w.includes("Deadline"))).toBe(true);
  });

  test("warns on budget exceeded", () => {
    const requests: BatchRequest[] = Array.from({ length: 200 }, (_, i) => ({
      id: `req-${i}`,
      model: "claude-sonnet-4-20250514",
      messages: [{ role: "user", content: "hi" }],
    }));
    const result = eligibility.evaluate(ProviderId.ANTHROPIC, requests, {
      maxExpectedCost: 1,
    });
    expect(result.warnings.some((w) => w.includes("cost"))).toBe(true);
  });

  test("isRequestBatchable rejects tool messages", () => {
    const request: BatchRequest = {
      id: "1",
      model: "claude-sonnet-4-20250514",
      messages: [{ role: "tool", content: "result" }],
    };
    expect(eligibility.isRequestBatchable(request)).toBe(false);
  });

  test("isRequestBatchable accepts valid request", () => {
    const request: BatchRequest = {
      id: "1",
      model: "claude-sonnet-4-20250514",
      messages: [{ role: "user", content: "hi" }],
    };
    expect(eligibility.isRequestBatchable(request)).toBe(true);
  });
});
