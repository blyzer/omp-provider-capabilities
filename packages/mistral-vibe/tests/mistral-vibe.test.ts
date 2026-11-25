import { describe, test, expect } from "bun:test";
import { MistralVibeAdapter, createMistralVibeAdapter } from "../src/mistral-vibe.js";

describe("MistralVibeAdapter", () => {
	test("has correct identity", () => {
		const adapter = new MistralVibeAdapter();
		expect(adapter.id).toBe("mistral-vibe");
		expect(adapter.name).toBe("Mistral Vibe");
	});

	test("reports ACP capabilities", () => {
		const caps = new MistralVibeAdapter().capabilities();
		expect(caps.protocol).toBe("acp");
		expect(caps.cancellation).toBe(true);
		expect(caps.resumption).toBe(true);
		expect(caps.permissionHandling).toBe(true);
		expect(caps.persistentSessions).toBe(true);
	});

	test("createMistralVibeAdapter factory works", () => {
		const adapter = createMistralVibeAdapter();
		expect(adapter).toBeInstanceOf(MistralVibeAdapter);
		expect(adapter.id).toBe("mistral-vibe");
	});

	test("dispose clears sessions", async () => {
		await new MistralVibeAdapter().dispose();
	});

	test("cancel emits session_cancelled event", async () => {
		const adapter = new MistralVibeAdapter();
		let received: { type: string; sessionId: string } | null = null;
		adapter.on("event", (e: { type: string; sessionId: string }) => {
			if (e.type === "session_cancelled") received = e;
		});

		const session = {
			id: "test_session",
			harnessId: "mistral-vibe",
			state: "running" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		adapter._sessionState.set(session.id, "running");
		await adapter.cancel(session);

		expect(received).not.toBeNull();
		expect(received!.type).toBe("session_cancelled");
		expect(received!.sessionId).toBe("test_session");
	});

	test("status returns correct state", async () => {
		const adapter = new MistralVibeAdapter();
		const session = {
			id: "test_session",
			harnessId: "mistral-vibe",
			state: "running" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		adapter._sessionState.set(session.id, "running");
		adapter._turnCounters.set(session.id, 2);
		adapter._usageStore.set(session.id, {
			inputTokens: 10,
			outputTokens: 20,
			requests: 1,
			durationMs: 1000,
		});

		const status = await adapter.status(session);
		expect(status.state).toBe("running");
		expect(status.turnNumber).toBe(2);
		expect(status.turnActive).toBe(true);
	});

	test("send throws without ACP client", async () => {
		const adapter = new MistralVibeAdapter();
		const session = {
			id: "test_session",
			harnessId: "mistral-vibe",
			state: "running" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		await expect(adapter.send(session, { content: "test" })).rejects.toThrow("No ACP client");
	});

	test("resume throws without remoteId", async () => {
		const adapter = new MistralVibeAdapter();
		const session = {
			id: "test_session",
			harnessId: "mistral-vibe",
			state: "completed" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		await expect(adapter.resume(session)).rejects.toThrow("no remote ID");
	});

	test("approve is a no-op without ACP client", async () => {
		const adapter = new MistralVibeAdapter();
		const session = {
			id: "test_session",
			harnessId: "mistral-vibe",
			state: "running" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		await adapter.approve(session, { requestId: "perm_1", approved: true });
	});
});
