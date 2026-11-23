import { describe, test, expect } from "bun:test";
import { GrokBuildAdapter, createGrokBuildAdapter } from "../../src/adapter/grok-build.js";

describe("GrokBuildAdapter", () => {
  test("has correct identity", () => {
    const adapter = new GrokBuildAdapter();
    expect(adapter.id).toBe("grok-build");
    expect(adapter.name).toBe("Grok Build");
  });

  test("reports capabilities", () => {
    const adapter = new GrokBuildAdapter();
    const caps = adapter.capabilities();
    expect(caps.persistentSessions).toBe(true);
    expect(caps.liveSteering).toBe(true);
    expect(caps.structuredEvents).toBe(true);
    expect(caps.cancellation).toBe(true);
    expect(caps.resumption).toBe(true);
    expect(caps.permissionHandling).toBe(true);
    expect(caps.usageReporting).toBe(true);
    expect(caps.modelSelection).toBe(true);
    expect(caps.workspaceIsolation).toBe(true);
    expect(caps.concurrentSessions).toBe(true);
    expect(caps.protocol).toBe("acp");
  });

  test("createGrokBuildAdapter factory works", () => {
    const adapter = createGrokBuildAdapter();
    expect(adapter).toBeInstanceOf(GrokBuildAdapter);
    expect(adapter.id).toBe("grok-build");
  });

  test("dispose clears sessions", async () => {
    const adapter = new GrokBuildAdapter();
    await adapter.dispose();
  });

  test("cancel emits session_cancelled event", async () => {
    const adapter = new GrokBuildAdapter();
    let receivedEvent: any = null;
    adapter.on("event", (e: any) => {
      if (e.type === "session_cancelled") receivedEvent = e;
    });

    const session = {
      id: "test_session",
      harnessId: "grok-build",
      state: "running" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    adapter._sessionState.set(session.id, "running");

    await adapter.cancel(session);

    expect(receivedEvent).not.toBeNull();
    expect(receivedEvent.type).toBe("session_cancelled");
    expect(receivedEvent.sessionId).toBe("test_session");
  });

  test("status returns correct state", async () => {
    const adapter = new GrokBuildAdapter();
    const session = {
      id: "test_session",
      harnessId: "grok-build",
      state: "running" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    adapter._sessionState.set(session.id, "running");
    adapter._turnCounters.set(session.id, 3);
    adapter._usageStore.set(session.id, { inputTokens: 100, outputTokens: 200, requests: 1, durationMs: 5000 });

    const status = await adapter.status(session);
    expect(status.state).toBe("running");
    expect(status.turnNumber).toBe(3);
    expect(status.turnActive).toBe(true);
    expect(status.usage).toEqual({ inputTokens: 100, outputTokens: 200, requests: 1, durationMs: 5000 });
  });

  test("approve is a no-op without ACP client", async () => {
    const adapter = new GrokBuildAdapter();
    const session = {
      id: "test_session",
      harnessId: "grok-build",
      state: "running" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Should not throw when there's no ACP client
    await adapter.approve(session, { requestId: "perm_1", approved: true });
  });

  test("send throws without ACP client", async () => {
    const adapter = new GrokBuildAdapter();
    const session = {
      id: "test_session",
      harnessId: "grok-build",
      state: "running" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await expect(adapter.send(session, { content: "test" })).rejects.toThrow("No ACP client");
  });

  test("resume throws without remoteId", async () => {
    const adapter = new GrokBuildAdapter();
    const session = {
      id: "test_session",
      harnessId: "grok-build",
      state: "completed" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await expect(adapter.resume(session)).rejects.toThrow("no remote ID");
  });
});
