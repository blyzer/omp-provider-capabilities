/** What a job looks like after each way a provider can fail: on submitting, checking, downloading and cancelling. */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AnthropicBatchClient } from "../packages/anthropic/src/batch-client";
import { CloudflareBatchClient } from "../packages/cloudflare/src/batch-client";
import { BatchJobStatus as S, BatchStore, OpenAICompatibleBatchClient, type BatchClient } from "../packages/core/src/index";
import { MistralBatchClient } from "../packages/mistral/src/batch-client";
import { OpenAIBatchClient } from "../packages/openai/src/batch-client";
import { OpenRouterBatchClient } from "../packages/openrouter/src/batch-client";
import { TogetherBatchClient } from "../packages/together/src/batch-client";
import { XaiBatchClient } from "../packages/xai/src/batch-client";

const CLIENTS: Record<string, (store: BatchStore) => BatchClient> = {
  anthropic: (s) => new AnthropicBatchClient("k", s),
  openai: (s) => new OpenAIBatchClient("k", s),
  xai: (s) => new XaiBatchClient("k", s),
  mistral: (s) => new MistralBatchClient("k", s),
  together: (s) => new TogetherBatchClient("k", s),
  openrouter: (s) => new OpenRouterBatchClient("k", s),
  cloudflare: (s) => new CloudflareBatchClient("k", "acct", s),
  qwen: (s) => new OpenAICompatibleBatchClient({ baseUrl: "https://q.example", apiKey: "k" }, s, "qwen"),
};

type Reply = () => Response;
const json = (body: unknown, status = 200): Reply => () => Response.json(body, { status });
const text = (body: string): Reply => () => new Response(body);
const thrown = (error: Error): Reply => () => {
  throw error;
};
const unknownHost = () => Object.assign(new Error("unknown host"), { code: "ENOTFOUND" });
const lostConnection = () => Object.assign(new Error("socket closed"), { code: "ECONNRESET" });

/** The provider said no, or was never reached: no batch exists. */
const REFUSED: Record<string, Reply> = {
  "400": json({ error: { message: "bad input" } }, 400),
  "401": json({ error: { message: "bad key" } }, 401),
  "429": json({ error: { message: "slow down" } }, 429),
  "an unknown host": thrown(unknownHost()),
};
/** The batch may exist. */
const UNCLEAR: Record<string, Reply> = {
  "408": json({}, 408),
  "500": json({}, 500),
  "502": json("bad gateway", 502),
  "a timeout": thrown(new DOMException("timed out", "TimeoutError")),
  "a lost connection": thrown(lostConnection()),
  HTML: text("<html>hi</html>"),
  "a cut-off reply": text('{"id":"b","sta'),
  "{}": json({}),
  null: json(null),
  "[]": json([]),
};
/** Replies to a status check that name no known state. */
const UNKNOWN_STATE: Record<string, Reply> = Object.fromEntries(
  ["sleeping", "constructor", "toString", "__proto__", "", null].map((status) => [
    `status ${JSON.stringify(status)}`,
    json({ id: "b", status, processing_status: status, result: { status }, state: { num_requests: 5, num_pending: 1 } }),
  ]),
);

const real = globalThis.fetch;
let dir: string;
let store: BatchStore;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "faults-"));
  store = new BatchStore(join(dir, "store.json"));
});
afterEach(() => {
  globalThis.fetch = real;
  rmSync(dir, { recursive: true, force: true });
});

const isUpload = (url: string) => /\/files(\/upload)?$/.test(url);
/** Answer every call with `reply`, except uploads, which work. */
function serve(reply: (url: string) => Response): string[] {
  const urls: string[] = [];
  globalThis.fetch = (async (input: unknown) => {
    const url = String(input);
    urls.push(url);
    return isUpload(url) ? Response.json({ id: "file" }) : reply(url);
  }) as unknown as typeof fetch;
  return urls;
}

const MODEL = "@cf/openai/gpt-oss-20b"; // The only shape Cloudflare accepts; the others take any name.
const requests = ["1", "2"].map((id) => ({ id, model: MODEL, messages: [{ role: "user", content: "x" }] }));
const running = (provider: string) =>
  store.createJob({
    provider, status: S.SUBMITTED, requests, results: [], maxRetries: 1, inputHash: "", providerBatchId: "b",
  });
