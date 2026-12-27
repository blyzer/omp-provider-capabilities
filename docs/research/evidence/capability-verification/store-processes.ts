import { BatchStore, BatchJobStatus } from "../../../../packages/core/src/index"; const [f, w] = process.argv.slice(2);
if (w) { const s = new BatchStore(f); let lost = 0; for (let i = 0; i < 25; i++) { s.createJob({ provider: `p${w}`, status: BatchJobStatus.PENDING, requests: [], results: [], maxRetries: 1, inputHash: "" } as any); if (!(await s.save())) lost++; } process.exit(lost ? 3 : 0); }
const fs = await import("node:fs"); for (const stale of [false, true]) { fs.rmSync(f, { force: true }); if (stale) { fs.writeFileSync(f + ".lock", ""); const t = Date.now() / 1000 - 100; fs.utimesSync(f + ".lock", t, t); }
const t0 = Date.now(); const ps = Array.from({ length: 8 }, (_, i) => Bun.spawn(["bun", import.meta.path, f, String(i + 1)], { stderr: "ignore" })); const codes = await Promise.all(ps.map(p => p.exited));
console.log("stale lock:", stale, "exit", codes.join(""), "jobs", JSON.parse(fs.readFileSync(f, "utf8")).jobs.length, "of 200", Date.now() - t0, "ms"); }
