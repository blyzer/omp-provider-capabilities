/**
 * Tests for beta features registry.
 */

import { BetaFeatureRegistry } from "@omp-provider-capabilities/core";

describe("BetaFeatureRegistry", () => {
  let registry: BetaFeatureRegistry;

  beforeEach(() => {
    registry = new BetaFeatureRegistry();
  });

  test("registers Advisor feature", () => {
    const advisor = registry.get("anthropic", "advisor");
    expect(advisor).toBeDefined();
    expect(advisor!.betaHeader).toBe("anthropic-beta");
    expect(advisor!.betaHeaderValue).toBe("advisor-tool-2026-03-01");
    expect(advisor!.directHttpSupported).toBe(true);
    expect(advisor!.requiresNativeChange).toBe(false);
    expect(advisor!.description).toContain("Watchdog");
  });

  test("registers Tool Search feature", () => {
    const toolSearch = registry.get("anthropic", "tool_search");
    expect(toolSearch).toBeDefined();
    expect(toolSearch!.directHttpSupported).toBe(true);
    expect(toolSearch!.requiresNativeChange).toBe(false);
  });

  test("features are disabled by default", () => {
    expect(registry.isEnabled("anthropic", "advisor")).toBe(false);
  });

  test("enable and disable feature", () => {
    expect(registry.enable("anthropic", "advisor")).toBe(true);
    expect(registry.isEnabled("anthropic", "advisor")).toBe(true);
    expect(registry.disable("anthropic", "advisor")).toBe(true);
    expect(registry.isEnabled("anthropic", "advisor")).toBe(false);
  });

  test("getAll returns all features", () => {
    const all = registry.getAll();
    expect(all.length).toBe(3);
  });

  test("getAll filtered by provider", () => {
    const anthropic = registry.getAll("anthropic");
    expect(anthropic.length).toBe(3);
    expect(anthropic.every((f) => f.provider === "anthropic")).toBe(true);
  });

  test("getDirectHttpSupported returns all beta features", () => {
    const directHttp = registry.getDirectHttpSupported();
    expect(directHttp.length).toBe(3);
    expect(directHttp.every((f) => f.directHttpSupported)).toBe(true);
  });

  test("getRequiresNativeChange returns empty (all features are directly scriptable)", () => {
    const native = registry.getRequiresNativeChange();
    expect(native.length).toBe(0);
  });

  test("unknown feature returns undefined", () => {
    expect(registry.get("anthropic", "unknown")).toBeUndefined();
  });
});
