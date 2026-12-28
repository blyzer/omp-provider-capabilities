/**
 * Every client reads the replies that its provider documents, and those seen in
 * live tests. The replies are in `fixtures/batch-replies`, each with its origin.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AnthropicBatchClient } from "../packages/anthropic/src/batch-client";
import { CloudflareBatchClient } from "../packages/cloudflare/src/batch-client";
import { type BatchClient, BatchJobStatus as S, BatchStore, OpenAICompatibleBatchClient, resultText } from "../packages/core/src/index";
import { MistralBatchClient } from "../packages/mistral/src/batch-client";
import { OpenAIBatchClient } from "../packages/openai/src/batch-client";
import { OpenRouterBatchClient } from "../packages/openrouter/src/batch-client";
import { TogetherBatchClient } from "../packages/together/src/batch-client";
import { XaiBatchClient } from "../packages/xai/src/batch-client";

const CELLS = ["create", "status", "results", "error", "cancel"] as const;
interface Fixture {
  origin: "documented" | "observed" | "missing";
  source?: string;
  date?: string;
  /** What a reader has to know, and for a missing reply why there is none. */
  note?: string;
  /** HTTP status, when it is not 200. */
  status?: number;
  body?: any;
}
type Cells = Record<(typeof CELLS)[number], Fixture | Fixture[]>;

type State = "running" | "ended" | "cancelling" | "cancelled";

/** What the client must make of each fixture. A result is `[request, answer]`, or `[request, error]` marked as failed. */
interface Expected {
  make(store: BatchStore): BatchClient;
  id: string;
  /** What the replies to a status check and to a cancel request say about the batch. */
  status: State;
  results: Array<Array<[id: string, text: string | RegExp | undefined, failed?: "failed"]>>;
  error?: string;
  cancel?: State;
}

const EXPIRED = "This request could not be executed before the completion window expired.";
const PROVIDERS: Record<string, Expected> = {
  anthropic: {
    make: (s) => new AnthropicBatchClient("k", s),
    id: "msgbatch_01HkcTjaV5uDC8jWR4ZsDV8d",
    status: "running",
    results: [[["my-second-request", /^Hello again!/], ["my-first-request", /^Hello!/]]],
    error: "The requested resource could not be found.",
    cancel: "cancelling",
  },
  cloudflare: {
    make: (s) => new CloudflareBatchClient("k", "acct", s),
    id: "768f15b7-4fd6-4498-906e-ad94ffc7f8d2",
    status: "running",
    results: [
      [["reference-1", undefined]], // An embedding, so there is no text.
      [["one", "apple"], ["two", "5"]],
      [["one", "apple"], ["two", "9"]],
      [["one", /apple$/], ["two", /5$/]],
    ],
  },
  mistral: {
    make: (s) => new MistralBatchClient("k", s),
    id: "0197a5b2-0000-7000-8000-000000000001",
    status: "ended",
    results: [[["0", /^Choosing/], ["1", /./]]],
    error: "Rate limit exceeded",
    cancel: "cancelling",
  },
  openai: {
    make: (s) => new OpenAIBatchClient("k", s),
    id: "batch_abc123",
    status: "ended",
    results: [[["request-2", "green"], ["request-1", "blue"], ["request-3", EXPIRED, "failed"]]],
    cancel: "cancelling",
  },
  openrouter: {
    make: (s) => new OpenRouterBatchClient("k", s),
    id: "batch-1794949632-xDGJGOegxjgSVABzTiky",
    status: "running",
    results: [
      [["review-1", "positive"]],
      [["review-1", "positive"], ["review-2", "max_tokens is greater than the model limit", "failed"]],
    ],
    error: "Add credits",
    cancel: "running", // Until the provider confirms.
  },
  qwen: {
    make: (s) => new OpenAICompatibleBatchClient({ baseUrl: "https://q.example", apiKey: "k" }, s, "qwen"),
    id: "batch_xxx",
    status: "ended",
    results: [[["1", "This is a test result."], ["2", "This is a test result."]]],
    cancel: "cancelling",
  },
  together: {
    make: (s) => new TogetherBatchClient("k", s),
    id: "01234567-8901-2345-6789-012345678901",
    status: "ended",
    results: [[["request-1", "Hello!"]]],
    cancel: "cancelled",
  },
  xai: {
    make: (s) => new XaiBatchClient("k", s),
    id: "batch_1934e8b5-f3dc-45f1-8329-9841b0aee9d8",
    status: "running",
    results: [[["test_request_0", /^101 multiplied by 3 is 303/]]],
    cancel: "cancelled",
  },
};

