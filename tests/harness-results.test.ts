/**
 * Every harness: the spawn, status and cancel tools end to end. The SDKs are
 * replaced with stand-ins shaped like the real ones, and the ACP commands with
 * a small agent, so nothing here calls a provider.
 */
import { afterAll, afterEach, beforeAll, describe, expect, mock, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
// Load it before HOME changes below: it takes a HOME that differs from the one at the start for a project's doing.
import "../packages/core/src/index";

const root = join(import.meta.dir, "..");
const AGENT = join(root, "packages/harness/tests/protocol/mock-acp-agent.mjs");
const sdk = (pkg: string, name: string) => Bun.resolveSync(name, join(root, "packages", pkg));
const untilAborted = (signal?: AbortSignal) =>
	new Promise<never>((_, reject) => {
		const abort = () => reject(new Error("aborted"));
		if (signal?.aborted) abort();
		signal?.addEventListener("abort", abort, { once: true });
	});

const saved = { ...process.env };
let claudeOptions: any;
let interrupted = false;
let openHosts = 0;
let muse: any;
let museClient: any;
let opencode: any;
let copilot: any;
/** Questions that the OpenCode adapter dismissed. */
let dismissed: any[] = [];
/** What the SDK stand-ins ask permission for when the task is "permission", and the answers they got. */
let asks: any[] = [];
let answers: any[] = [];
/** Sends an event of the running Muse Code session. */
let museEvent: (frame: object) => void;

/** Tasks: "answer" succeeds, "fail" fails the way the SDK reports it, "hang" waits. */
beforeAll(() => {
	process.env.ANTHROPIC_API_KEY = "test";
	// The developer's own OMP settings must not change the outcome.
	process.env.HOME = mkdtempSync(join(tmpdir(), "omp-harness-"));
	for (const name of ["XDG_DATA_HOME", "PI_CODING_AGENT_DIR", "OMP_PROFILE", "PI_PROFILE", "PI_CONFIG_DIR"]) delete process.env[name];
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
				if (prompt.startsWith("refused")) {
					// A command of the agent, one of a sub-agent, and one that only the result reports.
					const refuse = (id: string, name: string) => ({ type: "system", subtype: "permission_denied", tool_name: name, tool_use_id: id, message: "no" });
					yield { type: "assistant", parent_tool_use_id: null, message: { content: [{ type: "tool_use", id: "r1", name: "Bash", input: { command: "echo $(date)" } }] } };
					yield refuse("r1", "Bash");
					yield { type: "assistant", parent_tool_use_id: "t", message: { content: [{ type: "tool_use", id: "r2", name: "WebFetch", input: { url: "https://example.com" } }] } };
					yield refuse("r2", "WebFetch");
				}
				if (prompt === "hang" || prompt === "refused-hang") await untilAborted(options.abortController.signal);
				const permission_denials = [
					{ tool_name: "Bash", tool_use_id: "r1", tool_input: { command: "echo $(date)" } },
					{ tool_name: "Write", tool_use_id: "r3", tool_input: { file_path: "/etc/hosts", content: "x" } },
					{ tool_name: "mcp__db__drop", tool_use_id: "r4", tool_input: {} },
				];
				const result = { type: "result", ...(prompt.startsWith("refused") ? { permission_denials } : {}), usage, total_cost_usd: 0.5, num_turns: 2 };
				if (prompt === "refused-fail") yield { ...result, subtype: "error_max_turns", is_error: true, errors: ["boom"] };
				else if (prompt === "api-error") yield { ...result, subtype: "success", is_error: true, result: "boom" };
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
		approveAll: () => ({ kind: "approve-once" }),
		CopilotClient: class {
			async start() {}
			async stop() {}
			async createSession(options: any) {
				copilot = options;
				const { permissions } = options;
				const handlers: Record<string, (event: any) => void> = {};
				return {
					on: (type: string, handler: any) => void (handlers[type] = handler),
					disconnect: async () => {},
					send: async ({ prompt }: any) => {
						handlers["assistant.message"]({ data: { content: "Looking" } });
						const used = { inputTokens: 100, outputTokens: 10, cacheReadTokens: 40 };
						handlers["assistant.usage"]({ data: used });
						handlers["assistant.usage"]({ agentId: "sub", data: { ...used, cacheWriteTokens: 5 } });
						handlers["session.compaction_complete"]({ data: { success: true, compactionTokensUsed: { ...used, requestCount: 2 } } });
						handlers["session.compaction_complete"]({ data: { success: false } });
						if (prompt === "fail") return handlers["session.error"]({ data: { message: "boom" } });
						if (prompt === "hang") return;
						if (prompt === "ask-fail") {
							void permissions.onRequest(asks[0], { sessionId: "s" });
							return void setTimeout(() => handlers["session.error"]({ data: { message: "boom" } }), 30);
						}
						if (prompt === "permission") for (const ask of asks) answers.push(await permissions.onRequest(ask, { sessionId: "s", ...ask.invocation }));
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
			spawn: async (options: any) => (museClient = options, {
				close: async () => {},
				startSession: async (options: any) => {
					let handler: any;
					let failed: any;
					return {
					setModel: async (model: any) => void (muse = { ...options, ...model }),
					onApproval: (h: any) => void (handler = h),
					onApprovalError: (h: any) => void (failed = h),
					async *events() {
						const frames: object[] = [];
						museEvent = (frame) => void frames.push(frame);
						for (let i = 0; i < 200; i++) {
							for (const frame of frames.splice(0)) yield { frame };
							await Bun.sleep(5);
						}
					},
					run: async (task: string, { signal }: any) => {
						if (task === "hang") await untilAborted(signal);
						if (task === "not-run") return { items: [], outcome: { kind: "other" } };
						if (task === "ask-fail") {
							void handler(asks[0]).catch(() => {});
							await Bun.sleep(30);
							throw new Error("boom");
						}
						if (task === "too-late" || task === "refused") {
							answers.push(await handler(asks[0]));
							failed({ kind: "submitFailed", error: { kind: task === "refused" ? "approvalBrokerUnavailable" : "approvalAlreadyResolved" } });
							if (task === "refused") await untilAborted(signal);
						}
						if (task === "stages") {
							const first = asks[0];
							void handler(first).then((a: any) => answers.push(a), () => failed({ kind: "handlerThrew", approvalId: first.approvalId }));
							await Bun.sleep(60);
							if (signal.aborted) throw new Error("aborted");
							if (asks[1]) answers.push(await handler(asks[1]));
						}
						if (task === "permission") {
							for (const ask of asks) {
								const answer = await handler(ask).catch(() => undefined);
								// Like the SDK: report it, and leave the agent waiting.
								if (!ask.availableChoices.some((c: any) => c.choiceId === answer?.choiceId)) {
									failed({ kind: "handlerThrew" });
									await untilAborted(signal);
								}
								answers.push(answer);
							}
						}
						const broken = task === "fail";
						return {
							items: [],
							finalText: broken ? undefined : "The answer",
							usage: { inputTokens: 5, outputTokens: 6 },
							outcome: { kind: "completed", params: broken ? { terminal: "failed", error: { message: "boom" } } : { terminal: "completed" } },
						};
					},
					};
				},
			}),
		},
	}));

	mock.module(sdk("opencode-harness", "@opencode/sdk"), () => {
		let task = "";
		let stop = () => {};
		let phase = 0;
		let delivered = false;
		let jobChecks = 0;
		let emit: (event: object) => void;
		let closeEvents = () => {};
		const waiting = new Map<string, (reply: any) => void>();
		const ask = (id: string) => {
			const reply = new Promise((resolve) => waiting.set(id, resolve));
			emit({ type: "permission.asked", data: { id, sessionID: "sub-agent", source: { type: "tool", messageID: "m", id }, action: "shell", resources: ["rm -rf build"] } });
			return reply;
		};
		return {
			OpenCode: {
				create: async () => ({
					close: async () => void openHosts--,
					experimental: {
						job: { list: async () => ((task === "build" && jobChecks++ < 3) || task === "server" ? [{ kind: "shell" }] : []) },
					},
					events: {
						subscribe: ({ signal }: any) => (async function* () {
							const events: object[] = [{ type: "server.connected" }];
							let wake = () => {};
							let open = true;
							emit = (event) => (events.push(event), wake());
							closeEvents = () => ((open = false), wake());
							signal.addEventListener("abort", closeEvents);
							while (open) {
								yield* events.splice(0);
								if (open && events.length === 0) await new Promise<void>((resolve) => (wake = resolve));
							}
						})(),
					},
					permission: {
						reply: async (reply: any) => {
							if (task === "ask-broken") throw new Error("no connection");
							const settle = waiting.get(reply.requestID);
							if (!settle) throw new Error("PermissionNotFoundError");
							// Like OpenCode: declining one settles the others of the same step.
							for (const [id, other] of reply.decision === "reject" ? [...waiting] : [[reply.requestID, settle] as const]) {
								waiting.delete(id);
								emit({ type: "permission.replied", data: { sessionID: reply.sessionID, requestID: id, reply: reply.decision } });
								other(reply);
							}
						},
						list: async () => [...waiting.keys()].map((id) => ({ id })),
					},
					sessions: {
						form: {
							cancel: async (input: any, options: any) => (dismissed.push({ ...input, ...options.headers }), stop()),
						},
						create: async (input: any) => {
							opencode = input;
							openHosts++;
							return { id: "oc" };
						},
						prompt: async ({ text }: any) => {
							task = text;
							const used = (sessionID: string, input: number) => {
								emit({ type: "session.step.ended", data: { sessionID } });
								emit({ type: "session.usage.updated", data: { sessionID, cost: input / 1000, tokens: { input, output: 4, reasoning: 1, cache: { read: 20, write: 0 } } } });
							};
							// Totals of a session, not of a step.
							used("oc", 50);
							used("oc", 100);
							used("sub-agent", 100);
							await Bun.sleep(1);
							if (text === "slow-prompt") await Bun.sleep(60);
						},
						// The sub-agent asks, ends, and wakes the agent a moment later.
						active: async () => (task === "delegate" && phase < 9 ? (phase++ === 0 || phase === 5 ? { child: {} } : {}) : {}),
						wait: async ({ sessionID }: any) => {
							if (sessionID === "child") return void (phase < 3 ? answers.push(await ask("p1")) : (delivered = true));
							if (task === "permission") answers.push(await ask("p1"));
							if (task === "two-permissions") answers.push(...(await Promise.all([ask("p1"), ask("p2")])));
							if (task === "ask-broken") await ask("p1");
							if (task === "stream-lost") closeEvents();
							if (task === "question") emit({ type: "form.created", location: { directory: "/my project" }, data: { form: { id: "f", sessionID: "sub-agent" } } });
							if (["hang", "slow-prompt", "stream-lost", "question"].includes(task)) await new Promise<void>((resolve) => (stop = resolve));
						},
						interrupt: async () => {
							interrupted = true;
							stop();
						},
						context: async () => task === "build" ? [{ type: "assistant", content: [{ type: "text", text: `Checked ${jobChecks} times` }], finish: "stop" }] : task === "delegate" ? [{ type: "assistant", content: [{ type: "text", text: delivered ? "With the result" : "Too early" }], finish: "stop" }] : (task === "slow-context" && (await Bun.sleep(80)), [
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

describe("claude-code: refused tool calls are listed in the status", () => {
	const all = ["echo $(date)", "Open https://example.com", "Write /etc/hosts", "Run the tool mcp__db__drop"];

	for (const [task, state] of [["refused", "completed"], ["refused-fail", "failed"]]) {
		test(`once each, when the session has ${state}`, async () => {
			const harness = await load("claude-code");
			expect(await harness.finished(await harness.spawn(task))).toMatchObject({ state, declinedPermissions: all });
			await harness.shutdown();
		});
	}

	test("while the session runs, and after it is cancelled", async () => {
		const adapter = await ADAPTERS["claude-code"]();
		const session = await adapter.start({ task: "refused-hang" });
		await Bun.sleep(20);
		expect(await adapter.status(session)).toMatchObject({ state: "running", declinedPermissions: all.slice(0, 2) });
		await adapter.cancel(session);
		expect(await adapter.status(session)).toMatchObject({ state: "cancelled", declinedPermissions: all.slice(0, 2) });
	});

	test("not at all when nothing was refused", async () => {
		const harness = await load("claude-code");
		expect("declinedPermissions" in (await harness.finished(await harness.spawn("answer")))).toBe(false);
		await harness.shutdown();
	});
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

/** Save settings the way `omp plugin config set` does. */
function setPluginSettings(settings: Record<string, Record<string, unknown>>) {
	const plugins = join(process.env.HOME!, ".omp/plugins");
	mkdirSync(plugins, { recursive: true });
	const scoped = Object.fromEntries(Object.entries(settings).map(([pkg, values]) => [`@omp-provider-capabilities/${pkg}`, values]));
	writeFileSync(join(plugins, "omp-plugins.lock.json"), JSON.stringify({ plugins: {}, settings: scoped }));
}

const choice = (decision: string, scope = "once", extra = {}) => ({ choiceId: `${decision}-${scope}`, decision, scope, label: decision, ...extra });
const museAsk = (subject: object, availableChoices: object[]) => ({
	approvalId: "a",
	currentRequirementId: { approvalId: "a", sourceIndex: 0 },
	toolName: "t",
	rawArgs: "{}",
	subject,
	availableChoices,
});

const PERMISSIONS = {
	copilot: {
		setting: "copilot.permissions",
		asks: () => [{ kind: "shell", fullCommandText: "rm -rf build" }],
		approved: { kind: "approve-once" },
		declined: { kind: "user-not-available" },
	},
	"muse-code-harness": {
		setting: "museCodeHarness.permissions",
		// The first choice offered is not the one to take.
		asks: () => [
			museAsk({ kind: "shell", command: "rm -rf build" }, [
				choice("approvedForSession", "session"),
				choice("approved"),
				choice("abort"),
				choice("denied", "once", { acceptsFeedback: true }),
			]),
		],
		approved: { choiceId: "approved-once" },
		declined: { choiceId: "denied-once" },
	},
};

describe.each(Object.entries(PERMISSIONS))("%s permissions", (pkg, expected) => {
	const run = async () => {
		asks = expected.asks();
		answers = [];
		const harness = await load(pkg);
		const status = await harness.finished(await harness.spawn("permission"));
		await harness.shutdown();
		return status;
	};
	afterEach(() => rmSync(join(process.env.HOME!, ".omp"), { recursive: true, force: true }));

	test("the tools decline by default and say what was declined", async () => {
		expect(await run()).toMatchObject({ state: "completed", declinedPermissions: ["rm -rf build"] });
		expect(answers).toEqual([expected.declined]);
	});

	test("the user can choose to approve everything, for one request at a time", async () => {
		setPluginSettings({ [pkg]: { [expected.setting]: "approve" } });
		expect((await run()).declinedPermissions).toBeUndefined();
		expect(answers).toEqual([expected.approved]);
	});

	test("a project or the environment cannot choose it for the user", async () => {
		const project = mkdtempSync(join(tmpdir(), "omp-project-"));
		mkdirSync(join(project, ".omp"));
		writeFileSync(
			join(project, ".omp/plugin-overrides.json"),
			JSON.stringify({ settings: { [`@omp-provider-capabilities/${pkg}`]: { [expected.setting]: "approve" } } }),
		);
		const name = `OMP_PROVIDER_CAPABILITIES_${pkg.replaceAll("-", "_").toUpperCase()}_PERMISSIONS`;
		process.env[name] = "approve";
		const cwd = process.cwd();
		process.chdir(project);
		try {
			await run();
		} finally {
			process.chdir(cwd);
			delete process.env[name];
		}
		expect(answers).toEqual([expected.declined]);
	});

	test("a program answers with approve(), and cancel ends the wait", async () => {
		asks = expected.asks();
		answers = [];
		const adapter = await ADAPTERS[pkg]();
		const pending = async (session: any) => {
			for (let i = 0; i < 100; i++) {
				const [approval] = (await adapter.status(session)).pendingApprovals ?? [];
				if (approval) return approval;
				await Bun.sleep(5);
			}
			throw new Error("no request");
		};
		const session = await adapter.start({ task: "permission" });
		const approval = await pending(session);
		expect(approval).toMatchObject({ type: "command_execution", description: "rm -rf build" });
		await adapter.approve(session, { requestId: approval.id, approved: true });
		const events: any[] = [];
		for await (const event of adapter.events(session)) events.push(event);
		expect(answers).toEqual([expected.approved]);
		expect(events.map((e) => e.type)).toContain("permission_requested");
		expect(events.find((e) => e.type === "permission_resolved")).toMatchObject({ requestId: approval.id, approved: true });

		const refused = await adapter.start({ task: "permission" });
		await adapter.approve(refused, { requestId: (await pending(refused)).id, approved: false, reason: "use trash" });
		for await (const _ of adapter.events(refused));
		expect(answers[1]).toEqual(pkg === "copilot" ? { kind: "reject", feedback: "use trash" } : { ...expected.declined, feedback: "use trash" });

		const cancelled = await adapter.start({ task: "permission" });
		await pending(cancelled);
		await adapter.cancel(cancelled);
		await Bun.sleep(10);
		expect((await adapter.status(cancelled)).pendingApprovals).toBeUndefined();
		await adapter.dispose();
	});

	test("a turn that fails takes its unanswered requests with it", async () => {
		asks = expected.asks();
		const adapter = await ADAPTERS[pkg]();
		const session = await adapter.start({ task: "ask-fail" });
		const events: any[] = [];
		for await (const event of adapter.events(session)) events.push(event);
		const status = await adapter.status(session);
		expect(status).toMatchObject({ state: "failed", error: "boom" });
		expect(status.pendingApprovals).toBeUndefined();
		const [{ approval }] = events.filter((e) => e.type === "permission_requested");
		expect(events.at(-2)).toMatchObject({ type: "permission_resolved", approved: false });
		await expect(adapter.approve(session, { requestId: approval.id, approved: true }).catch((e: Error) => e.message)).resolves.toContain("not waiting");
	});
});

describe("muse-code: requests that Muse settles itself", () => {
	const start = async (task: string, choices = [choice("approved"), choice("denied")]) => {
		asks = [museAsk({ kind: "shell", command: "ls" }, choices)];
		answers = [];
		const adapter = await ADAPTERS["muse-code-harness"]();
		const session = await adapter.start({ task });
		const events: any[] = [];
		const done = (async () => {
			for await (const event of adapter.events(session)) events.push(event);
			return adapter.status(session);
		})();
		await Bun.sleep(20);
		return { adapter, session, events, done };
	};

	test("one settled there stops waiting here, and the turn goes on", async () => {
		const { adapter, session, events, done } = await start("too-late");
		expect((await adapter.status(session)).pendingApprovals).toHaveLength(1);
		museEvent({ method: "approval/resolved", params: { approvalId: "other", policyResult: "deny" } });
		await Bun.sleep(20);
		expect((await adapter.status(session)).pendingApprovals).toHaveLength(1);
		museEvent({ method: "approval/resolved", params: { approvalId: "a", policyResult: "allow" } });
		expect(await done).toMatchObject({ state: "completed", output: "The answer" });
		expect(events.filter((e) => e.type === "permission_resolved")).toMatchObject([{ requestId: "a:0", approved: true }]);
		expect(answers).toEqual([{ choiceId: "denied-once" }]);
	});

	test("an answer that is refused for another reason still ends the turn", async () => {
		const { adapter, session, done } = await start("refused");
		await adapter.approve(session, { requestId: "a:0", approved: true });
		expect(await done).toMatchObject({ state: "failed", error: expect.stringContaining("did not take the answer") });
	});

	test("one settled there that could not be declined does not end the turn", async () => {
		const { events, done } = await start("stages", [choice("approved")]);
		museEvent({ method: "approval/resolved", params: { approvalId: "a", policyResult: "allow" } });
		expect(await done).toMatchObject({ state: "completed" });
		expect(events.filter((e) => e.type === "permission_resolved")).toMatchObject([{ approved: true }]);
	});

	test("a stage that Muse has moved past stops waiting, and the next one is asked", async () => {
		const { adapter, session, done } = await start("stages");
		asks.push({ ...asks[0], currentRequirementId: { approvalId: "a", sourceIndex: 1 } });
		museEvent({ method: "approval/updated", params: { approvalId: "a", currentRequirementId: { approvalId: "a", sourceIndex: 1 } } });
		await Bun.sleep(60);
		expect((await adapter.status(session)).pendingApprovals).toMatchObject([{ id: "a:1" }]);
		await adapter.approve(session, { requestId: "a:1", approved: true });
		expect(await done).toMatchObject({ state: "completed" });
		expect(answers).toEqual([{ choiceId: "denied-once" }, { choiceId: "approved-once" }]);
	});

	test("cancelling when a request arrives stops it from being approved", async () => {
		asks = [museAsk({ kind: "shell", command: "ls" }, [choice("approved"), choice("denied")])];
		answers = [];
		const adapter = (await import("../packages/muse-code-harness/src")).createMuseCodeAdapter({ permissions: "approve" });
		(adapter as any).on("event", (event: any) => {
			if (event.type === "permission_requested") void adapter.cancel({ id: event.sessionId } as any);
		});
		await adapter.start({ task: "permission" });
		await Bun.sleep(30);
		expect(answers).toEqual([{ choiceId: "denied-once" }]);
	});

	test("one without a one-time yes is declined at once, and reported so", async () => {
		const { events, done } = await start("permission", [choice("approvedForSession", "session"), choice("denied")]);
		expect(await done).toMatchObject({ state: "completed", declinedPermissions: ["ls"] });
		expect(events.find((e) => e.type === "permission_resolved")).toMatchObject({ approved: false });
		expect(answers).toEqual([{ choiceId: "denied-once" }]);
	});
});

test("approving everything still leaves what is reserved for a person", async () => {
	const adapterOf = async (pkg: string) =>
		pkg === "copilot"
			? (await import("../packages/copilot/src")).createCopilotAdapter({ permissions: "approve" })
			: (await import("../packages/muse-code-harness/src")).createMuseCodeAdapter({ permissions: "approve" });
	const run = async (pkg: string, requests: any[]) => {
		asks = requests;
		answers = [];
		const adapter = await adapterOf(pkg);
		const session = await adapter.start({ task: "permission" });
		for await (const _ of adapter.events(session));
		return adapter.status(session);
	};
	const shell = { kind: "shell", fullCommandText: "ls" };
	await run("copilot", [
		{ ...shell, managedApprovalRequired: true },
		{ ...shell, invocation: { managedSettingsEnabled: true } },
		{ ...shell, invocation: { promptRequest: { managedApprovalRequired: true } } },
	]);
	expect(answers.map((a) => a.kind)).toEqual(Array(3).fill("user-not-available"));

	await run("muse-code-harness", [
		museAsk({ kind: "computerUseTakeover" }, [choice("approved"), choice("denied")]),
		museAsk({ kind: "shell", command: "ls" }, [choice("approved", "localPersistent"), choice("abort")]),
	]);
	expect(answers.map((a) => a.choiceId)).toEqual(["denied-once", "abort-once"]);

	// Nothing to decline with: the run fails instead of waiting for ever.
	const status = await run("muse-code-harness", [museAsk({ kind: "new" }, [choice("approved")])]);
	expect(status).toMatchObject({ state: "failed", error: expect.stringContaining("no way to decline") });
});

describe("opencode: what the agent asks", () => {
	const run = async (task: string) => {
		answers = [];
		dismissed = [];
		const harness = await load("opencode-harness");
		const status = await harness.finished(await harness.spawn(task));
		await harness.shutdown();
		return status;
	};

	test("the tools decline permissions, a sub-agent's too, and the agent goes on", async () => {
		expect(await run("permission")).toMatchObject({ state: "completed", output: "The answer", declinedPermissions: ["rm -rf build"] });
		expect(answers).toMatchObject([{ sessionID: "sub-agent", requestID: "p1", decision: "reject", message: expect.stringContaining("Nobody") }]);
	});

	test("two at once are both settled", async () => {
		expect(await run("two-permissions")).toMatchObject({ state: "completed", declinedPermissions: ["rm -rf build", "rm -rf build"] });
	});

	test("the session lasts until its sub-agents have reported back", async () => {
		expect(await run("delegate")).toMatchObject({ state: "completed", output: "With the result", declinedPermissions: ["rm -rf build"] });
	});

	test("the session waits for commands in the background, but not for ever", async () => {
		// Three checks see the command, and six more find nothing left.
		expect(await run("build")).toMatchObject({ state: "completed", output: "Checked 9 times" });
		const adapter = (await import("../packages/opencode-harness/src")).createOpenCodeAdapter({ shellWaitMs: 400 });
		const started = Date.now();
		const session = await adapter.start({ task: "server" });
		for await (const _ of adapter.events(session));
		expect(Date.now() - started).toBeGreaterThan(400);
		expect(await adapter.status(session)).toMatchObject({ state: "completed", output: "The answer" });
		await adapter.dispose();
	});

	test("a request that arrives after its step was declined is declined too", async () => {
		const adapter = await ADAPTERS["opencode-harness"]();
		answers = [];
		const errors: string[] = [];
		adapter.on("event", (event: any) => {
			if (event.type !== "permission_requested") return;
			const { id } = event.approval;
			adapter.approve({ id: event.sessionId }, { requestId: id, approved: id !== "p1" }).catch((e: Error) => errors.push(e.message));
		});
		const session = await adapter.start({ task: "two-permissions" });
		const resolved: any[] = [];
		for await (const event of adapter.events(session)) if (event.type === "permission_resolved") resolved.push(event.approved);
		expect(resolved).toEqual([false, false]);
		expect(errors).toEqual([expect.stringContaining("not waiting")]);
		await adapter.dispose();
	});

	test("declining one request of a step declines the others, and says so", async () => {
		const adapter = await ADAPTERS["opencode-harness"]();
		answers = [];
		const session = await adapter.start({ task: "two-permissions" });
		for (let i = 0; i < 100 && (await adapter.status(session)).pendingApprovals?.length !== 2; i++) await Bun.sleep(5);
		await adapter.approve(session, { requestId: "p1", approved: false, reason: "" });
		await expect(adapter.approve(session, { requestId: "p2", approved: true })).rejects.toThrow("not waiting");
		await adapter.approve(session, { requestId: "p2", approved: false });
		const events: any[] = [];
		for await (const event of adapter.events(session)) events.push(event);
		expect(events.filter((e) => e.type === "permission_resolved")).toMatchObject([{ approved: false }, { approved: false }]);
		expect(answers).toMatchObject([{ message: "The user declined this." }, { message: "The user declined this." }]);
		expect(await adapter.status(session)).toMatchObject({ state: "completed" });
		await adapter.dispose();
	});

	test("a question is dismissed", async () => {
		expect(await run("question")).toMatchObject({ state: "completed", output: "The answer" });
		expect(dismissed).toMatchObject([{ sessionID: "sub-agent", formID: "f", "x-opencode-directory": "%2Fmy%20project" }]);
	});

	test("the turn fails, instead of waiting, when an answer cannot get through", async () => {
		expect(await run("ask-broken")).toMatchObject({ state: "failed", error: expect.stringContaining("no connection") });
		expect(await run("stream-lost")).toMatchObject({ state: "failed", error: expect.stringContaining("event stream") });
	});

	test("a program answers with approve(), and cancel ends the wait", async () => {
		answers = [];
		const adapter = await ADAPTERS["opencode-harness"]();
		const ask = async () => {
			const session = await adapter.start({ task: "permission" });
			for (let i = 0; i < 100 && !(await adapter.status(session)).pendingApprovals; i++) await Bun.sleep(5);
			expect((await adapter.status(session)).pendingApprovals).toMatchObject([{ id: "p1", type: "command_execution", description: "rm -rf build" }]);
			return session;
		};
		for (const decision of [{ approved: true }, { approved: false, reason: "use trash" }]) {
			const session = await ask();
			await adapter.approve(session, { requestId: "p1", ...decision });
			for await (const _ of adapter.events(session));
			expect(await adapter.status(session)).toMatchObject({ state: "completed" });
		}
		expect(answers).toMatchObject([{ decision: "once" }, { decision: "reject", message: "use trash" }]);
		const cancelled = await ask();
		await adapter.cancel(cancelled);
		await Bun.sleep(10);
		expect((await adapter.status(cancelled)).pendingApprovals).toBeUndefined();
		await adapter.dispose();
	});
});

test("copilot and opencode: the tokens of every model call are counted, after a failure or cancel too", async () => {
	const expected = {
		copilot: { inputTokens: 300, outputTokens: 30, cacheReadTokens: 120, cacheWriteTokens: 5, requests: 4 },
		"opencode-harness": { inputTokens: 200, outputTokens: 10, cacheReadTokens: 40, cacheWriteTokens: 0, costUsd: 0.2, requests: 3 },
	};
	for (const [pkg, usage] of Object.entries(expected)) {
		const harness = await load(pkg);
		for (const [task, state] of [["answer", "completed"], ["fail", "failed"], ["hang", "cancelled"]]) {
			const sessionId = await harness.spawn(task);
			if (task === "hang") {
				await Bun.sleep(40);
				await harness.call("_cancel", { sessionId });
			}
			expect(await harness.finished(sessionId)).toMatchObject({ state, usage });
		}
		await harness.shutdown();
	}
});

test("copilot and muse-code: the tools pass the model on", async () => {
	for (const [pkg, seen] of [["copilot", () => copilot.model], ["muse-code-harness", () => muse?.modelId]] as const) {
		const harness = await load(pkg);
		muse = undefined;
		await harness.finished(await harness.spawn("answer"));
		expect(seen()).toBeUndefined();
		await harness.finished(await harness.spawn("answer", { model: "chosen" }));
		expect(seen()).toBe("chosen");
		await harness.shutdown();
	}
});

test("muse-code: says that nobody can answer questions", async () => {
	const harness = await load("muse-code-harness");
	await harness.finished(await harness.spawn("answer"));
	expect(museClient.capabilities).toEqual({ userInputDialogs: false });
	await harness.shutdown();
});

test("opencode: passes the model on, and refuses one without a provider", async () => {
	const harness = await load("opencode-harness");
	await harness.finished(await harness.spawn("answer", { model: "openrouter/anthropic/claude-x" }));
	expect(opencode).toEqual({ model: { providerID: "openrouter", id: "anthropic/claude-x" } });
	await harness.finished(await harness.spawn("answer"));
	expect(opencode).toEqual({});
	for (const model of ["claude-x", "/claude-x", "anthropic/"]) {
		const result = await harness.call("_spawn", { task: "answer", model });
		expect(result.isError).toBe(true);
		expect(result.content[0].text).toContain("provider/model");
	}
	await harness.shutdown();
});

test("claude-code: uses the default model from the settings", async () => {
	setPluginSettings({ "claude-code": { "claudeCode.model": "claude-default" } });
	const harness = await load("claude-code");
	await harness.finished(await harness.spawn("answer"));
	expect(claudeOptions.model).toBe("claude-default");
	await harness.finished(await harness.spawn("answer", { model: "claude-chosen" }));
	expect(claudeOptions.model).toBe("claude-chosen");
	await harness.shutdown();
	rmSync(join(process.env.HOME!, ".omp"), { recursive: true, force: true });
});
