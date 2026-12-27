/**
 * Tests for Claude Code harness adapter.
 *
 * Tests verify the adapter interface, capabilities, and error handling
 * without requiring the actual SDK or API credentials.
 */

import { expect, test } from "bun:test";
import { ClaudeCodeAdapter, createClaudeCodeAdapter } from "../src/claude-code.js";

test("ClaudeCodeAdapter > has correct identity", () => {
  const adapter = new ClaudeCodeAdapter();
  expect(adapter.id).toBe("claude-code");
  expect(adapter.name).toBe("Claude Code");
});

test("ClaudeCodeAdapter > reports correct capabilities", () => {
  const adapter = new ClaudeCodeAdapter();
  const caps = adapter.capabilities();

  expect(caps.structuredEvents).toBe(true);
  expect(caps.cancellation).toBe(true);
  expect(caps.permissionHandling).toBe(false);
  expect(caps.usageReporting).toBe(true);
  expect(caps.modelSelection).toBe(true);
  expect(caps.workspaceIsolation).toBe(false);
  expect(caps.concurrentSessions).toBe(true);
  expect(caps.protocol).toBe("sdk");
  expect(caps.persistentSessions).toBe(false);
  expect(caps.liveSteering).toBe(false);
  expect(caps.resumption).toBe(false);
});

test("ClaudeCodeAdapter > throws on start without initialization", async () => {
  const adapter = new ClaudeCodeAdapter();
  await expect(
    adapter.start({ task: "test" }),
  ).rejects.toThrow("not initialized");
});

test("ClaudeCodeAdapter > throws on start without SDK", async () => {
  const adapter = new ClaudeCodeAdapter();
  // Simulate initialized but SDK not available
  (adapter as any)._apiKey = "test-key";
  (adapter as any)._sdkAvailable = false;

  await expect(
    adapter.start({ task: "test" }),
  ).rejects.toThrow("not installed");
});

test("ClaudeCodeAdapter > send throws mid-turn input error", async () => {
  const adapter = new ClaudeCodeAdapter();
  await expect(
    adapter.send(
      { id: "test", harnessId: "claude-code", state: "running", createdAt: "", updatedAt: "" },
      { content: "follow up" },
    ),
  ).rejects.toThrow("Mid-turn input not supported");
});

test("ClaudeCodeAdapter > status throws for unknown session", async () => {
  const adapter = new ClaudeCodeAdapter();
  await expect(
    adapter.status({
      id: "nonexistent",
      harnessId: "claude-code",
      state: "created",
      createdAt: "",
      updatedAt: "",
    }),
  ).rejects.toThrow("not found");
});

test("createClaudeCodeAdapter > creates adapter with correct identity", () => {
  const adapter = createClaudeCodeAdapter();
  expect(adapter.id).toBe("claude-code");
  expect(adapter.name).toBe("Claude Code");
});

test("createClaudeCodeAdapter > initializes with API key from env", () => {
  const prev = process.env.ANTHROPIC_API_KEY;
  process.env.ANTHROPIC_API_KEY = "test-key-from-env";
  try {
    const adapter = createClaudeCodeAdapter();
    expect((adapter as any)._apiKey).toBe("test-key-from-env");
  } finally {
    process.env.ANTHROPIC_API_KEY = prev;
  }
});

test("createClaudeCodeAdapter > prefers explicit API key over env", () => {
  const prev = process.env.ANTHROPIC_API_KEY;
  process.env.ANTHROPIC_API_KEY = "env-key";
  try {
    const adapter = createClaudeCodeAdapter("explicit-key");
    expect((adapter as any)._apiKey).toBe("explicit-key");
  } finally {
    process.env.ANTHROPIC_API_KEY = prev;
  }
});

test("ClaudeCodeAdapter > dispose cancels running sessions", async () => {
  const adapter = new ClaudeCodeAdapter();
  // Add a fake running session
  (adapter as any)._sessions.set("test-session", {
    id: "test-session",
    harnessId: "claude-code",
    state: "running",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  await adapter.dispose();
  expect((adapter as any)._sessions.size).toBe(0);
});

test("ClaudeCodeAdapter > dispose clears all internal maps", async () => {
  const adapter = new ClaudeCodeAdapter();
  (adapter as any)._turnCounters.set("test", 1);
  (adapter as any)._usageStore.set("test", {
    inputTokens: 100,
    outputTokens: 50,
    requests: 1,
    durationMs: 1000,
  });

  await adapter.dispose();
  expect((adapter as any)._turnCounters.size).toBe(0);
  expect((adapter as any)._usageStore.size).toBe(0);
});
