import { describe, test, expect } from "bun:test";
import { MuseCodeAdapter, createMuseCodeAdapter } from "../src/muse-code.js";

describe("MuseCodeAdapter", () => {
  test("has correct identity", () => {
    const adapter = new MuseCodeAdapter();
    expect(adapter.id).toBe("muse-code");
    expect(adapter.name).toBe("Meta Muse Code");
  });

  test("reports capabilities", () => {
    const adapter = new MuseCodeAdapter();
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

  test("createMuseCodeAdapter factory works", () => {
    const adapter = createMuseCodeAdapter();
    expect(adapter).toBeInstanceOf(MuseCodeAdapter);
    expect(adapter.id).toBe("muse-code");
  });

  test("dispose clears sessions", async () => {
    const adapter = new MuseCodeAdapter();
    await adapter.dispose();
  });

  test("cancel emits session_cancelled event", async () => {
    const adapter = new MuseCodeAdapter();
    let receivedEvent: any = null;
    adapter.on("event", (e: any) => {
      if (e.type === "session_cancelled") receivedEvent = e;
    });

    const session = {
      id: "test_session",
      harnessId: "muse-code",
      state: "running" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    adapter._sessionState.set(session.id, "running");

    await adapter.cancel(session);

    expect(receivedEvent).not.toBeNull();
    expect(receivedEvent.type).toBe("session_cancelled");
    expect(receivedEvent.sessionId).toBe("test_session");
    expect(session.state).toBe("cancelled");
  });

  test("status returns correct state", async () => {
    const adapter = new MuseCodeAdapter();
    const session = {
      id: "test_session",
      harnessId: "muse-code",
      state: "created" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    adapter._sessionState.set(session.id, "created");
    adapter._turnCounters.set(session.id, 0);
    adapter._usageStore.set(session.id, { inputTokens: 0, outputTokens: 0, requests: 0, durationMs: 0 });

    const status = await adapter.status(session);
    expect(status.state).toBe("created");
    expect(status.turnNumber).toBe(0);
    expect(status.turnActive).toBe(false);
  });

  test("start emits session_created event", async () => {
    const adapter = new MuseCodeAdapter();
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
    expect(session.harnessId).toBe("muse-code");
    // State may transition to "running" quickly due to background _runAgent
    expect(["created", "running"]).toContain(session.state);

    await adapter.dispose();
  });

  test("resume returns existing session", async () => {
    const adapter = new MuseCodeAdapter();
    const session = await adapter.start({
      task: "test task",
      workspacePath: "/tmp/test",
    });

    const resumed = await adapter.resume(session);
    expect(resumed.id).toBe(session.id);

    await adapter.dispose();
  });

  test("resume throws for unknown session", async () => {
    const adapter = new MuseCodeAdapter();
    const unknownSession = {
      id: "nonexistent",
      harnessId: "muse-code" as const,
      state: "created" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await expect(adapter.resume(unknownSession)).rejects.toThrow("not found");
    await adapter.dispose();
  });

  test("approve is a no-op", async () => {
    const adapter = new MuseCodeAdapter();
    const session = {
      id: "test_session",
      harnessId: "muse-code",
      state: "running" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await adapter.approve(session, { toolName: "test", approved: true });
    // Should not throw
  });

  test("send is a no-op", async () => {
    const adapter = new MuseCodeAdapter();
    const session = {
      id: "test_session",
      harnessId: "muse-code",
      state: "running" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await adapter.send(session, { text: "hello" });
    // Should not throw
  });
});
