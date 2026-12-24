/**
 * The direct HTTP agents send tool calls and results back in each provider's
 * structured format, and a returned history can be continued.
 */
import { afterEach, describe, expect, test } from "bun:test";
import { AnthropicAgentSDK } from "../packages/anthropic/src/agent-sdk";
import { CloudflareAgentSDK } from "../packages/cloudflare/src/agent-sdk";
import type { AgentMessage, AgentTool } from "../packages/core/src/index";
import { DeepSeekAgentSDK } from "../packages/deepseek/src/agent-sdk";
import { DevinAgentSDK } from "../packages/devin/src/agent-sdk";
import { GoogleAgentSDK } from "../packages/google/src/agent-sdk";
import { JunieAgentSDK } from "../packages/junie/src/agent-sdk";
import { KiloAgentSDK } from "../packages/kilo/src/agent-sdk";
import { KimiAgentSDK } from "../packages/kimi/src/agent-sdk";
import { KiroAgentSDK } from "../packages/kiro/src/agent-sdk";
import { MetaAgentSDK } from "../packages/meta/src/agent-sdk";
import { MistralAgentSDK } from "../packages/mistral/src/agent-sdk";
import { OpenAIAgentSDK } from "../packages/openai/src/agent-sdk";
import { OpenRouterAgentSDK } from "../packages/openrouter/src/agent-sdk";
import { QwenAgentSDK } from "../packages/qwen/src/agent-sdk";
import { TogetherAgentSDK } from "../packages/together/src/agent-sdk";
import { xAIAgentSDK } from "../packages/xai/src/agent-sdk";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** Answer each request with the next reply, and record the request bodies. */
function mockReplies(...replies: unknown[]) {
  const bodies: any[] = [];
  globalThis.fetch = (async (_url: any, init: any) => {
    bodies.push(JSON.parse(init.body));
    return new Response(JSON.stringify(replies[bodies.length - 1] ?? {}));
  }) as any;
  return bodies;
}

const tools: AgentTool[] = [
  { name: "add", description: "Add", parameters: { type: "object" }, execute: async (i: any) => String(i.a + i.b) },
  {
    name: "fail",
    description: "Fail",
    parameters: { type: "object" },
    execute: async () => {
      throw new Error("boom");
    },
  },
];
const call = (id: string, name: string, args: string) => ({ id, type: "function", function: { name, arguments: args } });
const chat = (message: unknown, finish_reason = "stop") => ({
  choices: [{ finish_reason, message }],
  usage: { prompt_tokens: 10, completion_tokens: 5 },
});

/** Run the HTTP loop, past any installed vendor SDK. */
const run = (sdk: any, config: any, prompt = "hi") =>
  sdk.runViaDirectHTTP ? sdk.runViaDirectHTTP(prompt, config) : sdk.run(prompt, config);

const CHAT: any[] = [
  ...[
    DeepSeekAgentSDK, KiloAgentSDK, KimiAgentSDK, MetaAgentSDK,
    OpenRouterAgentSDK, QwenAgentSDK, TogetherAgentSDK,
  ].map((SDK: any) => new SDK("key")),
];

describe("Chat Completions agents", () => {
  for (const sdk of CHAT) {
    test(sdk.provider, async () => {
      const calls = [call("c1", "add", '{"a":1,"b":2}'), call("c2", "fail", "{}")];
      const bodies = mockReplies(
        chat({ role: "assistant", content: null, reasoning_content: "why", tool_calls: calls }, "tool_calls"),
        chat({ role: "assistant", content: "3" }),
      );
      const result = await run(sdk, { tools, instruction: "be brief" });
      expect(bodies[1].messages).toEqual([
        { role: "system", content: "be brief" },
        { role: "user", content: "hi" },
        { role: "assistant", content: "", reasoning_content: "why", tool_calls: calls },
        { role: "tool", tool_call_id: "c1", content: "3" },
        { role: "tool", tool_call_id: "c2", content: "Tool error: boom" },
      ]);
      expect(result).toMatchObject({ output: "3", toolCallCount: 2, usage: { totalTokens: 30 } });
      expect(result.error).toBeUndefined();
      expect(result.history.map((m: AgentMessage) => m.role)).toEqual(["user", "assistant", "tool", "tool", "assistant"]);
    });
  }
});

