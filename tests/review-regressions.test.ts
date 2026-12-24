import { afterEach, describe, expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AnthropicAgentSDK } from "../packages/anthropic/src/agent-sdk";
import { AnthropicBatchClient } from "../packages/anthropic/src/batch-client";
import { AnthropicDirectHttpClient, DEFAULT_DIRECT_HTTP_CONFIG } from "../packages/anthropic/src/direct-http";
import { CloudflareBatchClient } from "../packages/cloudflare/src/index";
import { BatchJobStatus } from "../packages/core/src/batch/state-machine";
import { BatchStore } from "../packages/core/src/batch/persistence";
import { DeepSeekAgentSDK } from "../packages/deepseek/src/agent-sdk";
import { KimiAgentSDK } from "../packages/kimi/src/agent-sdk";
import { buildOpenAIServerTools } from "../packages/openai/src/index";
import { OpenRouterAgentSDK } from "../packages/openrouter/src/agent-sdk";
import { toResponsesInput } from "../packages/openrouter/src/index";
import { QwenAgentSDK } from "../packages/qwen/src/agent-sdk";
import { buildXaiServerTools } from "../packages/xai/src/index";

const realFetch = globalThis.fetch;
const tempStore = () => join(mkdtempSync(join(tmpdir(), "store-")), "batch.json");
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** Replace fetch; `reply` gets the URL and the parsed body. */
function mockFetch(reply: (url: string, body: any) => unknown): Array<{ url: string; body: any }> {
  const calls: Array<{ url: string; body: any }> = [];
  globalThis.fetch = (async (url: any, init?: any) => {
    const body = init?.body ? JSON.parse(init.body) : undefined;
    calls.push({ url: String(url), body });
    const out = reply(String(url), body);
    return new Response(typeof out === "string" ? out : JSON.stringify(out));
  }) as typeof fetch;
  return calls;
}

describe("MCP allow-lists", () => {
  const server = { serverLabel: "docs", serverUrl: "https://mcp.example.com" };
  for (const [name, build] of [
    ["openai", buildOpenAIServerTools],
    ["xai", buildXaiServerTools],
  ] as const) {
    test(`${name}: an empty list is rejected, an omitted one is unrestricted`, () => {
      const run = (allowedTools?: string[]) => build({ mcpServers: [{ ...server, allowedTools }] } as any);
      expect(() => run([])).toThrow("empty allowedTools");
      expect(run()[0]).not.toHaveProperty("allowed_tools");
      expect(run(["search"])[0].allowed_tools).toEqual(["search"]);
    });
  }
});

describe("Cloudflare batch model id", () => {
  const request = (model: string) => [{ id: "a", model, messages: [{ role: "user", content: "hi" }] }];
  for (const model of ["../../../accounts", "@cf/../x", "@cf/meta/x?y=1", "@cf/meta/x#y", "gpt-6"]) {
    test(`rejects ${model} without a request`, async () => {
      const calls = mockFetch(() => ({}));
      await expect(new CloudflareBatchClient("acct", "key", new BatchStore(tempStore())).submit(request(model))).rejects.toThrow(
        "Invalid Workers AI model id",
      );
      expect(calls).toHaveLength(0);
    });
  }
  test("accepts a catalog id", async () => {
    const calls = mockFetch(() => ({ result: { request_id: "r1" } }));
    await new CloudflareBatchClient("acct", "key", new BatchStore(tempStore())).submit(
      request("@cf/meta/llama-3.3-70b-instruct-fp8-fast"),
    );
    expect(calls[0].url).toContain("/ai/run/@cf/meta/llama-3.3-70b-instruct-fp8-fast?queueRequest=true");
  });
});

test("OpenRouter replays assistant turns as Responses output items", () => {
  const input = toResponsesInput([
    { role: "user", content: "a" },
    { role: "assistant", content: "b" },
  ]);
  expect(input[0]).toEqual({ type: "message", role: "user", content: [{ type: "input_text", text: "a" }] });
  expect(input[1]).toEqual({
    type: "message",
    role: "assistant",
    id: "msg_1",
    status: "completed",
    content: [{ type: "output_text", text: "b", annotations: [] }],
  });
});