const FOLDER = join(import.meta.dir, "fixtures/batch-replies");
const read = (provider: string): Cells => JSON.parse(readFileSync(join(FOLDER, `${provider}.json`), "utf-8"));
const list = (cell: Fixture | Fixture[]): Fixture[] => (Array.isArray(cell) ? cell : [cell]);

const real = globalThis.fetch;
let dir: string;
let store: BatchStore;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "replies-"));
  store = new BatchStore(join(dir, "store.json"));
});
afterEach(() => {
  globalThis.fetch = real;
  rmSync(dir, { recursive: true, force: true });
});

const serve = (reply: (url: string) => unknown, status = 200) => {
  globalThis.fetch = (async (url: unknown) => {
    if (/\/files(\/upload)?$/.test(String(url))) return Response.json({ id: "file" });
    const body = reply(String(url));
    return typeof body === "string" ? new Response(body) : Response.json(body, { status });
  }) as unknown as typeof fetch;
};
const requests = (ids: string[]) =>
  ids.map((id) => ({ id, model: "@cf/openai/gpt-oss-20b", messages: [{ role: "user", content: "x" }] }));
const running = (provider: string, ids: string[]) =>
  store.createJob({
    provider, status: S.SUBMITTED, requests: requests(ids), results: [], maxRetries: 1, inputHash: "", providerBatchId: "b",
  }).id;

/** Replies to a status check that say the batch has ended, for the providers that keep the results elsewhere. */
const ENDED: Record<string, (count: number) => object> = {
  anthropic: () => ({ processing_status: "ended" }),
  mistral: () => ({ status: "SUCCESS", output_file: "out" }),
  openai: () => ({ status: "completed", output_file_id: "out" }),
  openrouter: () => ({ status: "completed" }),
  qwen: () => ({ status: "completed", output_file_id: "out" }),
  together: () => ({ status: "COMPLETED", output_file_id: "out" }),
  xai: (count) => ({ state: { num_requests: count, num_pending: 0 } }),
};

for (const [name, expected] of Object.entries(PROVIDERS)) {
  const cells = read(name);
  const [create, status, , error, cancel] = CELLS.map((cell) => list(cells[cell])[0]);
  const { make } = expected;

  describe(name, () => {
    test("the reply to creating a batch gives its id", async () => {
      serve(() => create.body, create.status);
      expect(await make(store).submit(requests(["a"]))).toMatchObject({ status: S.SUBMITTED, providerBatchId: expected.id });
    });

    /** How the client reads a reply to a status check, for a batch that was not touched before. */
    const stateIn = async (body: unknown): Promise<State> => {
      serve(() => body);
      const id = running(name, ["a", "b"]);
      const status = await make(store).status(id);
      if (status === S.CANCELLING) return "cancelling";
      if (status === S.CANCELLED) return "cancelled";
      expect(status).toBe(S.PROCESSING); // Also after the end, until the results are read.
      return store.getJob(id)!.resultsReady ? "ended" : "running";
    };

    test("the reply to a status check gives its state", async () => {
      expect(await stateIn(status.body)).toBe(expected.status);
    });

    list(cells.results).forEach((fixture, i) => test(`results ${i + 1} (${fixture.origin})`, async () => {
      const wanted = expected.results[i];
      const { body } = fixture;
      const content = Array.isArray(body) ? body.map((line) => JSON.stringify(line)).join("\n") : body;
      const lastPage = { data: [], has_more: false };
      serve((url) => url.includes("cursor=") ? lastPage : (/content$|results(\?|$)/.test(url) || !ENDED[name] ? content : ENDED[name](wanted.length)));
      const results = await make(store).collect(running(name, wanted.map(([id]) => id)));
      expect(results.map((r) => [r.requestId, r.success])).toEqual(wanted.map(([id, , failed]) => [id, !failed]));
      results.forEach((result, k) => {
        const text = result.success ? resultText(result.response) : result.error;
        const want = wanted[k][1];
        if (want instanceof RegExp) expect(text).toMatch(want);
        else expect(text).toBe(want!);
      });
    }));

    if (expected.error) test("a refusal reaches the user", async () => {
      serve(() => error.body, error.status);
      await expect(make(store).submit(requests(["a"]))).rejects.toThrow(expected.error!);
      expect(store.listJobs()[0].status).toBe(S.FAILED);
    });

    if (expected.cancel) test("a cancelled batch is followed", async () => {
      expect(await stateIn(cancel.body)).toBe(expected.cancel!);
      const id = running(name, ["a", "b"]);
      await make(store).cancel(id);
      expect(store.getJob(id)!.status).toBe(S.CANCELLING);
    });
  });
}