describe("Chat Completions endpoints without a reasoning field", () => {
  for (const sdk of [new CloudflareAgentSDK("account", "key"), new MistralAgentSDK("key")]) {
    test(sdk.provider, async () => {
      const content = [{ type: "thinking", thinking: [] }, { type: "text", text: "a" }];
      const calls = [call("c1", "add", '{"a":1,"b":2}')];
      const bodies = mockReplies(chat({ content, reasoning: "why", tool_calls: calls }), chat({ content }));
      const result = await run(sdk, { tools });
      expect(bodies[1].messages[1]).toEqual({ role: "assistant", content, tool_calls: calls });
      expect(result.output).toBe("a");
    });
  }

  test("tool arguments returned as an object are sent back as text", async () => {
    const tool_calls = [{ function: { name: "add", arguments: { a: 1, b: 2 } } }];
    const bodies = mockReplies(chat({ content: null, tool_calls }), chat({ content: "3" }));
    await run(new CloudflareAgentSDK("account", "key"), { tools });
    const [, assistant, result] = bodies[1].messages;
    expect(assistant.tool_calls[0].function.arguments).toBe('{"a":1,"b":2}');
    expect(result).toEqual({ role: "tool", tool_call_id: assistant.tool_calls[0].id, content: "3" });
  });
});

describe("Responses agents", () => {
  for (const sdk of [new OpenAIAgentSDK("key"), new xAIAgentSDK("key")]) {
    test(sdk.provider, async () => {
      const output = [
        { type: "reasoning", id: "rs_1", encrypted_content: "x", summary: [] },
        { type: "function_call", id: "fc_1", call_id: "c1", name: "add", arguments: '{"a":1,"b":2}' },
      ];
      const say = (text: string, phase?: string) => ({ type: "message", phase, content: [{ type: "output_text", text }] });
      const bodies = mockReplies(
        { status: "completed", output },
        { status: "completed", output: [say("working", "commentary"), say("3")] },
      );
      const result = await sdk.run("hi", { model: "", tools, instruction: "be brief" });
      expect(bodies[1].store).toBe(false);
      expect(bodies[1].tools[0]).toMatchObject({ type: "function", name: "add" });
      expect(bodies[1].input).toEqual([
        { role: "system", content: "be brief" },
        { role: "user", content: "hi" },
        ...output,
        { type: "function_call_output", call_id: "c1", output: "3" },
      ]);
      expect(result.output).toBe("3");
    });
  }

  test("a failed response is an error", async () => {
    mockReplies({ status: "failed", error: { message: "server_error" }, output: [] });
    expect((await new xAIAgentSDK("key").run("hi", { model: "" })).error).toContain("server_error");
  });
});

test("Anthropic sends blocks back unchanged and groups the results", async () => {
  const content = [
    { type: "thinking", thinking: "", signature: "sig" },
    { type: "tool_use", id: "t1", name: "add", input: { a: 1, b: 2 } },
    { type: "tool_use", id: "t2", name: "fail", input: {} },
  ];
  const bodies = mockReplies(
    { stop_reason: "tool_use", content },
    { stop_reason: "end_turn", content: [{ type: "text", text: "3" }] },
  );
  const result = await run(new AnthropicAgentSDK("key"), { tools });
  expect(bodies[1].messages).toEqual([
    { role: "user", content: "hi" },
    { role: "assistant", content },
    {
      role: "user",
      content: [
        { type: "tool_result", tool_use_id: "t1", content: "3" },
        { type: "tool_result", tool_use_id: "t2", content: "Tool error: boom", is_error: true },
      ],
    },
  ]);
  expect(result.output).toBe("3");
});

test("Anthropic thinking from an earlier run is not sent again", async () => {
  const content = [{ type: "thinking", thinking: "", signature: "sig" }, { type: "text", text: "a" }];
  const bodies = mockReplies({ stop_reason: "end_turn", content }, { stop_reason: "end_turn", content });
  const { history } = await run(new AnthropicAgentSDK("key"), {});
  await run(new AnthropicAgentSDK("key"), { history, instruction: "changed" }, "next");
  expect(bodies[1].messages[1]).toEqual({ role: "assistant", content: [{ type: "text", text: "a" }] });
});

for (const SDK of [DevinAgentSDK, JunieAgentSDK, KiroAgentSDK]) {
  test(`${SDK.name} sends nothing, because there is no public API`, async () => {
    const bodies = mockReplies();
    const sdk = new SDK("key");
    expect(sdk.isAvailable()).toBe(false);
    expect((await sdk.run("hi", { model: "" })).error).toContain("no public chat API");
    expect(bodies).toHaveLength(0);
  });
}

test("Anthropic reports a refusal", async () => {
  mockReplies({ stop_reason: "refusal", content: [] });
  expect((await run(new AnthropicAgentSDK("key"), {})).error).toContain("refused");
});