describe("agent loops stop on an empty turn", () => {
  for (const SDK of [DeepSeekAgentSDK, KimiAgentSDK, QwenAgentSDK, OpenRouterAgentSDK]) {
    test(SDK.name, async () => {
      const calls = mockFetch(() => ({ choices: [{ finish_reason: "length", message: { content: "" } }] }));
      const result = await new SDK("key").run({ maxTurns: 5 } as any, "hi");
      expect(calls).toHaveLength(1);
      expect(result.error).toContain("finish_reason: length");
    });
  }
});

test("Anthropic HTTP fallback returns the final turn's text", async () => {
  let turn = 0;
  mockFetch(() =>
    turn++ === 0
      ? { content: [{ type: "text", text: "looking" }, { type: "tool_use", id: "t", name: "x", input: {} }] }
      : { content: [{ type: "text", text: "the answer" }] },
  );
  const sdk = new AnthropicAgentSDK("key") as any;
  const result = await sdk.runViaDirectHTTP("hi", { maxTurns: 5 }, []);
  expect(result.output).toBe("the answer");
});

describe("Anthropic batch lifecycle", () => {
  const request = [{ id: "a", model: "claude-opus-5-6", messages: [{ role: "user", content: "hi" }] }];
  const line = JSON.stringify({ custom_id: "a", result: { type: "succeeded", message: { content: [] } } });
  const setup = async () => {
    const store = new BatchStore(tempStore());
    let processing = "ended";
    mockFetch((url) =>
      url.endsWith("/results") ? line : url.includes("/batches/") ? { processing_status: processing } : { id: "b1" },
    );
    const client = new AnthropicBatchClient("key", store);
    const job = await client.submit(request);
    return { store, client, job };
  };

  test("a batch that ended before the first poll completes", async () => {
    const { store, client, job } = await setup();
    expect(await client.status(job.id)).toBe(BatchJobStatus.PROCESSING);
    expect(store.getJob(job.id)?.status).toBe(BatchJobStatus.PROCESSING);
    await client.collect(job.id);
    expect(store.getJob(job.id)?.status).toBe(BatchJobStatus.COMPLETED);
  });

  test("collect works without a poll", async () => {
    const { store, client, job } = await setup();
    await client.collect(job.id);
    expect(store.getJob(job.id)?.status).toBe(BatchJobStatus.COMPLETED);
  });

  test("a cancelled batch reaches CANCELLED and keeps its results", async () => {
    const { store, client, job } = await setup();
    await client.cancel(job.id);
    expect(await client.status(job.id)).toBe(BatchJobStatus.CANCELLED);
    expect(await client.collect(job.id)).toHaveLength(1);
    expect(store.getJob(job.id)?.status).toBe(BatchJobStatus.CANCELLED);
  });
});

test("Anthropic direct calls carry content blocks and the container", async () => {
  const calls = mockFetch(() => ({}));
  const client = new AnthropicDirectHttpClient(
    { baseUrl: "https://api.anthropic.com", apiKeySource: "environment", envVar: "REVIEW_TEST_KEY" },
    { ...DEFAULT_DIRECT_HTTP_CONFIG, programmaticTools: { enabled: true } },
  );
  process.env.REVIEW_TEST_KEY = "key";
  const messages = [
    { role: "user", content: "hi" },
    { role: "assistant", content: [{ type: "tool_use", id: "t", name: "x", input: {} }] },
    { role: "user", content: [{ type: "tool_result", tool_use_id: "t", content: "42" }] },
  ];
  await client.sendMessage(messages, "claude-opus-5-6", 16000, { container: "container_1" });
  delete process.env.REVIEW_TEST_KEY;
  expect(calls[0].body.messages).toEqual(messages);
  expect(calls[0].body.container).toBe("container_1");
});
