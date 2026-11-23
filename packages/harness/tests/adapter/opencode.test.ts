import { describe, test, expect } from "bun:test";
import { OpenCodeAdapter, createOpenCodeAdapter } from "../../src/adapter/opencode.js";

describe("OpenCodeAdapter", () => {
  test("has correct identity", () => {
    const adapter = new OpenCodeAdapter();
    expect(adapter.id).toBe("opencode");
    expect(adapter.name).toBe("OpenCode");
  });

  test("reports capabilities", () => {
    const adapter = new OpenCodeAdapter();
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
    expect(caps.protocol).toBe("sdk");
  });

  test("createOpenCodeAdapter factory works", () => {
    const adapter = createOpenCodeAdapter();
    expect(adapter).toBeInstanceOf(OpenCodeAdapter);
    expect(adapter.id).toBe("opencode");
  });

  test("dispose clears sessions", async () => {
    const adapter = new OpenCodeAdapter();
    await adapter.dispose();
  });

  test("cancel emits session_cancelled event", async () => {
    const adapter = new OpenCodeAdapter();
    let receivedEvent: any = null;
    adapter.on("event", (e: any) => {
      if (e.type === "session_cancelled") receivedEvent = e;
    });

    const session = {
      id: "test_session",
      harnessId: "opencode",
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
    const adapter = new OpenCodeAdapter();
    const session = {
      id: "test_session",
      harnessId: "opencode",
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

  test("start emits session_created event", async () => {
    const adapter = new OpenCodeAdapter();
    let receivedEvent: any = null;
    adapter.on("event", (e: any) => {
      if (e.type === "session_created") receivedEvent = e;
    });

    const session = await adapter.start({
      task: "test task",
      workspacePath: "/tmp/test",
    });

    expect(receivedEvent).not.toBeNull();
    expect(receivedEvent.type).toBe("session_created");
    expect(session.id).toContain("opencode_");
    // State may be "running" because _runAgent starts immediately in the background
    expect(["created", "running"]).toContain(session.state);
  });

  test("approve is a no-op", async () => {
    const adapter = new OpenCodeAdapter();
    await adapter.approve({
      id: "test",
      harnessId: "opencode",
      state: "created",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }, { toolName: "test", approved: true });
  });

  test("send is a no-op", async () => {
    const adapter = new OpenCodeAdapter();
    await adapter.send({
      id: "test",
      harnessId: "opencode",
      state: "created",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }, { text: "hello" });
  });
});