test("Google sends parts back with their signatures and ids", async () => {
  const parts = [
    { text: "thinking", thought: true },
    { functionCall: { id: "g1", name: "add", args: { a: 1, b: 2 } }, thoughtSignature: "sig" },
    { functionCall: { name: "fail" } },
  ];
  const bodies = mockReplies(
    { candidates: [{ content: { role: "model", parts }, finishReason: "STOP" }] },
    { candidates: [{ content: { role: "model", parts: [{ text: "3" }] }, finishReason: "STOP" }] },
  );
  const result = await run(new GoogleAgentSDK("key"), { tools, instruction: "be brief" });
  expect(bodies[1].systemInstruction).toEqual({ parts: [{ text: "be brief" }] });
  expect(bodies[1].contents).toEqual([
    { role: "user", parts: [{ text: "hi" }] },
    { role: "model", parts },
    {
      role: "user",
      parts: [
        { functionResponse: { id: "g1", name: "add", response: { output: "3" } } },
        { functionResponse: { name: "fail", response: { error: "Tool error: boom" } } },
      ],
    },
  ]);
  expect(result.output).toBe("3");
});

describe("continuing a history", () => {
  const turn = chat({ role: "assistant", content: "", reasoning_content: "why", tool_calls: [call("c1", "add", '{"a":1,"b":2}')] });

  test("with another provider converts the calls and drops foreign reasoning", async () => {
    mockReplies(turn, chat({ content: "3" }));
    const { history } = await run(new DeepSeekAgentSDK("key"), { tools });

    const bodies = mockReplies({ content: [{ type: "text", text: "ok" }] });
    await run(new AnthropicAgentSDK("key"), { history }, "next");
    expect(bodies[0].messages).toEqual([
      { role: "user", content: "hi" },
      { role: "assistant", content: [{ type: "tool_use", id: "c1", name: "add", input: { a: 1, b: 2 } }] },
      { role: "user", content: [{ type: "tool_result", tool_use_id: "c1", content: "3" }] },
      { role: "assistant", content: "3" },
      { role: "user", content: "next" },
    ]);
  });

  test("repairs calls without results and results without calls", async () => {
    const bodies = mockReplies(chat({ content: "ok" }));
    const history: AgentMessage[] = [
      { role: "tool", content: "old", toolCallId: "gone", toolName: "add" },
      { role: "assistant", content: "", toolCalls: [{ id: "c1", name: "add", arguments: "{}" }] },
    ];
    await run(new KimiAgentSDK("key"), { history });
    expect(bodies[0].messages).toEqual([
      { role: "user", content: "Result of tool add: old" },
      { role: "assistant", content: "", tool_calls: [call("c1", "add", "{}")] },
      { role: "tool", tool_call_id: "c1", content: "This tool was not run." },
      { role: "user", content: "hi" },
    ]);
  });
});

test("DeepSeek turns thinking off when earlier turns lack its reasoning", async () => {
  const bodies = mockReplies(chat({ content: "a" }), chat({ content: "b" }));
  const sdk = new DeepSeekAgentSDK("key");
  const { history } = await sdk.run("hi", { model: "", tools });
  await sdk.run("next", { model: "", tools, history: [...history, { role: "assistant", content: "foreign" }] });
  expect(bodies[0].thinking).toBeUndefined();
  expect(bodies[1].thinking).toEqual({ type: "disabled" });
});

describe("the loop stops with an error", () => {
  const sdk = new DeepSeekAgentSDK("key");
  const looping = chat({ tool_calls: [call("c1", "add", '{"a":1,"b":2}')] });

  test("after maxTurns", async () => {
    mockReplies(looping, looping);
    const result = await sdk.run("hi", { model: "", tools, maxTurns: 2 });
    expect(result.error).toContain("2 turns");
    expect(result.toolCallCount).toBe(2);
  });

  test("when the output limit cuts a tool call", async () => {
    mockReplies(chat({ tool_calls: [call("c1", "add", '{"a":1')] }, "length"));
    const result = await sdk.run("hi", { model: "", tools });
    expect(result.error).toContain("output limit");
    expect(result.toolCallCount).toBe(0);
  });

  test("on an HTTP error", async () => {
    globalThis.fetch = (async () => new Response("bad", { status: 400 })) as any;
    expect((await sdk.run("hi", { model: "" })).error).toBe("DeepSeek API error: 400 bad");
  });
});

test("malformed arguments are reported to the model", async () => {
  const bodies = mockReplies(chat({ tool_calls: [call("c1", "add", "{oops")] }), chat({ content: "sorry" }));
  await new DeepSeekAgentSDK("key").run("hi", { model: "", tools });
  expect(bodies[1].messages.at(-1).content).toContain("Tool error");
});

