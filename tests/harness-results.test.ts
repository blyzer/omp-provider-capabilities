/**
 * Every harness: the spawn, status and cancel tools end to end. The SDKs are
 * replaced with stand-ins shaped like the real ones, and the ACP commands with
 * a small agent, so nothing here calls a provider.
 */
import { afterAll, beforeAll, describe, expect, mock, test } from "bun:test";
import { join } from "node:path";
import { z } from "zod";

const root = join(import.meta.dir, "..");
const AGENT = join(root, "packages/harness/tests/protocol/mock-acp-agent.mjs");
const sdk = (pkg: string, name: string) => Bun.resolveSync(name, join(root, "packages", pkg));
const untilAborted = (signal?: AbortSignal) =>
	new Promise<never>((_, reject) => signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true }));

const saved = { ...process.env };
let claudeOptions: any;
let interrupted = false;
let openHosts = 0;
let muse: any;

/** Tasks: "answer" succeeds, "fail" fails the way the SDK reports it, "hang" waits. */
beforeAll(() => {
	process.env.ANTHROPIC_API_KEY = "test";
	for (const name of ["DSH_PATH", "GROK_BUILD_PATH", "KILO_CODE_PATH", "KIMI_CODE_PATH", "KIRO_PATH", "MISTRAL_VIBE_ACP_PATH"]) {
		process.env[name] = AGENT;
	}

	mock.module(sdk("claude-code", "@anthropic-ai/claude-agent-sdk"), () => ({
		query: ({ prompt, options }: any) => {
			claudeOptions = options;
			return (async function* () {
				const usage = { input_tokens: 5, output_tokens: 6, cache_read_input_tokens: 1, cache_creation_input_tokens: 2 };
				yield { type: "assistant", parent_tool_use_id: null, message: { content: [{ type: "text", text: "Looking" }, { type: "tool_use", id: "t", name: "Read", input: {} }] } };
				yield { type: "assistant", parent_tool_use_id: "t", message: { content: [{ type: "text", text: "sub-agent" }] } };
				yield { type: "user", parent_tool_use_id: null, message: { content: [{ type: "tool_result", tool_use_id: "t" }] } };
				if (prompt === "hang") await untilAborted(options.abortController.signal);
				const result = { type: "result", usage, total_cost_usd: 0.5, num_turns: 2 };
				if (prompt === "api-error") yield { ...result, subtype: "success", is_error: true, result: "boom" };
				else if (prompt === "fail") {
					yield { ...result, subtype: "error_during_execution", is_error: true, errors: ["boom"] };
					throw new Error("process exited with code 1");
				} else yield { ...result, subtype: "success", is_error: false, result: "The answer" };
			})();
		},
	}));

	mock.module(sdk("codex", "@openai/codex-sdk"), () => ({
		Codex: class {
			startThread() {
				return {
					runStreamed: async (task: string, { signal }: any) => ({
						events: (async function* () {
							yield { type: "item.completed", item: { type: "agent_message", text: "Looking" } };
							yield { type: "error", message: task === "fail" || task === "exit" ? "boom" : "Reconnecting... 1/5" };
							if (task === "fail") return;
							if (task === "exit") throw new Error("Codex Exec exited with code 1");
							if (task === "hang") await untilAborted(signal);
							yield { type: "item.completed", item: { type: "agent_message", text: "The answer" } };
							yield { type: "turn.completed", usage: { input_tokens: 5, output_tokens: 6 } };
						})(),
					}),
				};
			}
		},
	}));

	mock.module(sdk("copilot", "@microsoft/copilot-sdk"), () => ({
		approveAll: () => ({}),
		CopilotClient: class {
			async start() {}
			async stop() {}
			async createSession() {
				const handlers: Record<string, (event: any) => void> = {};
				return {
					on: (type: string, handler: any) => void (handlers[type] = handler),
					disconnect: async () => {},
					send: async ({ prompt }: any) => {
						handlers["assistant.message"]({ data: { content: "Looking" } });
						if (prompt === "fail") return handlers["session.error"]({ data: { message: "boom" } });
						if (prompt === "hang") return;
						handlers["session.error"]({ agentId: "sub", data: { message: "sub-agent failed" } });
						handlers["session.idle"]({ agentId: "sub", data: {} });
						// send() resolves when the task is accepted, before the answer.
						setTimeout(() => {
							handlers["assistant.message"]({ data: { content: "The answer" } });
							handlers["assistant.message"]({ agentId: "sub", data: { content: "sub-agent" } });
							handlers["session.idle"]({ data: {} });
						}, 5);
					},
				};
			}
		},
	}));

	mock.module(sdk("muse-code-harness", "@muse-code/sdk"), () => ({
		MuseClient: {
			spawn: async () => ({
				close: async () => {},
				startSession: async (options: any) => ({
					setModel: async (model: any) => void (muse = { ...options, ...model }),
					onApproval() {},
					run: async (task: string, { signal }: any) => {
						if (task === "hang") await untilAborted(signal);
						if (task === "not-run") return { items: [], outcome: { kind: "other" } };
						const failed = task === "fail";
						return {
							items: [],
							finalText: failed ? undefined : "The answer",
							usage: { inputTokens: 5, outputTokens: 6 },
							outcome: { kind: "completed", params: failed ? { terminal: "failed", error: { message: "boom" } } : { terminal: "completed" } },
						};
					},
				}),
			}),
		},
	}));

	mock.module(sdk("opencode-harness", "@opencode/sdk"), () => {
		let task = "";
		let stop = () => {};
		return {
			OpenCode: {
				create: async () => ({
					close: async () => void openHosts--,
					sessions: {
						create: async () => {
							openHosts++;
							return { id: "oc" };
						},
						prompt: async ({ text }: any) => {
							task = text;
							if (text === "slow-prompt") await Bun.sleep(60);
						},
						wait: () => (task === "hang" || task === "slow-prompt" ? new Promise<void>((resolve) => (stop = resolve)) : Promise.resolve()),
						interrupt: async () => {
							interrupted = true;
							stop();
						},
						context: async () => (task === "slow-context" && (await Bun.sleep(80)), [
							{ type: "user", text: task },
							{ type: "assistant", content: [{ type: "text", text: "Looking" }, { type: "tool" }], finish: "tool-calls" },
							task === "fail"
								? { type: "assistant", content: [], finish: "error", error: { type: "x", message: "boom" } }
								: { type: "assistant", content: [{ type: "reasoning", text: "hm" }, { type: "text", text: "The answer" }], finish: task === "cut" ? "length" : "stop" },
						]),
					},
				}),
			},
		};
	});
});

