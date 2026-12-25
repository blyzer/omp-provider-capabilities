/** The event log every adapter shares, and the adapter behind the ACP harnesses. */
import { afterEach, describe, expect, test } from "bun:test";
import { join } from "node:path";
import { AcpHarnessAdapter, type AcpHarnessOptions, type HarnessEvent, type HarnessSession } from "../src";

const AGENT = join(import.meta.dir, "protocol/mock-acp-agent.mjs");
const adapters: AcpHarnessAdapter[] = [];

function create(options?: AcpHarnessOptions, command = "node", args = [AGENT]) {
	const adapter = new AcpHarnessAdapter({ id: "mock", name: "Mock", command, args, prefix: "mock" }, options);
	adapters.push(adapter);
	return adapter;
}

async function read(adapter: AcpHarnessAdapter, session: HarnessSession): Promise<HarnessEvent[]> {
	const events: HarnessEvent[] = [];
	for await (const event of adapter.events(session)) events.push(event);
	return events;
}

const types = (events: HarnessEvent[]) => events.map((e) => e.type);

afterEach(async () => {
	for (const adapter of adapters.splice(0)) await adapter.dispose();
});

describe("events()", () => {
	test("ends, replays for a late reader, and leaves timers running", async () => {
		const adapter = create();
		let ticks = 0;
		const timer = setInterval(() => ticks++, 5);
		const session = await adapter.start({ task: "slow" });
		const [first, second] = await Promise.all([read(adapter, session), read(adapter, session)]);
		clearInterval(timer);
		expect(ticks).toBeGreaterThan(10);
		expect(types(first)).toEqual(["session_created", "turn_started", "message", "message", "turn_completed"]);
		expect(second).toEqual(first);
		expect(await read(adapter, session)).toEqual(first);
	});

	test("a reader that is still waiting ends on cancel and on dispose", async () => {
		const adapter = create();
		const cancelled = await adapter.start({ task: "hang" });
		const reading = read(adapter, cancelled);
		await adapter.cancel(cancelled);
		expect(types(await reading).at(-1)).toBe("session_cancelled");

		const session = await adapter.start({ task: "hang" });
		const open = read(adapter, session);
		await adapter.dispose();
		expect(types(await open)).not.toContain("turn_completed");
	});

	test("rejects an unknown session", async () => {
		await expect(read(create(), { id: "nope" } as HarnessSession)).rejects.toThrow("not found");
	});

	test("covers follow-up turns", async () => {
		const adapter = create();
		const session = await adapter.start({ task: "one" });
		await read(adapter, session);
		await adapter.send(session, { content: "two" });
		const events = await read(adapter, session);
		expect(types(events).filter((t) => t === "turn_completed")).toHaveLength(2);
		expect(await adapter.status(session)).toMatchObject({ output: "two (small)", turnNumber: 2, state: "completed" });
	});

	test("keeps the latest 50 finished sessions", async () => {
		const adapter = create();
		const session = (n: number) => ({ id: `s${n}` }) as HarnessSession;
		for (let n = 0; n < 60; n++) {
			adapter.emit("event", { type: "session_created", sessionId: `s${n}`, timestamp: "" });
			adapter.emit("event", { type: "turn_completed", sessionId: `s${n}`, timestamp: "" });
		}
		await expect(read(adapter, session(9))).rejects.toThrow("not found");
		expect(await read(adapter, session(10))).toHaveLength(2);
	});
});

