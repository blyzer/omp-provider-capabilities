import { describe, test, expect } from "bun:test";
import { CopilotAdapter, createCopilotAdapter } from "../src/copilot.js";

describe("CopilotAdapter", () => {
  test("has correct identity", () => {
    const adapter = new CopilotAdapter();
    expect(adapter.id).toBe("copilot");
    expect(adapter.name).toBe("GitHub Copilot");
  });

  test("reports capabilities", () => {
    const adapter = new CopilotAdapter();
    const caps = adapter.capabilities();
    expect(caps.structuredEvents).toBe(true);
    expect(caps.cancellation).toBe(true);
    expect(caps.permissionHandling).toBe(true);
    expect(caps.usageReporting).toBe(false);
    expect(caps.concurrentSessions).toBe(true);
    expect(caps.protocol).toBe("sdk");
  });

  test("createCopilotAdapter factory works", () => {
    const adapter = createCopilotAdapter();
    expect(adapter).toBeInstanceOf(CopilotAdapter);
    expect(adapter.id).toBe("copilot");
  });

  test("dispose clears sessions", async () => {
    const adapter = new CopilotAdapter();
    await adapter.dispose();
  });

  test("cancel emits session_cancelled event", async () => {
    const adapter = new CopilotAdapter();
    let receivedEvent: any = null;
    adapter.on("event", (e: any) => {
      if (e.type === "session_cancelled") receivedEvent = e;
    });

    // Create a mock session
    const session = {
      id: "test_session",
      harnessId: "copilot",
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
    const adapter = new CopilotAdapter();
    const session = {
      id: "test_session",
      harnessId: "copilot",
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

  test("start creates session and emits session_created", async () => {
    const adapter = new CopilotAdapter();
    let receivedEvent: any = null;
    adapter.on("event", (e: any) => {
      if (e.type === "session_created") receivedEvent = e;
    });

    // This will fail because SDK is not installed, but session_created should still be emitted
    try {
      await adapter.start({ task: "test task" });
    } catch {
      // Expected to fail without SDK
    }

    expect(receivedEvent).not.toBeNull();
    expect(receivedEvent.type).toBe("session_created");
    expect(receivedEvent.session.harnessId).toBe("copilot");
  });

  test("send is a no-op", async () => {
    const adapter = new CopilotAdapter();
    await adapter.send(
      {
        id: "test",
        harnessId: "copilot",
        state: "running",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      { text: "hello" }
    );
    // Should not throw
  });

  test("approve rejects a request that is not waiting", async () => {
    const adapter = new CopilotAdapter();
    const session = { id: "test", harnessId: "x", state: "running" as const, createdAt: "", updatedAt: "" };
    const error = await adapter.approve(session, { requestId: "nope", approved: true }).catch((e) => e);
    expect(error.message).toContain("not waiting");
  });
});
