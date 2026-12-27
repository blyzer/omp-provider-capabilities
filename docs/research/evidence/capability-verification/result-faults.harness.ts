// Faults after the batch has ended (download and parse), and a lost reply to its creation.
import { afterAll, describe, expect, test } from "bun:test";
import * as fs from "node:fs"; import * as os from "node:os"; import * as path from "node:path";
import { BatchStore } from "../../../../packages/core/src/index";
import { parseResultLine } from "../../../../packages/core/src/batch/client";
import { OpenAIBatchClient } from "../../../../packages/openai/src/batch-client";
import { AnthropicBatchClient } from "../../../../packages/anthropic/src/batch-client";
const real = globalThis.fetch; afterAll(() => { globalThis.fetch = real; });
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rf-")); let n = 0;
const reqs = ["1", "2"].map(id => ({ id, model: "m", messages: [{ role: "user" as const, content: "x" }] }));
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status });
const kinds = {
  openai: { make: (s: BatchStore) => new OpenAIBatchClient("k", s), ended: { id: "b", status: "completed", output_file_id: "f" }, isResults: (u: string) => u.endsWith("/content"), ok: (id: string) => ({ custom_id: id, response: { status_code: 200, body: { choices: [] } } }) },
  anthropic: { make: (s: BatchStore) => new AnthropicBatchClient("k", s), ended: { id: "b", processing_status: "ended", results_url: "https://api.anthropic.com/v1/messages/batches/b/results" }, isResults: (u: string) => u.endsWith("/results"), ok: (id: string) => ({ custom_id: id, result: { type: "succeeded", message: { content: [] } } }) },
};
for (const [name, k] of Object.entries(kinds)) describe(name, () => {
  const line = JSON.stringify(k.ok("1"));
  const faults: Record<string, [() => Response, "retry" | "partial"]> = {
    "500": [() => json({}, 500), "retry"], "401": [() => json({}, 401), "retry"], timeout: [() => { throw new DOMException("t", "TimeoutError"); }, "retry"],
    html: [() => new Response("<html>"), "retry"], "cut off inside a line": [() => new Response(`${line}\n{"custom_id":"2","re`), "retry"],
    "cut off between lines": [() => new Response(`${line}\n`), "partial"], empty: [() => new Response(""), "partial"],
  };
  for (const [f, [reply, want]] of Object.entries(faults)) test(f, async () => {
    const s = new BatchStore(path.join(dir, `${n++}.json`)); const c = k.make(s);
    const job = s.createJob({ provider: name, status: "submitted" as any, requests: reqs, results: [], maxRetries: 1, inputHash: "", providerBatchId: "b" } as any);
    globalThis.fetch = (async (u: any) => k.isResults(String(u)) ? reply() : json(k.ended)) as any;
    let e: unknown; try { await c.collect(job.id); } catch (x) { e = x; }
    const after = s.getJob(job.id)!;
    if (want === "retry") { expect(e).toBeDefined(); expect(after.results).toEqual([]); globalThis.fetch = (async (u: any) => k.isResults(String(u)) ? new Response(reqs.map(r => JSON.stringify(k.ok(r.id))).join("\n")) : json(k.ended)) as any; expect((await c.collect(job.id)).filter(r => r.success).length).toBe(2); }
    else { expect(after.status as string).toBe("partially_completed"); expect(after.results.find(r => r.requestId === "2")!.success).toBe(false); }
  });
});
describe("ambiguous replies", () => {
  for (const [f, reply] of Object.entries({ timeout: () => { throw new DOMException("timed out", "TimeoutError"); }, "502": () => new Response("bad gateway", { status: 502 }), "cut off": () => new Response('{"id":"b') } as Record<string, () => Response>))
    test(`a lost reply to creation (${f}) is not reported as a plain failure`, async () => {
      const s = new BatchStore(path.join(dir, `${n++}.json`)); let created = 0;
      globalThis.fetch = (async (u: any) => { if (String(u).endsWith("/files")) return json({ id: "file" }); created++; return reply(); }) as any;
      let e: any; try { await new OpenAIBatchClient("k", s).submit(reqs); } catch (x) { e = x; }
      expect(created).toBe(1); expect(`${e?.message} ${s.listJobs()[0].error}`).toMatch(/dashboard|may have|unknown/i);
    });
  test("an error body with status 200 is not a success", () => { expect(parseResultLine({ custom_id: "1", response: { status_code: 200, body: { error: { message: "boom" } } } }).success).toBe(false); });
});