describe("AcpHarnessAdapter", () => {
	test("returns the last message as the answer, and the tokens", async () => {
		const adapter = create();
		const session = await adapter.start({ task: "tools" });
		const events = await read(adapter, session);
		expect(await adapter.status(session)).toMatchObject({
			state: "completed",
			turnActive: false,
			output: "The answer is 42 — ✅.",
			usage: { inputTokens: 7, outputTokens: 3, requests: 1 },
		});
		expect(events.find((e) => e.type === "tool_requested")).toMatchObject({ toolExecutionId: "t1", toolName: "Read file", parameters: { path: "a.ts" } });
		expect(events.find((e) => e.type === "tool_completed")).toMatchObject({ toolExecutionId: "t1", toolName: "Read file", success: true });
	});

	test("separates messages by id and ignores other sessions", async () => {
		const adapter = create();
		const session = await adapter.start({ task: "messages" });
		await read(adapter, session);
		expect((await adapter.status(session)).output).toBe("second");
	});

	test("start() returns while the agent works", async () => {
		const adapter = create();
		const session = await adapter.start({ task: "hang" });
		expect(await adapter.status(session)).toMatchObject({ state: "running", turnActive: true });
		await expect(adapter.send(session, { content: "x" })).rejects.toThrow("still working");
	});

	test("a cut-off answer is an error that keeps the text", async () => {
		const adapter = create();
		const session = await adapter.start({ task: "cut" });
		await read(adapter, session);
		expect(await adapter.status(session)).toMatchObject({ state: "failed", output: "Half an ans", error: "The agent stopped early: max_tokens" });
	});

	test("a crash reports the exit code and stderr", async () => {
		const adapter = create();
		const session = await adapter.start({ task: "crash" });
		expect(types(await read(adapter, session)).at(-1)).toBe("turn_failed");
		expect((await adapter.status(session)).error).toBe("node exited with code 3: out of memory");
	});

	test("a missing command and a missing login are clear errors", async () => {
		await expect(create({}, "no-such-agent", []).start({ task: "x" })).rejects.toThrow('could not run "no-such-agent"');
		await expect(create().start({ task: "x", env: { MOCK_ACP_AUTH: "1" } })).rejects.toThrow("Mock needs you to sign in");
	});

	test("waits for approve(), and lists the request in status()", async () => {
		const adapter = create();
		const session = await adapter.start({ task: "permission" });
		for await (const event of adapter.events(session)) {
			if (event.type !== "permission_requested") continue;
			const [request] = (await adapter.status(session)).pendingApprovals!;
			expect(request.description).toBe("rm -rf build");
			await adapter.approve(session, { requestId: request.id, approved: true });
		}
		const status = await adapter.status(session);
		expect(status.output).toContain('"optionId":"yes"');
		expect(status.pendingApprovals).toBeUndefined();
	});

	test("unattended: declines, reports it, and stops the process", async () => {
		const adapter = create({ unattended: true });
		const session = await adapter.start({ task: "permission" });
		await read(adapter, session);
		const status = await adapter.status(session);
		expect(status.output).toContain('"optionId":"no"');
		expect(status.declinedPermissions).toEqual(["rm -rf build"]);
		for (let i = 0; i < 100 && alive(session.processId!); i++) await Bun.sleep(20);
		expect(alive(session.processId!)).toBe(false);
	});

	test("cancel stops the process, and does not touch a finished session", async () => {
		const adapter = create();
		const running = await adapter.start({ task: "hang" });
		await adapter.cancel({ id: running.id } as HarnessSession);
		expect((await adapter.status(running)).state).toBe("cancelled");
		for (let i = 0; i < 100 && alive(running.processId!); i++) await Bun.sleep(20);
		expect(alive(running.processId!)).toBe(false);

		const done = await adapter.start({ task: "hi" });
		await read(adapter, done);
		await adapter.cancel(done);
		expect(await adapter.status(done)).toMatchObject({ state: "completed", output: "hi (small)" });
		await expect(adapter.cancel({ id: "nope" } as HarnessSession)).rejects.toThrow("not found");
	});

	test("resume does not mistake the replayed history for an answer", async () => {
		const session = { id: "s", harnessId: "mock", remoteId: "remote-1", state: "completed", createdAt: "", updatedAt: "" } as HarnessSession;
		process.env.MOCK_ACP_LOAD = "1";
		const adapter = create();
		const resumed = await adapter.resume(session).finally(() => delete process.env.MOCK_ACP_LOAD);
		expect((await adapter.status(resumed)).output).toBeUndefined();
		await adapter.send(resumed, { content: "again" });
		await read(adapter, resumed);
		expect((await adapter.status(resumed)).output).toBe("again (small)");
	});
});

function alive(pid: number): boolean {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
}