const failure = (promise: Promise<unknown>): Promise<Error> =>
  promise.then(
    () => {
      throw new Error("this should have failed");
    },
    (error) => error,
  );

for (const [name, make] of Object.entries(CLIENTS)) {
  describe(name, () => {
    for (const [fault, reply] of Object.entries(REFUSED)) test(`submit, ${fault}: failed`, async () => {
      serve(reply);
      const error = await failure(make(store).submit(requests));
      expect(error.message).not.toContain("dashboard");
      expect(store.listJobs()).toMatchObject([{ status: S.FAILED, error: error.message }]);
    });

    for (const [fault, reply] of Object.entries(UNCLEAR)) test(`submit, ${fault}: outcome unknown, sent once`, async () => {
      const urls = serve(reply);
      const error = await failure(make(store).submit(requests));
      expect(error.message).toContain(`Check the ${name} dashboard before submitting it again`);
      expect(store.listJobs()).toMatchObject([{ status: S.SUBMITTING, warning: error.message }]);
      expect(urls.filter((url) => !isUpload(url))).toHaveLength(1);
    });

    const faults = { ...REFUSED, ...UNCLEAR, ...UNKNOWN_STATE };
    for (const [fault, reply] of Object.entries(faults)) test(`check, ${fault}: the job stays open`, async () => {
      const client = make(store);
      const { id } = running(name);
      serve(reply);
      await client.status(id).catch(() => {});
      await client.collect(id).catch(() => {});
      const job = store.getJob(id)!;
      expect([S.SUBMITTED, S.PROCESSING]).toContain(job.status);
      expect(job.results).toEqual([]);
      expect(job.resultsReady).toBeFalsy();
    });

    test("check: a job that has ended is not asked about, even one without a batch", async () => {
      const urls = serve(json({}, 500));
      for (const status of [S.COMPLETED, S.PARTIALLY_COMPLETED, S.FAILED, S.CANCELLED, S.EXPIRED]) {
        const { id } = store.createJob({ provider: name, status, requests, results: [], maxRetries: 1, inputHash: "" });
        expect(await make(store).status(id)).toBe(status);
      }
      expect(urls).toEqual([]);
    });

    test("cancel: a finished job is refused without asking the provider", async () => {
      const urls = serve(json({}));
      for (const status of [S.COMPLETED, S.PARTIALLY_COMPLETED, S.FAILED, S.CANCELLED, S.EXPIRED]) {
        const { id } = store.createJob({ provider: name, status, requests, results: [], maxRetries: 1, inputHash: "", providerBatchId: "b" });
        expect((await failure(make(store).cancel(id))).message).toContain("already ended");
      }
      const { id } = running(name);
      store.updateJob(id, { resultsReady: true });
      expect((await failure(make(store).cancel(id))).message).toContain("already ended");
      expect(urls).toEqual([]);
    });
  });
}

/** Two ways to download: a file named by the batch, and an address that follows from its id. */
const DOWNLOADS: Record<string, { ended: object; isResults(url: string): boolean; line(id: string): object }> = {
  openai: {
    ended: { id: "b", status: "completed", output_file_id: "f" },
    isResults: (url) => url.endsWith("/content"),
    line: (id) => ({ custom_id: id, response: { status_code: 200, body: { choices: [] } } }),
  },
  anthropic: {
    ended: { id: "b", processing_status: "ended" },
    isResults: (url) => url.endsWith("/results"),
    line: (id) => ({ custom_id: id, result: { type: "succeeded", message: { content: [] } } }),
  },
};

