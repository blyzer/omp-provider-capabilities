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
							yield { type: "error", message: task === "fail" ? "boom" : "Reconnecting... 1/5" };
							if (task === "fail") return;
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
						handlers["assistant.message"]({ data: { content: "The answer" } });
						handlers["assistant.message"]({ agentId: "sub", data: { content: "sub-agent" } });
						handlers["session.idle"]({ data: {} });
					},
				};
			}
		},
	}));

	mock.module(sdk("muse-code-harness", "@muse-code/sdk"), () => ({
		MuseClient: {
			spawn: async () => ({
				close: async () => {},
				startSession: async () => ({
					onApproval() {},
					run: async (task: string, { signal }: any) => {
						if (task === "hang") await untilAborted(signal);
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
					close: async () => {},
					sessions: {
						create: async () => ({ id: "oc" }),
						prompt: async ({ text }: any) => void (task = text),
						wait: () => (task === "hang" ? new Promise<void>((resolve) => (stop = resolve)) : Promise.resolve()),
						interrupt: async () => {
							interrupted = true;
							stop();
						},
						context: async () => [
							{ type: "user", text: task },
							{ type: "assistant", content: [{ type: "text", text: "Looking" }, { type: "tool" }], finish: "tool-calls" },
							task === "fail"
								? { type: "assistant", content: [], finish: "error", error: { type: "x", message: "boom" } }
								: { type: "assistant", content: [{ type: "reasoning", text: "hm" }, { type: "text", text: "The answer" }], finish: "stop" },
						],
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
		await adapter.dispose();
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

test("opencode: cancel interrupts the agent", () => expect(interrupted).toBe(true));
