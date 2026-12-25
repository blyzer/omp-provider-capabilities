/** The event log every adapter shares, and the adapter behind the ACP harnesses. */
import { afterEach, describe, expect, test } from "bun:test";
import { spawn } from "node:child_process";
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

describe("agent processes", () => {
	const gone = async (pid: number, ms = 3000) => {
		for (const end = Date.now() + ms; alive(pid) && Date.now() < end; ) await Bun.sleep(20);
		return !alive(pid);
	};
	const child = (adapter: AcpHarnessAdapter) => [...(adapter as any)._children][0]?.child.pid as number;

	test("dispose() waits until an agent that ignores a closed stdin has stopped", async () => {
		const adapter = create();
		const session = await adapter.start({ task: "hang", env: { MOCK_ACP_STUBBORN: "1" } });
		await adapter.dispose();
		expect(alive(session.processId!)).toBe(false);
	});

	test("no agent outlives a host that exits without dispose()", async () => {
		const code = `
			import { AcpHarnessAdapter } from ${JSON.stringify(join(import.meta.dir, "../src"))};
			const adapter = new AcpHarnessAdapter({ id: "m", name: "M", command: "node", args: [${JSON.stringify(AGENT)}], prefix: "m" });
			const session = await adapter.start({ task: "hang", env: { MOCK_ACP_STUBBORN: "1" } });
			console.log(session.processId);
			process.exit(0);`;
		const host = Bun.spawnSync([process.execPath, "-e", code]);
		const pid = Number(host.stdout.toString());
		expect(pid).toBeGreaterThan(0);
		expect(await gone(pid)).toBe(true);
	});

	test("dispose() stops an agent that is still starting", async () => {
		const adapter = create();
		const starting = adapter.start({ task: "hang", env: { MOCK_ACP_DELAY: "300", MOCK_ACP_STUBBORN: "1" } });
		const failed = starting.catch((error: Error) => error);
		await Bun.sleep(50);
		const pid = child(adapter);
		await adapter.dispose();
		expect(String(await failed)).toContain("stopped while the session was starting");
		expect(alive(pid)).toBe(false);
	});

	test("Ctrl-C in a terminal reaches the agent, without a signal listener in the host", async () => {
		const code = `
			import { AcpHarnessAdapter } from ${JSON.stringify(join(import.meta.dir, "../src"))};
			const adapter = new AcpHarnessAdapter({ id: "m", name: "M", command: "node", args: [${JSON.stringify(AGENT)}], prefix: "m" });
			const session = await adapter.start({ task: "hang", env: { MOCK_ACP_STUBBORN: "1" } });
			console.log(session.processId, process.listenerCount("SIGINT"), process.listenerCount("SIGTERM"), process.listenerCount("SIGHUP"));
			setInterval(() => {}, 1000);`;
		// Detached: the leader of its own process group, as a shell starts a command.
		const host = spawn(process.execPath, ["-e", code], { detached: true, stdio: ["ignore", "pipe", "inherit"] });
		const line = await new Promise<string>((done) => host.stdout!.once("data", (chunk) => done(String(chunk))));
		const [pid, ...listeners] = line.trim().split(" ").map(Number);
		expect(listeners).toEqual([0, 0, 0]);
		const exited = new Promise((done) => host.once("exit", done));
		process.kill(-host.pid!, "SIGINT");
		await exited;
		expect(await gone(pid)).toBe(true);
	});

	test("cancel() stops a resume that is still starting", async () => {
		const adapter = create();
		const session = await adapter.start({ task: "hang" });
		await adapter.cancel(session);
		process.env.MOCK_ACP_DELAY = "300";
		const resuming = adapter.resume(session).catch((error: Error) => error);
		delete process.env.MOCK_ACP_DELAY;
		await Bun.sleep(50);
		await adapter.cancel(session);
		expect(String(await resuming)).toContain("stopped while the session was starting");
		expect((await adapter.status(session)).state).toBe("cancelled");
	});

	test.each(["session_created", "turn_started", "message"])("a listener can cancel on %s", async (type) => {
		const adapter = create();
		adapter.on("event", (event) => {
			if (event.type === type && (type !== "message" || event.isFinal)) void adapter.cancel({ id: event.sessionId } as HarnessSession);
		});
		const session = await adapter.start({ task: "hi" });
		expect(types(await read(adapter, session)).at(-1)).toBe("session_cancelled");
		await Bun.sleep(100);
		expect((await adapter.status(session)).state).toBe("cancelled");
	});

	test("cancel() also stops an agent behind a launcher script", async () => {
		const adapter = create({}, "/bin/sh", ["-c", `node "${AGENT}"; exit 0`]);
		const session = await adapter.start({ task: "hang", env: { MOCK_ACP_STUBBORN: "1" } });
		const { stdout } = Bun.spawnSync(["ps", "-A", "-o", "pid=,ppid="]);
		const row = stdout.toString().split("\n").find((line) => line.trim().endsWith(` ${session.processId}`))!;
		const agent = Number(row.trim().split(/\s+/)[0]);
		expect(alive(agent)).toBe(true);
		await adapter.cancel(session);
		expect(await gone(agent)).toBe(true);
	});

	test("a helper that the agent leaves behind is stopped too", async () => {
		const adapter = create({ unattended: true });
		const session = await adapter.start({ task: "helper" });
		await read(adapter, session);
		const helper = Number((await adapter.status(session)).output);
		expect(helper).toBeGreaterThan(0);
		expect(await gone(helper)).toBe(true);
	});

	test("two resumes of one session share a process", async () => {
		const adapter = create();
		const session = { id: "s", harnessId: "mock", remoteId: "remote-1", state: "completed", createdAt: "", updatedAt: "" } as HarnessSession;
		const [a, b] = await Promise.all([adapter.resume(session), adapter.resume(session)]);
		expect(a.processId).toBe(b.processId);
		expect((adapter as any)._children.size).toBe(1);
	});

	test("a cancelled turn does not end the turn after a resume", async () => {
		const adapter = create();
		const session = await adapter.start({ task: "hang", env: { MOCK_ACP_STUBBORN: "1" } });
		await adapter.cancel(session);
		const resumed = await adapter.resume(session);
		await adapter.send(resumed, { content: "hang" });
		await gone(session.processId!); // now the old turn learns why its process ended
		await Bun.sleep(100);
		expect(await adapter.status(resumed)).toMatchObject({ state: "running" });
		expect(alive(resumed.processId!)).toBe(true);
	});

	test("keeps an answer written just before the agent exits", async () => {
		const adapter = create();
		const sessions = await Promise.all(Array.from({ length: 6 }, () => adapter.start({ task: "big-exit" })));
		for (const session of sessions) {
			await read(adapter, session);
			const status = await adapter.status(session);
			expect([status.state, status.output?.length]).toEqual(["completed", 300_000]);
		}
	});

	test("a missing workspace is not blamed on the command", async () => {
		await expect(create().start({ task: "x", workspacePath: "/no/such" })).rejects.toThrow("Workspace directory not found: /no/such");
	});
});

