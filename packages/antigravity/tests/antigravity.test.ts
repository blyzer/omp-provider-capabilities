import { describe, test, expect } from "bun:test";
import { AntigravityAdapter, createAntigravityAdapter } from "../src/antigravity.js";

describe("AntigravityAdapter", () => {
  test("has correct identity", () => {
    const adapter = new AntigravityAdapter();
    expect(adapter.id).toBe("antigravity");
    expect(adapter.name).toBe("Google Antigravity");
  });

  test("reports capabilities", () => {
    const adapter = new AntigravityAdapter();
    const caps = adapter.capabilities();
    expect(caps.structuredEvents).toBe(true);
    expect(caps.cancellation).toBe(true);
    expect(caps.permissionHandling).toBe(true);
    expect(caps.usageReporting).toBe(true);
    expect(caps.modelSelection).toBe(true);
    expect(caps.concurrentSessions).toBe(true);
    expect(caps.protocol).toBe("acp");
  });

  test("throws if start called without initialize", async () => {
    const adapter = new AntigravityAdapter();
    await expect(adapter.start({ task: "test" })).rejects.toThrow(
      "Antigravity adapter not initialized"
    );
  });

  test("initialize sets API key", () => {
    const adapter = new AntigravityAdapter();
    adapter.initialize("sk-test-key");
  });

  test("createAntigravityAdapter factory works", () => {
    const adapter = createAntigravityAdapter();
    expect(adapter).toBeInstanceOf(AntigravityAdapter);
    expect(adapter.id).toBe("antigravity");
  });

  test("dispose clears sessions", async () => {
    const adapter = new AntigravityAdapter();
    await adapter.dispose();
  });

  test("cancel emits session_cancelled event", async () => {
    const adapter = new AntigravityAdapter();
    let receivedEvent: any = null;
    adapter.on("event", (e: any) => {
      if (e.type === "session_cancelled") receivedEvent = e;
    });

    const session = {
      id: "test-cancel",
      harnessId: "antigravity",
      state: "running" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await adapter.cancel(session);
    expect(receivedEvent).not.toBeNull();
    expect(receivedEvent.sessionId).toBe("test-cancel");
    expect(session.state).toBe("cancelled");
  });

  test("status returns session info", async () => {
    const adapter = new AntigravityAdapter();
    const session = {
      id: "test-status",
      harnessId: "antigravity",
      state: "created" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const status = await adapter.status(session);
    expect(status.state).toBe("created");
    expect(status.turnActive).toBe(false);
  });

  test("send does not throw", async () => {
    const adapter = new AntigravityAdapter();
    const session = {
      id: "test-send",
      harnessId: "antigravity",
      state: "running" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await adapter.send(session, { content: "hello" });
  });
});