afterAll(() => {
	mock.restore();
	for (const name of Object.keys(process.env)) if (!(name in saved)) delete process.env[name];
	Object.assign(process.env, saved);
});

/** Load an extension and return a way to call its tools. */
async function load(pkg: string) {
	const tools = new Map<string, any>();
	const handlers = new Map<string, any>();
	const pi: any = {
		zod: z,
		logger: { debug() {}, info() {}, warn() {}, error() {} },
		on: (name: string, handler: any) => handlers.set(name, handler),
		registerTool: (tool: any) => tools.set(tool.name, tool),
	};
	(await import(join(root, "packages", pkg, "src/index.ts"))).default(pi);
	await handlers.get("session_start")({}, {});
	const call = (action: string, params: unknown) => {
		const [, tool] = [...tools].find(([name]) => name.endsWith(action))!;
		return tool.execute("id", params, undefined, undefined, {});
	};
	return {
		call,
		shutdown: () => handlers.get("session_shutdown")({}, {}),
		spawn: async (task: string, extra = {}) => {
			const result = await call("_spawn", { task, ...extra });
			expect(result.isError).toBeFalsy();
			return result.details.sessionId as string;
		},
		finished: async (sessionId: string) => {
			for (let i = 0; i < 200; i++) {
				const { status } = (await call("_status", { sessionId })).details;
				if (status.state !== "created" && !status.turnActive) return status;
				await Bun.sleep(10);
			}
			throw new Error("the session did not end");
		},
	};
}