test("a listener that throws does not change the result", async () => {
	const adapter = create();
	const warnings: Error[] = [];
	const onWarning = (warning: Error) => void warnings.push(warning);
	process.on("warning", onWarning);
	adapter.on("event", () => {
		throw new Error("listener bug");
	});
	let heard = 0;
	adapter.on("event", () => heard++);
	const session = await adapter.start({ task: "hi" });
	expect(types(await read(adapter, session)).at(-1)).toBe("turn_completed");
	expect((await adapter.status(session)).state).toBe("completed");
	await Bun.sleep(10);
	process.off("warning", onWarning);
	expect(warnings[0].message).toBe("listener bug");
	expect(heard).toBe(5);
});

test("drops events after the end of a turn, and clears the old error on the next", async () => {
	const adapter = create();
	const session = await adapter.start({ task: "cut" });
	const before = await read(adapter, session);
	adapter.emit("event", { type: "message", sessionId: session.id, timestamp: "", text: "stray", isFinal: true });
	expect(await read(adapter, session)).toEqual(before);
	await adapter.send(session, { content: "hi" });
	await read(adapter, session);
	expect((await adapter.status(session)).error).toBeUndefined();
});

test("selects a model through the older field, and refuses unknown agent requests", async () => {
	const adapter = create();
	const session = await adapter.start({ task: "hi", model: "vendor/large", env: { MOCK_ACP_MODELS: "1" } });
	await read(adapter, session);
	expect((await adapter.status(session)).output).toBe("hi (vendor/large)");
	const other = await adapter.start({ task: "unknown-request" });
	await read(adapter, other);
	expect((await adapter.status(other)).output).toBe("error -32601");
});

function alive(pid: number): boolean {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
}