for (const [name, { ended, isResults, line }] of Object.entries(DOWNLOADS)) {
  describe(`${name} download`, () => {
    const collect = (id: string, reply: Reply) => {
      serve((url) => (isResults(url) ? reply() : Response.json(ended)));
      return CLIENTS[name](store).collect(id);
    };
    const first = JSON.stringify(line("1"));
    const whole = text(requests.map(({ id }) => JSON.stringify(line(id))).join("\n"));

    const retried: Record<string, Reply> = {
      "401": json({}, 401),
      "500": json({}, 500),
      "a timeout": UNCLEAR["a timeout"],
      HTML: UNCLEAR.HTML,
      "cut off inside a line": text(`${first}\n{"custom_id":"2","re`),
    };
    for (const [fault, reply] of Object.entries(retried)) test(`${fault}: nothing is saved and a retry works`, async () => {
      const { id } = running(name);
      await failure(collect(id, reply));
      expect(store.getJob(id)).toMatchObject({ status: S.PROCESSING, results: [] });
      expect(await collect(id, whole)).toMatchObject([{ success: true }, { success: true }]);
      expect(store.getJob(id)!.status).toBe(S.COMPLETED);
    });

    for (const [fault, reply, succeeded] of [["a missing line", text(`${first}\n`), 1], ["an empty file", text(""), 0]] as const) {
      test(`${fault}: every request left out is a failure`, async () => {
        const { id } = running(name);
        const results = await collect(id, reply);
        expect(results.map((r) => r.requestId)).toEqual(["1", "2"]);
        expect(results.filter((r) => r.success)).toHaveLength(succeeded);
        expect(results[1].error).toContain("no result");
        expect(store.getJob(id)!.status).toBe(S.PARTIALLY_COMPLETED);
      });
    }
  });
}

test("a failed batch keeps the provider's reason and gets no invented results", async () => {
  const { id } = running("openai");
  serve(json({ id: "b", status: "failed", errors: { data: [{ line: 2, message: "bad model" }] } }));
  expect(await CLIENTS.openai(store).collect(id)).toEqual([]);
  expect(store.getJob(id)).toMatchObject({ status: S.FAILED, error: "line 2: bad model" });
});

test.each([
  [{ error: "no credit" }, "no credit"],
  [{ errors: [{ message: "bad file" }] }, "bad file"],
])("the reason of a failed batch is read from %j", async (reason, error) => {
  const { id } = running("openai");
  serve(json({ id: "b", status: "failed", ...reason }));
  await CLIENTS.openai(store).status(id);
  expect(store.getJob(id)).toMatchObject({ status: S.FAILED, error });
});

test("an error file that cannot be read is tried again when there are no other results", async () => {
  const { id } = running("openai");
  const ended = { id: "b", status: "completed", error_file_id: "e" };
  serve((url) => (url.endsWith("/content") ? Response.json({}, { status: 500 }) : Response.json(ended)));
  await failure(CLIENTS.openai(store).collect(id));
  expect(store.getJob(id)).toMatchObject({ status: S.PROCESSING, results: [] });
});

test("an upload that returns no file id creates no batch", async () => {
  const urls: string[] = [];
  globalThis.fetch = (async (url: unknown) => {
    urls.push(String(url));
    return Response.json({});
  }) as unknown as typeof fetch;
  expect((await failure(CLIENTS.openai(store).submit(requests))).message).toContain("returned no file id");
  expect(urls).toHaveLength(1);
  expect(store.listJobs()[0].status).toBe(S.FAILED);
});

test("a failed batch with some results lists the missing requests too", async () => {
  const { id } = running("openai");
  serve((url) => url.endsWith("/content")
    ? new Response(JSON.stringify(DOWNLOADS.openai.line("2")))
    : Response.json({ id: "b", status: "failed", output_file_id: "f" }));
  expect(await CLIENTS.openai(store).collect(id)).toMatchObject([
    { requestId: "1", success: false },
    { requestId: "2", success: true },
  ]);
  expect(store.getJob(id)!.status).toBe(S.FAILED);
});

test("results come in request order, and one nobody asked for comes last", async () => {
  const { id } = running("openai");
  serve((url) => url.endsWith("/content")
    ? new Response(["x", "2", "1"].map((r) => JSON.stringify(DOWNLOADS.openai.line(r))).join("\n"))
    : Response.json(DOWNLOADS.openai.ended));
  expect((await CLIENTS.openai(store).collect(id)).map((r) => r.requestId)).toEqual(["1", "2", "x"]);
});

test("a batch known to have ended is not asked about again", async () => {
  const { id } = running("openai");
  const urls = serve(json(DOWNLOADS.openai.ended));
  const client = CLIENTS.openai(store);
  expect([await client.status(id), await client.status(id)]).toEqual([S.PROCESSING, S.PROCESSING]);
  expect(urls).toHaveLength(1);
});

test("an id that names no job is an error that says so", async () => {
  const client = CLIENTS.openai(store);
  for (const call of [client.status("nope"), client.collect("nope"), client.cancel("nope")]) {
    expect((await failure(call)).message).toBe("Unknown batch job: nope");
  }
});
