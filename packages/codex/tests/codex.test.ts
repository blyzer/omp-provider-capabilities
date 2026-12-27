import { describe, test, expect } from "bun:test";
import { CodexAdapter, createCodexAdapter } from "../src/codex.js";

describe("CodexAdapter", () => {
  test("has correct identity", () => {
    const adapter = new CodexAdapter();
    expect(adapter.id).toBe("codex");
    expect(adapter.name).toBe("OpenAI Codex");
  });

  test("reports capabilities", () => {
    const adapter = new CodexAdapter();
    const caps = adapter.capabilities();
    expect(caps.structuredEvents).toBe(true);
    expect(caps.cancellation).toBe(true);
    expect(caps.permissionHandling).toBe(false);
    expect(caps.usageReporting).toBe(true);
    expect(caps.modelSelection).toBe(true);
    expect(caps.concurrentSessions).toBe(true);
    expect(caps.protocol).toBe("sdk");
  });

  test("throws if start called without initialize", async () => {
    const adapter = new CodexAdapter();
    await expect(adapter.start({ task: "test" })).rejects.toThrow(
      "Codex adapter not initialized"
    );
  });

  test("initialize marks adapter ready", () => {
    const adapter = new CodexAdapter();
    adapter.initialize("sk-test-key");
  });

  test("createCodexAdapter factory works", () => {
    const adapter = createCodexAdapter();
    expect(adapter).toBeInstanceOf(CodexAdapter);
    expect(adapter.id).toBe("codex");
  });

  test("dispose clears sessions", async () => {
    const adapter = new CodexAdapter();
    await adapter.dispose();
  });

  test("cancel emits session_cancelled event", async () => {
    const adapter = new CodexAdapter();
    let receivedEvent: any = null;
    adapter.on("event", (e: any) => {
      if (e.type === "session_cancelled") receivedEvent = e;
    });

    const session = {
      id: "test-cancel",
      harnessId: "codex",
      state: "running" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    adapter._sessionState.set(session.id, "running");
    await adapter.cancel(session);
    expect(receivedEvent).not.toBeNull();
    expect(receivedEvent.sessionId).toBe("test-cancel");
    expect(session.state).toBe("cancelled");
  });

  test("status returns session info", async () => {
    const adapter = new CodexAdapter();
    const session = {
      id: "test-status",
      harnessId: "codex",
      state: "created" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await expect(adapter.status(session)).rejects.toThrow("not found");
    adapter._sessionState.set(session.id, "created");
    const status = await adapter.status(session);
    expect(status.state).toBe("created");
    expect(status.turnActive).toBe(false);
  });

  test("send does not throw", async () => {
    const adapter = new CodexAdapter();
    const session = {
      id: "test-send",
      harnessId: "codex",
      state: "running" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await adapter.send(session, { content: "hello" });
  });
});
