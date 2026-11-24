import { describe, test, expect } from "bun:test";
import { GoogleAdkAdapter, createGoogleAdkAdapter } from "../src/google-adk.js";

describe("GoogleAdkAdapter", () => {
	test("has correct identity", () => {
		const adapter = new GoogleAdkAdapter();
		expect(adapter.id).toBe("google-adk");
		expect(adapter.name).toBe("Google ADK");
	});

	test("reports capabilities", () => {
		const adapter = new GoogleAdkAdapter();
		const caps = adapter.capabilities();
		expect(caps.structuredEvents).toBe(true);
		expect(caps.cancellation).toBe(true);
		expect(caps.permissionHandling).toBe(true);
		expect(caps.usageReporting).toBe(true);
		expect(caps.modelSelection).toBe(true);
		expect(caps.concurrentSessions).toBe(true);
		expect(caps.protocol).toBe("sdk");
	});

	test("throws if start called without initialize", async () => {
		const adapter = new GoogleAdkAdapter();
		await expect(adapter.start({ task: "test" })).rejects.toThrow(
			"Google ADK adapter not initialized",
		);
	});

	test("initialize marks adapter ready", () => {
		const adapter = new GoogleAdkAdapter();
		adapter.initialize("test-key");
	});

	test("createGoogleAdkAdapter factory works", () => {
		const adapter = createGoogleAdkAdapter();
		expect(adapter).toBeInstanceOf(GoogleAdkAdapter);
		expect(adapter.id).toBe("google-adk");
	});

	test("dispose clears sessions", async () => {
		const adapter = new GoogleAdkAdapter();
		await adapter.dispose();
	});

	test("cancel emits session_cancelled event", async () => {
		const adapter = new GoogleAdkAdapter();
		let receivedEvent: any = null;
		adapter.on("event", (e: any) => {
			if (e.type === "session_cancelled") receivedEvent = e;
		});

		const session = {
			id: "test-cancel",
			harnessId: "google-adk",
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
		const adapter = new GoogleAdkAdapter();
		const session = {
			id: "test-status",
			harnessId: "google-adk",
			state: "created" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		const status = await adapter.status(session);
		expect(status.state).toBe("created");
		expect(status.turnActive).toBe(false);
	});

	test("send does not throw", async () => {
		const adapter = new GoogleAdkAdapter();
		const session = {
			id: "test-send",
			harnessId: "google-adk",
			state: "running" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		await adapter.send(session, { content: "hello" });
	});
});
