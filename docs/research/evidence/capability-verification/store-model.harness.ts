// Two sessions on one store file: exhaustive interleavings (small model) and the same as fast-check commands.
import { expect, test } from "bun:test"; import * as fc from "fast-check";
import * as fs from "node:fs"; import * as os from "node:os"; import * as path from "node:path";
import { BatchJobStatus as S, BatchStore } from "../../../../packages/core/src/index";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sm-")); let n = 0;
const rank = (j: any) => !j ? -1 : ["pending","validating","submitting","submitted"].includes(j.status) ? 0 : j.status === "processing" ? 1 : j.status === "cancelling" ? 2 : j.results.length === 0 ? 3 : j.resultsIncomplete ? 4 : 5;
const read = (f: string, id: string) => JSON.parse(fs.readFileSync(f, "utf8")).jobs.find((x: any) => x.id === id)?.job;
async function run(ops: [0 | 1, string][]) {
  const f = path.join(dir, `${n++}.json`); const st = [new BatchStore(f), new BatchStore(f)];
  const j = st[0].createJob({ provider: "p", status: S.SUBMITTED, requests: [], results: [], maxRetries: 1, inputHash: "" } as any); await st[0].save(); await st[1].restore();
  let best = 0, deleted = false; const ok = [{ requestId: "1", success: true }];
  for (const [w, op] of ops) { const s = st[w];
    if (op === "processing") s.updateStatus(j.id, S.PROCESSING); if (op === "cancel") s.updateStatus(j.id, S.CANCELLING);
    if (op === "finish") { s.updateStatus(j.id, S.PROCESSING); s.addResults(j.id, ok); s.updateStatus(j.id, S.COMPLETED); } if (op === "expire") { s.updateStatus(j.id, S.PROCESSING); s.updateStatus(j.id, S.EXPIRED); }
    if (op === "save") await s.save(); if (op === "restore") await s.restore(); if (op === "delete") { s.deleteJob(j.id); await s.save(); deleted = true; }
    const disk = read(f, j.id); if (deleted) { if (disk) return `deleted job came back after ${JSON.stringify(ops)}`; } else { const r = rank(disk); if (r < best) return `progress went back ${best}->${r} after ${JSON.stringify(ops)}`; best = r; } }
}
const OPS = ["processing", "cancel", "finish", "expire", "save", "restore"];
test("exhaustive: 2 sessions, 6 operations, depth 4 (20,736 traces)", async () => {
  const al = OPS.flatMap(o => [[0, o], [1, o]] as [0 | 1, string][]); const bad: string[] = []; let c = 0;
  for (const a of al) for (const b of al) for (const d of al) for (const e of al) { c++; const r = await run([a, b, d, e]); if (r) bad.push(r); }
  console.log("traces", c, "violations", bad.length, bad[0] ?? ""); expect(bad.length).toBe(0);
}, 90000);
test("random: 2 sessions with delete, length up to 12", async () => {
  await fc.assert(fc.asyncProperty(fc.array(fc.tuple(fc.constantFrom(0 as const, 1 as const), fc.constantFrom(...OPS, "delete")), { maxLength: 12 }), async ops => { const r = await run(ops as any); if (r) throw new Error(r); }), { numRuns: 1000, seed: 1 });
}, 60000);