/** Every state name in the documentation, also those without an example reply. */
const STATE_NAMES: Array<[provider: string, state: State | "failed" | "expired", names: string[]]> = [
  ["openai", "running", ["validating", "in_progress", "finalizing"]],
  ["openai", "ended", ["completed"]],
  ["openai", "cancelling", ["cancelling"]],
  ["openai", "cancelled", ["cancelled"]],
  ["openai", "failed", ["failed"]],
  ["openai", "expired", ["expired"]],
  ["openrouter", "running", ["validating", "in_progress", "finalizing"]],
  ["openrouter", "ended", ["completed"]],
  ["openrouter", "cancelling", ["cancelling"]],
  ["openrouter", "cancelled", ["cancelled"]],
  ["openrouter", "failed", ["failed"]],
  ["openrouter", "expired", ["expired"]],
  ["mistral", "running", ["QUEUED", "RUNNING"]],
  ["mistral", "ended", ["SUCCESS"]],
  ["mistral", "cancelling", ["CANCELLATION_REQUESTED"]],
  ["mistral", "cancelled", ["CANCELLED"]],
  ["mistral", "failed", ["FAILED"]],
  ["mistral", "expired", ["TIMEOUT_EXCEEDED"]],
];
test.each(STATE_NAMES)("%s: %s is read from %j", async (provider, state, names) => {
  for (const status of names) {
    serve(() => ({ id: "b", status }));
    const id = running(provider, ["a"]);
    const read = await PROVIDERS[provider].make(store).status(id);
    if (state === "running" || state === "ended") {
      expect([status, read, Boolean(store.getJob(id)!.resultsReady)]).toEqual([status, S.PROCESSING, state === "ended"]);
    } else expect([status, read]).toEqual([status, S[state.toUpperCase() as keyof typeof S]]);
  }
});

test("anthropic: a batch that ended after a cancel is cancelled, wherever it was cancelled", async () => {
  const ended = { ...list(read("anthropic").cancel)[0].body, processing_status: "ended" };
  for (const [cancel_initiated_at, wanted] of [[ended.cancel_initiated_at, S.CANCELLED], [null, S.PROCESSING]]) {
    serve(() => ({ ...ended, cancel_initiated_at }));
    expect(await PROVIDERS.anthropic.make(store).status(running("anthropic", ["a"]))).toBe(wanted);
  }
});

describe("the fixtures", () => {
  const names = readdirSync(FOLDER).filter((f) => f.endsWith(".json")).map((f) => f.replace(".json", "")).sort();

  test("each provider has every cell, and each cell its origin", () => {
    expect(names).toEqual(Object.keys(PROVIDERS).sort());
    for (const name of names) {
      const cells = read(name);
      expect(Object.keys(cells)).toEqual([...CELLS]);
      for (const cell of CELLS) for (const { origin, source, date, note, body } of list(cells[cell])) {
        if (origin === "missing") expect([typeof note, body]).toEqual(["string", undefined]);
        else {
          expect(["documented", "observed"]).toContain(origin);
          expect(date).toMatch(/^\d{4}-\d\d-\d\d$/);
          expect(body).toBeDefined();
          if (origin === "documented") expect(source).toStartWith("https://");
        }
      }
      // A reply without an expectation would not be tested.
      expect(list(cells.results)).toHaveLength(PROVIDERS[name].results.length);
      expect(list(cells.error)[0].origin === "missing").toBe(PROVIDERS[name].error === undefined);
      expect(list(cells.cancel)[0].origin === "missing").toBe(PROVIDERS[name].cancel === undefined);
    }
  });

  test("the index in the README is up to date", () => {
    const origins = (cell: Fixture | Fixture[]) => [...new Set(list(cell).map((f) => f.origin))].join(", ");
    const rows = names.map((name) => `| ${name} | ${CELLS.map((cell) => origins(read(name)[cell])).join(" | ")} |`);
    expect(readFileSync(join(FOLDER, "README.md"), "utf-8")).toContain(
      [`| Provider | ${CELLS.join(" | ")} |`, `|---${"|---".repeat(CELLS.length)}|`, ...rows].join("\n"),
    );
  });
});