const SDK = ["claude-code", "codex", "copilot", "muse-code-harness", "opencode-harness"];
const ACP = ["dsh", "grok-build", "kilo-code", "kimi-code", "kiro-harness", "mistral-vibe"];

describe.each([...SDK, ...ACP])("%s tools", (pkg) => {
	const acp = ACP.includes(pkg);

	test("status returns the agent's answer", async () => {
		const harness = await load(pkg);
		const status = await harness.finished(await harness.spawn(acp ? "tools" : "answer"));
		expect(status).toMatchObject({ state: "completed", output: acp ? "The answer is 42 — ✅." : "The answer" });
		expect(status.error).toBeUndefined();
		await harness.shutdown();
	});

	test("status returns the error of a failed run", async () => {
		const harness = await load(pkg);
		const status = await harness.finished(await harness.spawn(acp ? "crash" : "fail"));
		expect(status).toMatchObject({ state: "failed", error: expect.stringContaining(acp ? "out of memory" : "boom") });
		await harness.shutdown();
	});

	test("cancel ends a running session for good", async () => {
		const harness = await load(pkg);
		const sessionId = await harness.spawn("hang");
		await Bun.sleep(30);
		expect((await harness.call("_cancel", { sessionId })).isError).toBeFalsy();
		await Bun.sleep(30);
		expect(await harness.finished(sessionId)).toMatchObject({ state: "cancelled" });
		await harness.shutdown();
	});

	if (acp) {
		test("declines permission requests instead of waiting for an answer", async () => {
			const harness = await load(pkg);
			const status = await harness.finished(await harness.spawn("permission"));
			expect(status).toMatchObject({ state: "completed", declinedPermissions: ["rm -rf build"] });
			await harness.shutdown();
		});
	}

	test("an unknown session is an error", async () => {
		const harness = await load(pkg);
		for (const action of ["_status", "_cancel"]) {
			const result = await harness.call(action, { sessionId: "nope" });
			expect(result.isError).toBe(true);
			expect(result.content[0].text).toContain("not found");
		}
		await harness.shutdown();
	});
});

const ADAPTERS: Record<string, () => Promise<any>> = {
	"claude-code": async () => (await import("../packages/claude-code/src")).createClaudeCodeAdapter("test"),
	codex: async () => {
		const adapter = (await import("../packages/codex/src")).createCodexAdapter();
		adapter.initialize();
		return adapter;
	},
	copilot: async () => (await import("../packages/copilot/src")).createCopilotAdapter(),
	"muse-code-harness": async () => (await import("../packages/muse-code-harness/src")).createMuseCodeAdapter(),
	"opencode-harness": async () => (await import("../packages/opencode-harness/src")).createOpenCodeAdapter(),
};

describe.each(SDK)("%s events()", (pkg) => {
	test("ends for an early and a late reader", async () => {
		const adapter = await ADAPTERS[pkg]();
		const session = await adapter.start({ task: "answer" });
		const read = async () => {
			const types: string[] = [];
			for await (const event of adapter.events(session)) types.push(event.type);
			return types;
		};
		const early = await read();
		expect(early[0]).toBe("session_created");
		expect(early.at(-1)).toBe("turn_completed");
		expect(await read()).toEqual(early);
		expect(early).not.toContain("turn_failed");
		await adapter.dispose();
	});

	test.each(["session_created", "turn_started", "message"])("a listener can cancel on %s", async (type) => {
		const adapter = await ADAPTERS[pkg]();
		adapter.on("event", (event: any) => {
			if (event.type === type && (type !== "message" || event.isFinal)) void adapter.cancel({ id: event.sessionId });
		});
		const session = await adapter.start({ task: "answer" });
		const types: string[] = [];
		for await (const event of adapter.events(session)) types.push(event.type);
		expect(types.at(-1)).toBe("session_cancelled");
		await Bun.sleep(30);
		expect((await adapter.status(session)).state).toBe("cancelled");
		await adapter.dispose();
	});

	test("ends when the session is cancelled at once", async () => {
		const adapter = await ADAPTERS[pkg]();
		const session = await adapter.start({ task: "answer" });
		await adapter.cancel(session);
		await Bun.sleep(30);
		const types: string[] = [];
		for await (const event of adapter.events(session)) types.push(event.type);
		expect(types.at(-1)).toBe("session_cancelled");
		expect((await adapter.status(session)).state).toBe("cancelled");
		await adapter.start({ task: "answer" });
		await adapter.dispose();
		await Bun.sleep(30);
		expect(adapter._logs.size).toBe(0);
	});
});

