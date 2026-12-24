import { afterEach, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { HarnessEvent } from "@omp-provider-capabilities/harness";
import googleAdkExtension from "../src/index";
import { GoogleAdkAdapter } from "../src/google-adk";

/** The real worker with offline models. */
const FAKE = fileURLToPath(new URL("./fake-worker.mjs", import.meta.url));
const pidFile = join(mkdtempSync(join(tmpdir(), "adk-")), "pid");
process.env.ADK_TEST_PID = pidFile;

const adapters: GoogleAdkAdapter[] = [];
afterEach(async () => {
	for (const adapter of adapters.splice(0)) await adapter.dispose();
});

function create() {
	const adapter = new GoogleAdkAdapter(FAKE);
	adapter.initialize();
	adapters.push(adapter);
	return adapter;
}

async function run(model: string, request = {}) {
	const adapter = create();
	const session = await adapter.start({ task: "hi", model, ...request });
	const events: any[] = [];
	for await (const event of adapter.events(session)) events.push(event);
	return { adapter, session, events, types: events.map((e) => e.type), status: await adapter.status(session) };
}

describe("GoogleAdkAdapter", () => {
	test("needs initialize", async () => {
		await expect(new GoogleAdkAdapter().start({ task: "hi" })).rejects.toThrow("not initialized");
	});

	test("claims only what it does", () => {
		expect(create().capabilities()).toMatchObject({
			cancellation: true,
			permissionHandling: false,
			workspaceIsolation: false,
			protocol: "sdk",
		});
	});

	test("returns the answer and the usage, and events() ends", async () => {
		const { types, status, session } = await run("fake-ok");
		expect(types).toEqual(["session_created", "turn_started", "message", "message", "turn_completed"]);
		expect(status).toMatchObject({ state: "completed", output: "Hello", usage: { inputTokens: 10, outputTokens: 12, requests: 1 } });
		expect(session.state).toBe("completed");
	});

	test("replays the events for a late subscriber", async () => {
		const { adapter, session, types } = await run("fake-ok");
		const again: HarnessEvent[] = [];
		for await (const event of adapter.events(session)) again.push(event);
		expect(again.map((e) => e.type)).toEqual(types);
		expect(adapter.listenerCount("event")).toBe(0);
	});

	test("accepts a google/ prefix and does not count partial text twice", async () => {
		const { status } = await run("google/fake-partial");
		expect(status).toMatchObject({ output: "Hello", usage: { inputTokens: 10 } });
	});

	for (const [model, error] of [
		["fake-error-event", "SAFETY: blocked"],
		["fake-throw", "bad key"],
		["no-such-model", "no-such-model"],
	]) {
		test(`${model} fails the session`, async () => {
			const { types, status } = await run(model);
			expect(types.at(-1)).toBe("turn_failed");
			expect(status.state).toBe("failed");
			expect(status.error).toContain(error);
		});
	}

	test("reports a tool that failed as failed", async () => {
		const { events } = await run("fake-tool");
		expect(events.find((e) => e.type === "tool_requested")).toMatchObject({ toolExecutionId: "c1", toolName: "write_file" });
		expect(events.find((e) => e.type === "tool_completed")).toMatchObject({ toolExecutionId: "c1", success: false });
	});

	test("cancel ends the process and stays cancelled", async () => {
		rmSync(pidFile, { force: true });
		const adapter = create();
		const session = await adapter.start({ task: "hi", model: "fake-hung" });
		const types: string[] = [];
		for await (const event of adapter.events(session)) {
			types.push(event.type);
			if (event.type !== "turn_started") continue;
			while (!existsSync(pidFile) || !readFileSync(pidFile, "utf-8")) await Bun.sleep(10);
			await adapter.cancel(session);
		}
		await Bun.sleep(100);
		expect(() => process.kill(Number(readFileSync(pidFile, "utf-8")), 0)).toThrow();
		expect(types.at(-1)).toBe("session_cancelled");
		expect((await adapter.status(session)).state).toBe("cancelled");
		await expect(adapter.cancel(session)).rejects.toThrow("already cancelled");
	});

	test("a process that dies fails the session", async () => {
		const adapter = new GoogleAdkAdapter("/no/such/worker.mjs");
		adapters.push(adapter);
		adapter.initialize();
		const session = await adapter.start({ task: "hi" });
		for await (const _ of adapter.events(session)) {
		}
		expect((await adapter.status(session)).error).toContain("ended early");
	});

	test("unknown sessions are errors", async () => {
		await expect(create().status({ id: "nope" })).rejects.toThrow("Unknown");
		await expect(create().cancel({ id: "nope" })).rejects.toThrow("Unknown");
	});
});

/** A stand-in for the Gemini API, which the real worker calls. */
function gemini() {
	const server = Bun.serve({
		port: 0,
		fetch: () => Response.json({ candidates: [{ content: { role: "model", parts: [{ text: "pong" }] }, finishReason: "STOP" }] }),
	});
	return { server, env: { GOOGLE_GEMINI_BASE_URL: server.url.href.replace(/\/$/, ""), GEMINI_API_KEY: "test", NO_PROXY: "localhost" } };
}

test("the OMP tools return the answer", async () => {
	const { server, env } = gemini();
	const before = { ...process.env };
	Object.assign(process.env, env);
	const handlers: Record<string, () => Promise<void>> = {};
	const tools: Record<string, any> = {};
	const field: any = new Proxy(() => field, { get: () => field });
	googleAdkExtension({
		on: (name: string, handler: any) => (handlers[name] = handler),
		registerTool: (tool: any) => (tools[tool.name] = tool),
		zod: field,
	} as any);
	await handlers.session_start();
	const { details } = await tools.google_adk_spawn.execute("1", { task: "hi" });
	let status: any;
	do {
		await new Promise((resolve) => setTimeout(resolve, 10));
		status = (await tools.google_adk_status.execute("2", details)).details.status;
	} while (status.state !== "completed" && status.state !== "failed");
	expect(status).toMatchObject({ output: "pong" });
	expect((await tools.google_adk_cancel.execute("3", { sessionId: "nope" })).isError).toBe(true);
	await handlers.session_shutdown();
	server.stop(true);
	for (const key of Object.keys(env)) {
		if (before[key] === undefined) delete process.env[key];
		else process.env[key] = before[key];
	}
});

describe("limits", () => {
	const finish = async (model: string, timeoutMs?: number) => {
		const adapter = new GoogleAdkAdapter(FAKE);
		adapters.push(adapter);
		adapter.initialize();
		const session = await adapter.start({ task: "hi", model, timeoutMs } as any);
		for await (const _ of adapter.events(session)) {
		}
		return adapter.status(session);
	};

	test("an answer that was cut off is an error, with the text so far", async () => {
		expect(await finish("fake-cut")).toMatchObject({ state: "failed", output: "Half", error: expect.stringContaining("MAX_TOKENS") });
	});

	test("a timeout ends a session whose model ignores the signal", async () => {
		expect(await finish("fake-hung", 50)).toMatchObject({ state: "failed", error: "Timed out after 50 ms" });
	});

	test("a listener that throws does not end the session", async () => {
		const adapter = new GoogleAdkAdapter(FAKE);
		adapters.push(adapter);
		adapter.initialize();
		adapter.on("event", (event) => {
			if (event.type === "turn_completed") throw new Error("listener");
		});
		const session = await adapter.start({ task: "hi", model: "fake-ok" } as any);
		for await (const _ of adapter.events(session)) {
		}
		expect((await adapter.status(session)).state).toBe("completed");
	});

	test("only the latest finished sessions are kept", async () => {
		const worker = join(dirname(pidFile), "instant.mjs");
		const event = { type: "event", text: "x", calls: [], results: [] };
		writeFileSync(
			worker,
			[{ type: "started" }, event, { type: "done" }].map((m) => `console.log(${JSON.stringify(`\u001eadk ${JSON.stringify(m)}`)});`).join("\n"),
		);
		const adapter = new GoogleAdkAdapter(worker);
		adapters.push(adapter);
		adapter.initialize();
		const ids: string[] = [];
		for (let i = 0; i < 52; i++) {
			const session = await adapter.start({ task: "hi", model: "fake-ok" } as any);
			for await (const _ of adapter.events(session)) {
			}
			ids.push(session.id);
		}
		await expect(adapter.status({ id: ids[0] })).rejects.toThrow("Unknown");
		expect((await adapter.status({ id: ids[51] })).state).toBe("completed");
	});
});

test("works in OMP's own loader, next to an extension that uses core", async () => {
	const { server, env } = gemini();
	const paths = ["../../anthropic/src/index.ts", "../src/index.ts"].map((path) => fileURLToPath(new URL(path, import.meta.url)));
	// In its own process: the loader changes how modules resolve.
	const script = `
		const { loadExtensions } = await import("@oh-my-pi/pi-coding-agent/extensibility/extensions/loader");
		const loaded = await loadExtensions(${JSON.stringify(paths)}, process.cwd());
		if (loaded.errors.length) throw new Error(JSON.stringify(loaded.errors));
		const tools = loaded.extensions[1].tools;
		for (const start of loaded.extensions[1].handlers.get("session_start")) await start({}, {});
		const call = (name, input) => tools.get(name).definition.execute("1", input, undefined, undefined, {});
		const id = JSON.stringify(await call("google_adk_spawn", { task: "ping" })).match(/google_adk_\\d+_\\w+/)[0];
		let status = "";
		for (let i = 0; i < 100 && !/completed|failed/.test(status); i++) {
			await Bun.sleep(50);
			status = JSON.stringify(await call("google_adk_status", { sessionId: id }));
		}
		console.log("RESULT", status);
		process.exit(0);
	`;
	const child = Bun.spawn([process.execPath, "-e", script], {
		// OMP is installed for the core package.
		cwd: new URL("../../core", import.meta.url).pathname,
		env: { ...process.env, ...env },
		stdout: "pipe",
		stderr: "pipe",
	});
	const [out, err] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text()]);
	server.stop(true);
	expect(out + err).toContain("pong");
	expect(out).toContain("completed");
}, 60_000);