describe("responses that failed", () => {
  const deepseek = (reply: unknown) => {
    const bodies = mockReplies(reply);
    return run(new DeepSeekAgentSDK("k"), { tools }).then((result: any) => ({ ...result, requests: bodies.length }));
  };

  test("tools do not run when the provider reports a failure", async () => {
    const message = { content: "Let me", tool_calls: [call("c1", "add", '{"a":1,"b":2}')] };
    const result = await deepseek(chat(message, "insufficient_system_resource"));
    expect(result).toMatchObject({ requests: 1, toolCallCount: 0, output: "Let me" });
    expect(result.error).toContain("insufficient_system_resource");
  });

  test("a cut-off answer is returned with an error", async () => {
    const result = await deepseek(chat({ content: "Half" }, "length"));
    expect(result.output).toBe("Half");
    expect(result.error).toContain("incomplete");
  });

  test("an error inside a 200 response is reported", async () => {
    expect((await deepseek({ error: { code: 429, message: "Slow down" } })).error).toContain("429 Slow down");
    const partial = { choices: [{ message: { content: "par" }, error: { code: 502, message: "Provider died" } }] };
    expect((await deepseek(partial)).error).toContain("Provider died");
  });

  test("Google safety stops are errors", async () => {
    mockReplies({ candidates: [{ finishReason: "SAFETY", content: { parts: [{ text: "Let me" }] } }] });
    expect((await run(new GoogleAgentSDK("k"), { tools })).error).toContain("SAFETY");
  });
});

describe("histories from other providers", () => {
  const history: AgentMessage[] = [1, 2].flatMap((n) => [
    { role: "user", content: `q${n}` },
    { role: "assistant", content: "", toolCalls: [{ id: "search:0", name: "add", arguments: "{}" }] },
    { role: "tool", content: `r${n}`, toolCallId: "search:0", toolName: "add" },
    { role: "assistant", content: `a${n}` },
  ]);

  test("Anthropic gets valid, unique call ids that match their results", async () => {
    const [body] = [mockReplies({ content: [{ type: "text", text: "ok" }] })];
    await run(new AnthropicAgentSDK("k"), { history });
    const blocks = body[0].messages.flatMap((m: any) => (Array.isArray(m.content) ? m.content : []));
    const uses = blocks.filter((b: any) => b.type === "tool_use").map((b: any) => b.id);
    expect(uses).toEqual(["omp_0", "omp_1"]);
    expect(blocks.filter((b: any) => b.type === "tool_result").map((b: any) => b.tool_use_id)).toEqual(uses);
  });

  test("Mistral gets nine-character ids", async () => {
    const bodies = mockReplies(chat({ content: "ok" }));
    await run(new MistralAgentSDK("k"), { history });
    const ids = bodies[0].messages.filter((m: any) => m.role === "tool").map((m: any) => m.tool_call_id);
    expect(ids).toEqual(["omp000000", "omp000001"]);
  });

  test("empty assistant messages from older versions are left out", async () => {
    const bodies = mockReplies(chat({ content: "ok" }));
    const old: AgentMessage[] = [{ role: "user", content: "q" }, { role: "assistant", content: "" }, { role: "assistant", content: "a" }];
    await run(new KimiAgentSDK("k"), { history: old });
    expect(bodies[0].messages.map((m: any) => m.content)).toEqual(["q", "a", "hi"]);
  });
});

test("every provider package exports its agent class", async () => {
  for (const [name, SDK] of Object.entries({
    anthropic: AnthropicAgentSDK,
    cloudflare: CloudflareAgentSDK,
    deepseek: DeepSeekAgentSDK,
    google: GoogleAgentSDK,
    kilo: KiloAgentSDK,
    kimi: KimiAgentSDK,
    meta: MetaAgentSDK,
    mistral: MistralAgentSDK,
    openai: OpenAIAgentSDK,
    openrouter: OpenRouterAgentSDK,
    qwen: QwenAgentSDK,
    together: TogetherAgentSDK,
    xai: xAIAgentSDK,
  })) {
    const root = await import(`../packages/${name}/src/index`);
    expect(root[SDK.name] as unknown).toBe(SDK);
  }
});

test("two calls with the same id keep their own results", async () => {
  const history: AgentMessage[] = [
    { role: "user", content: "q" },
    { role: "assistant", content: "\n", toolCalls: ["1", "2"].map((a) => ({ id: "c1", name: "add", arguments: `{"a":${a}}` })) },
    { role: "tool", content: "one", toolCallId: "c1" },
    { role: "tool", content: "two", toolCallId: "c1" },
  ];
  const bodies = mockReplies({ content: [{ type: "text", text: "ok" }] });
  await run(new AnthropicAgentSDK("k"), { history });
  const [, assistant, results] = bodies[0].messages;
  expect(assistant.content.map((block: any) => [block.type, block.id])).toEqual([["tool_use", "c1"], ["tool_use", "omp_0"]]);
  expect(results.content.map((block: any) => [block.tool_use_id, block.content])).toEqual([["c1", "one"], ["omp_0", "two"]]);
});

test("Cloudflare's error envelope is reported", async () => {
  mockReplies({ result: null, success: false, errors: [{ code: 7009, message: "Upstream" }] });
  expect((await run(new CloudflareAgentSDK("k", "a"), {})).error).toContain("7009 Upstream");
});