test("claude_code_spawn passes the model on, and omits it when it is not set", async () => {
	const harness = await load("claude-code");
	await harness.finished(await harness.spawn("answer", { model: "claude-haiku-5-5" }));
	expect(claudeOptions.model).toBe("claude-haiku-5-5");
	const status = await harness.finished(await harness.spawn("answer"));
	expect("model" in claudeOptions).toBe(false);
	expect(status.usage).toMatchObject({ inputTokens: 5, outputTokens: 6, costUsd: 0.5, requests: 2 });
	await harness.shutdown();
});

test("claude-code: an API error reported as a success is a failure", async () => {
	const harness = await load("claude-code");
	expect(await harness.finished(await harness.spawn("api-error"))).toMatchObject({ state: "failed", error: "boom" });
	await harness.shutdown();
});

test("claude-code: text of a subagent is not a message of the session", async () => {
	const adapter = await ADAPTERS["claude-code"]();
	const session = await adapter.start({ task: "answer" });
	const texts: string[] = [];
	for await (const event of adapter.events(session)) if (event.type === "message") texts.push(event.text);
	expect(texts).toEqual(["Looking", "The answer"]);
});

test("codex: the reported reason is kept when the CLI exits with an error", async () => {
	const harness = await load("codex");
	expect(await harness.finished(await harness.spawn("exit"))).toMatchObject({ state: "failed", error: "boom (Codex Exec exited with code 1)" });
	await harness.shutdown();
});

test("muse-code: passes the model and an absolute workspace, and notices a task that did not run", async () => {
	const adapter = await ADAPTERS["muse-code-harness"]();
	const read = async (request: any) => {
		const session = await adapter.start(request);
		for await (const _ of adapter.events(session));
		return adapter.status(session);
	};
	await read({ task: "answer", model: "muse-x", workspacePath: "." });
	expect(muse).toEqual({ workspaceRoot: process.cwd(), modelId: "muse-x" });
	expect(await read({ task: "not-run" })).toMatchObject({ state: "failed", error: "Muse Code ended without running the task" });
});

test("opencode: cancel interrupts the agent, and every host is closed", async () => {
	const harness = await load("opencode-harness");
	interrupted = false;
	openHosts = 0;
	const hanging = await harness.spawn("hang");
	await Bun.sleep(30);
	await harness.call("_cancel", { sessionId: hanging });
	await Bun.sleep(30);
	expect(interrupted).toBe(true);

	const prompting = await harness.spawn("slow-prompt");
	await Bun.sleep(20);
	await harness.call("_cancel", { sessionId: prompting });
	await Bun.sleep(80);
	expect(openHosts).toBe(0);

	const reading = await harness.spawn("slow-context");
	await Bun.sleep(30);
	await harness.call("_cancel", { sessionId: reading });
	await Bun.sleep(100);
	expect(await harness.finished(reading)).toMatchObject({ state: "cancelled" });

	expect(await harness.finished(await harness.spawn("cut"))).toMatchObject({ state: "failed", error: "OpenCode stopped early: length", output: "The answer" });
	await Bun.sleep(5);
	expect(openHosts).toBe(0);
	await harness.shutdown();
});
