/** The limits checked for each provider's batches, and that input over them never leaves the machine. */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as z from "zod";
import anthropic from "../packages/anthropic/src/index";
import cloudflare from "../packages/cloudflare/src/index";
import { BatchClient, type BatchLimits, type BatchRequest } from "../packages/core/src/index";
import mistral from "../packages/mistral/src/index";
import openai from "../packages/openai/src/index";
import openrouter from "../packages/openrouter/src/index";
import qwen from "../packages/qwen/src/index";
import together from "../packages/together/src/index";
import xai from "../packages/xai/src/index";

const MB = 1024 * 1024;
const PROVIDERS: Array<[string, (pi: any) => void, BatchLimits]> = [
  ["anthropic", anthropic, { maxRequests: 100_000, maxBytes: 256 * MB, idPattern: /^[a-zA-Z0-9_-]{1,64}$/ }],
  ["openai", openai, { maxRequests: 50_000, maxBytes: 200 * MB, singleModel: true }],
  ["xai", xai, { maxRequests: 50_000, maxBytes: 50 * MB }],
  ["mistral", mistral, { maxRequests: 1_000_000, maxBytes: 512 * MB, singleModel: true }],
  ["qwen", qwen, { maxRequests: 50_000, maxBytes: 500 * MB, maxIdLength: 256, singleModel: true }],
  ["together", together, { maxRequests: 50_000, maxBytes: 100 * MB, maxIdLength: 64, singleModel: true }],
  ["openrouter", openrouter, { maxBytes: 200 * MB, singleModel: true }],
  ["cloudflare", cloudflare, { maxBytes: 10 * MB, singleModel: true }],
];

const KEYS = ["ANTHROPIC_API_KEY", "OPENAI_API_KEY", "XAI_API_KEY", "MISTRAL_API_KEY", "OPENROUTER_API_KEY"].concat(
  ["DASHSCOPE_API_KEY", "TOGETHER_API_KEY", "CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"],
);
const real = { fetch: globalThis.fetch, cwd: process.cwd(), env: { ...process.env }, submit: BatchClient.prototype.submit };
let dir: string;
/** Bodies sent to the provider. */
let sent: unknown[];

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "limits-"));
  process.chdir(dir); // The store file is relative to the working directory.
  for (const key of KEYS) process.env[key] = "k";
  sent = [];
  globalThis.fetch = (async (_url: unknown, init: RequestInit) => {
    sent.push(init.body);
    // Every id field a provider answers with.
    return Response.json({ id: "x", batch_id: "x", request_id: "x", result: { request_id: "x" }, job: { id: "x" } });
  }) as unknown as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = real.fetch;
  BatchClient.prototype.submit = real.submit;
  process.chdir(real.cwd);
  for (const key of KEYS) {
    if (real.env[key] === undefined) delete process.env[key];
    else process.env[key] = real.env[key];
  }
  rmSync(dir, { recursive: true, force: true });
});

const MODEL = "@cf/openai/gpt-oss-20b"; // The only shape Cloudflare accepts; the others take any name.
const request = (id: string, model = MODEL): BatchRequest => ({ id, model, messages: [{ role: "user", content: "é" }] });

/** The client that the extension's own submit tool uses. */
async function clientOf(name: string, extension: (pi: any) => void): Promise<any> {
  const tools: Record<string, any> = {};
  const handlers: Record<string, any> = {};
  extension({
    zod: z,
    logger: { debug() {} },
    on: (event: string, handler: any) => (handlers[event] = handler),
    registerTool: (tool: any) => (tools[tool.name] = tool),
  });
  await handlers.session_start({}, {});
  let client: BatchClient | undefined;
  BatchClient.prototype.submit = async function (this: BatchClient) {
    client = this;
    throw new Error("only the client is wanted");
  };
  await tools[`${name}_batch_submit`].execute("id", { requests: [request("a")] }, undefined, undefined, {});
  BatchClient.prototype.submit = real.submit;
  if (!client) throw new Error(`${name} submitted nothing`);
  return client;
}

/** Size of the batch input in what was sent first: the uploaded file, or the request body. */
async function inputSize(): Promise<number> {
  const body = sent[0];
  if (!(body instanceof FormData)) return Buffer.byteLength(body as string);
  const file = [...body.values()].find((value) => typeof value !== "string") as unknown as Blob;
  return file.size;
}

describe("batch limits", () => {
  for (const [name, extension, limits] of PROVIDERS) {
    describe(name, () => {
      test("checks exactly these limits", async () => {
        expect((await clientOf(name, extension)).limits).toEqual(limits);
      });

      test("input size: the last byte allowed is sent, one more is refused", async () => {
        const client = await clientOf(name, extension);
        await client.submit([request("a")]);
        const size = await inputSize();
        expect(size).toBeGreaterThan(0);

        client.limits.maxBytes = size;
        await client.submit([request("a")]);
        sent = [];
        client.limits.maxBytes = size - 1;
        await expect(client.submit([request("a")])).rejects.toThrow(`limited to ${(size - 1) / MB} MB of input`);
        expect(sent).toEqual([]);
      });

      // The full number of requests, without building the input.
      const { maxRequests, maxIdLength } = limits;
      if (maxRequests !== undefined) test("request count: the maximum passes, one more is refused", async () => {
        const client = await clientOf(name, extension);
        const requests = Array.from({ length: maxRequests }, (_, i) => ({ id: `${i}`, model: MODEL, messages: [] }));
        client.validate(requests);
        requests.push({ id: "extra", model: MODEL, messages: [] });
        await expect(client.submit(requests)).rejects.toThrow(`limited to ${maxRequests} requests`);
        expect(sent).toEqual([]);
      });

      if (maxIdLength !== undefined) test("id length: the longest passes, one more character is refused", async () => {
        const client = await clientOf(name, extension);
        await client.submit([request("i".repeat(maxIdLength))]);
        sent = [];
        await expect(client.submit([request("i".repeat(maxIdLength + 1))])).rejects.toThrow(`limited to ${maxIdLength} characters`);
        expect(sent).toEqual([]);
      });

      if (name === "anthropic") test("id characters: letters, digits, - and _ pass, up to 64; others are refused", async () => {
        const client = await clientOf(name, extension);
        await client.submit([request("aZ09_-"), request("i".repeat(64))]);
        sent = [];
        for (const id of ["i".repeat(65), "a.b", "a b", "é", "a\n"]) {
          await expect(client.submit([request(id)])).rejects.toThrow("request ids must match");
        }
        expect(sent).toEqual([]);
      });

      test(`two models in one batch are ${limits.singleModel ? "refused" : "sent"}`, async () => {
        const client = await clientOf(name, extension);
        const submitting = client.submit([request("a"), request("b", `${MODEL}-2`)]);
        if (limits.singleModel) await expect(submitting).rejects.toThrow("exactly one model");
        else await submitting;
        expect(sent.length > 0).toBe(!limits.singleModel);
      });

      test("an empty batch, an empty id and a repeated id are refused", async () => {
        const client = await clientOf(name, extension);
        await expect(client.submit([])).rejects.toThrow("at least one request");
        await expect(client.submit([request("")])).rejects.toThrow("needs an id");
        await expect(client.submit([request("a"), request("a")])).rejects.toThrow("Duplicate");
        expect(sent).toEqual([]);
      });
    });
  }
});
