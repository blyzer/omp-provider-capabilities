import { afterAll, describe, expect, test } from "bun:test";
import * as os from "node:os"; import * as path from "node:path"; import * as fs from "node:fs";
import { BatchStore, OpenAICompatibleBatchClient } from "../../../../packages/core/src/index";
import { AnthropicBatchClient } from "../../../../packages/anthropic/src/batch-client"; import { OpenAIBatchClient } from "../../../../packages/openai/src/batch-client";
import { XaiBatchClient } from "../../../../packages/xai/src/batch-client"; import { MistralBatchClient } from "../../../../packages/mistral/src/batch-client";
import { TogetherBatchClient } from "../../../../packages/together/src/batch-client"; import { OpenRouterBatchClient } from "../../../../packages/openrouter/src/batch-client"; import { CloudflareBatchClient } from "../../../../packages/cloudflare/src/batch-client";
const real = globalThis.fetch; afterAll(() => { globalThis.fetch = real; });
const d = fs.mkdtempSync(path.join(os.tmpdir(), "flt-")); let n = 0;
const mk: Record<string, (s: BatchStore) => any> = { anthropic: s => new AnthropicBatchClient("k", s), openai: s => new OpenAIBatchClient("k", s), xai: s => new XaiBatchClient("k", s), mistral: s => new MistralBatchClient("k", s), together: s => new TogetherBatchClient("k", s), openrouter: s => new OpenRouterBatchClient("k", s), cloudflare: s => new CloudflareBatchClient("k", "a", s), qwen: s => new OpenAICompatibleBatchClient({ baseUrl: "https://q", apiKey: "k" } as any, s, "qwen") };
const j = (b: unknown, status = 200) => () => new Response(typeof b === "string" ? b : JSON.stringify(b), { status });
const faults: Record<string, () => Response> = { "401": j({ error: { message: "bad key" } }, 401), "429": j({ error: { message: "slow down" } }, 429), "500": j("oops", 500), network: () => { throw new TypeError("fetch failed"); }, timeout: () => { throw new DOMException("timed out", "TimeoutError"); }, html: j("<html>hi</html>"), truncated: j('{"id":"b","sta'), "{}": j({}), null: j("null"), "[]": j([]), "unknown status": j({ id: "b", status: "sleeping", processing_status: "sleeping", result: { status: "sleeping" }, state: { num_requests: 5, num_pending: 1 } }), "prototype name": j({ id: "b", status: "constructor", processing_status: "constructor" }) };
for (const [name, make] of Object.entries(mk)) describe(name, () => { for (const [f, r] of Object.entries(faults)) test(f, async () => {
  const s = new BatchStore(path.join(d, `${n++}.json`)); const c = make(s); globalThis.fetch = (async () => r()) as any;
  const reqs = [{ id: "1", model: name === "cloudflare" ? "@cf/openai/gpt-oss-20b" : "m", messages: [{ role: "user", content: "x" }] }];
  let e: any; try { await c.submit(reqs); } catch (x) { e = x; }
  const sub = s.listJobs()[0]; const noId = !(["unknown status", "prototype name"].includes(f)); 
  if (noId) { expect(e).toBeDefined(); expect(sub.status).toBe("failed"); }
  const job = s.createJob({ provider: name, status: "submitted" as any, requests: reqs, results: [], maxRetries: 1, inputHash: "", providerBatchId: "b" } as any);
  for (const step of ["status", "collect"]) { try { await c[step](job.id); } catch {} }
  const after = s.getJob(job.id)!; expect(["submitted", "processing"]).toContain(after.status); expect(after.results.filter((x: any) => x.success)).toEqual([]); expect(after.resultsReady ?? false).toBe(false);
}); });
