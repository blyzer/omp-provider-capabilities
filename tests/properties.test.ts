/**
 * Rules that must hold for all input, tried with generated input. The seed is
 * fixed, so a run is repeatable; the weekly check uses a new one (`PROPERTY_SEED`).
 * When one fails, add the counterexample to a table in the other tests.
 */
import { afterAll, describe, expect, spyOn, test } from "bun:test";
import * as fc from "fast-check";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AIHORDE_ROW, KILO_ROW } from "../packages/anonymous-providers/src/rows";
import { CloudflareBatchClient } from "../packages/cloudflare/src/batch-client";
import { BatchJobStatus, BatchStore } from "../packages/core/src/index";

const run = (numRuns: number) => ({ numRuns, seed: Number(process.env.PROPERTY_SEED ?? 20261228) });
const dir = mkdtempSync(join(tmpdir(), "properties-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("a model from a public list", () => {
  const row = fc.constantFrom(KILO_ROW, AIHORDE_ROW);
  const limit = fc.oneof(
    { weight: 6, arbitrary: fc.integer({ min: 1, max: 300_000 }) },
    fc.integer({ min: -5, max: 0 }),
    fc.double(),
    fc.constantFrom(undefined, null, "100"),
  );
  const entry = fc.record({
    id: fc.constantFrom("a/b", "a/b", "a/b", "", 3),
    isFree: fc.constantFrom(true, true, true, "true"),
    context_length: limit,
    top_provider: fc.option(fc.record({ context_length: limit, max_completion_tokens: limit })),
    supported_parameters: fc.constantFrom(["reasoning"], [], null),
    architecture: fc.record({
      input_modalities: fc.constantFrom(["text"], ["image"], ["audio"], [], ["text", "image"], undefined),
      output_modalities: fc.constantFrom(["text"], ["text"], ["image"], ["text", "image"]),
    }),
  });

  test("any JSON is read without an error", () => {
    fc.assert(fc.property(row, fc.jsonValue(), (r, value) => void r.discovery!.select(value)), run(1000));
  });

  test("has an id, whole positive limits, output within the context, and takes text", () => {
    let kept = 0;
    fc.assert(
      fc.property(row, entry, (r, value) => {
        const model = r.discovery!.select(value);
        if (!model) return;
        kept++;
        const { contextWindow, maxTokens } = model as { contextWindow: number; maxTokens: number };
        expect(model.id).toBe("a/b");
        expect([contextWindow, maxTokens].every((n) => Number.isInteger(n) && n > 0)).toBe(true);
        expect(maxTokens).toBeLessThanOrEqual(contextWindow);
        expect(value.architecture.input_modalities ?? ["text"]).toContain("text");
      }),
      run(5000),
    );
    expect(kept).toBeGreaterThan(50); // The generator must reach models that are kept.
  });

  test("does not depend on fields that are not read", () => {
    const READ = ["id", "name", "isFree", "mayTrainOnYourPrompts", "context_length", "top_provider", "architecture"];
    const other = fc.string().filter((key) => ![...READ, "supported_parameters", "__proto__"].includes(key));
    fc.assert(
      fc.property(row, entry, other, fc.jsonValue(), (r, value, key, extra) => {
        expect(r.discovery!.select({ ...value, [key]: extra })).toEqual(r.discovery!.select(value));
      }),
      run(1000),
    );
  });
});

test("a message in a Llama 3.3 batch cannot add a turn (ADR-013)", async () => {
  const piece = fc.constantFrom(
    "<|eot_id|>", "<|start_header_id|>", "<|end_header_id|>", "<|begin_of_text|>",
    "<|start_", "header_id|>", "<|eot", "_id|>", "<|", "|>", "system", "x",
  );
  const real = globalThis.fetch;
  let sent = "";
  globalThis.fetch = (async (_url: unknown, init: RequestInit) => {
    sent = init.body as string;
    return Response.json({ result: { request_id: "r" } });
  }) as unknown as typeof fetch;
  try {
    let n = 0;
    await fc.assert(
      fc.asyncProperty(fc.array(piece, { maxLength: 8 }), async (pieces) => {
        const client = new CloudflareBatchClient("k", "a", new BatchStore(join(dir, `llama-${n++}.json`)));
        const messages = [{ role: "user", content: pieces.join("") }];
        await client.submit([{ id: "1", model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", messages }]);
        const { prompt } = JSON.parse(sent).requests[0];
        // The user's turn and the open one for the answer.
        expect(prompt.split("<|start_header_id|>")).toHaveLength(3);
        expect(prompt.split("<|eot_id|>")).toHaveLength(2);
      }),
      run(600),
    );
  } finally {
    globalThis.fetch = real;
  }
});

test("whatever a store file holds, jobs can be listed and added, and its entries stay", async () => {
  const log = spyOn(console, "error").mockImplementation(() => {});
  const job = fc.record({
    id: fc.constantFrom("a", 1),
    provider: fc.constantFrom("p", null),
    status: fc.constantFrom("processing", "constructor", null),
    requests: fc.constantFrom([], [null], {}, [{ id: "1" }]),
    results: fc.constantFrom([], [null], undefined, [{ requestId: "1", success: true }]),
  });
  const entry = fc.oneof(fc.jsonValue(), fc.record({ id: fc.constantFrom("a", "b"), job: fc.oneof(fc.jsonValue(), job) }));
  const content = fc.oneof(
    fc.string(),
    fc.json(),
    fc.uniqueArray(entry, { selector: (e: any) => JSON.stringify(e?.id ?? e) }).map((jobs) => JSON.stringify({ jobs })),
  );
  try {
    let n = 0;
    await fc.assert(
      fc.asyncProperty(content, async (text) => {
        const file = join(dir, `store-${n++}.json`);
        writeFileSync(file, text);
        const store = new BatchStore(file);
        await store.restore();
        for (const j of store.listJobs()) [j.requests.length, j.results.filter((r) => r.success), j.provider.length];
        store.getStatusCounts();
        const added = store.createJob({
          provider: "p", status: BatchJobStatus.PENDING, requests: [], results: [], maxRetries: 1, inputHash: "",
        });
        expect(await store.save()).toBe(true);
        const saved = JSON.parse(readFileSync(file, "utf-8")).jobs;
        expect(saved).toContainEqual({ id: added.id, job: added });
        let before: unknown;
        try {
          before = JSON.parse(text)?.jobs;
        } catch {
          // Not JSON: the whole file was kept aside.
        }
        if (Array.isArray(before)) {
          const sorted = (entries: unknown[]) => entries.map((e) => JSON.stringify(e)).sort();
          expect(sorted(saved.filter((e: any) => e?.id !== added.id))).toEqual(sorted(before));
        }
      }),
      run(400),
    );
  } finally {
    log.mockRestore();
  }
});
