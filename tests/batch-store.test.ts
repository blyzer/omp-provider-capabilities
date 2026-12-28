/** The store file when it is damaged, and when two sessions use it. */
import { afterAll, afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type BatchJob, BatchJobStatus as S, BatchStore } from "../packages/core/src/index";

const dir = mkdtempSync(join(tmpdir(), "store-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
let count = 0;
const newFile = () => join(dir, `${count++}.json`);
const fields = { provider: "p", requests: [], results: [], maxRetries: 1, inputHash: "" };
const read = (file: string): any[] => JSON.parse(readFileSync(file, "utf-8")).jobs;

describe("a damaged file", () => {
  let log: ReturnType<typeof spyOn>;
  beforeEach(() => {
    log = spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  const job = { ...fields, id: "a", status: S.PROCESSING, createdAt: 1, retryCount: 0, providerBatchId: "b" };
  const { requests: _, ...noRequests } = job;
  const DAMAGED: Record<string, unknown> = {
    null: null,
    "{}": {},
    text: "x",
    "no job": { id: "a" },
    "job is null": { id: "a", job: null },
    "no id": { job },
    "id is not text": { id: 1, job: { ...job, id: 1 } },
    "two different ids": { id: "z", job },
    "no provider": { id: "a", job: { ...job, provider: undefined } },
    "unknown status": { id: "a", job: { ...job, status: "sleeping" } },
    "status named like a built-in": { id: "a", job: { ...job, status: "constructor" } },
    "no requests": { id: "a", job: noRequests },
    "a request is null": { id: "a", job: { ...job, requests: [null] } },
    "results are not a list": { id: "a", job: { ...job, results: {} } },
    "a result is null": { id: "a", job: { ...job, results: [null] } },
  };

  for (const [name, entry] of Object.entries(DAMAGED)) {
    test(`${name}: the other jobs are listed, and the entry stays in the file`, async () => {
      const file = newFile();
      const good = ["g1", "g2"].map((id) => ({ id, job: { ...job, id } }));
      writeFileSync(file, JSON.stringify({ jobs: [good[0], entry, good[1]] }));
      const store = new BatchStore(file);
      await store.restore();
      await store.restore();
      expect(store.listJobs().map((j) => j.id)).toEqual(["g1", "g2"]);
      expect(store.getStatusCounts()[S.PROCESSING]).toBe(2);
      expect(log).toHaveBeenCalledTimes(1); // Not again on every check.

      const added = store.createJob({ ...fields, status: S.PENDING });
      expect(await store.save()).toBe(true);
      expect(read(file)).toEqual([...good, { id: added.id, job: added }, JSON.parse(JSON.stringify(entry))]);
      expect(readdirSync(dir).filter((f) => f.includes("corrupt"))).toEqual([]);
    });
  }

  for (const text of ["", "{broken", "null", "[]", "{}", '{"jobs":{}}']) {
    test(`${JSON.stringify(text)} is kept aside on the next save`, async () => {
      const file = newFile();
      writeFileSync(file, text);
      const store = new BatchStore(file);
      await store.restore();
      expect(store.listJobs()).toEqual([]);
      const added = store.createJob({ ...fields, status: S.PENDING });
      expect(await store.save()).toBe(true);
      expect(read(file)).toEqual([{ id: added.id, job: added }]);
      const [kept] = readdirSync(dir).filter((f) => f.includes("corrupt"));
      expect(readFileSync(join(dir, kept), "utf-8")).toBe(text);
      rmSync(join(dir, kept));
    });
  }
});

/** How far a job is, written separately from the code under test. */
function rank(job: BatchJob): number {
  if (job.status === S.SUBMITTED) return 0;
  if (job.status === S.PROCESSING) return 1;
  if (job.status === S.CANCELLING) return 2;
  return job.results.length === 0 ? 3 : 4;
}

const OPERATIONS: Record<string, (store: BatchStore, id: string) => unknown> = {
  processing: (s, id) => s.updateStatus(id, S.PROCESSING),
  cancel: (s, id) => s.updateStatus(id, S.CANCELLING),
  finish(s, id) {
    s.updateStatus(id, S.PROCESSING);
    s.addResults(id, [{ requestId: "1", success: true }]);
    s.updateStatus(id, S.COMPLETED);
  },
  expire(s, id) {
    s.updateStatus(id, S.PROCESSING);
    s.updateStatus(id, S.EXPIRED);
  },
  save: (s) => s.save(),
  restore: (s) => s.restore(),
};

test("two sessions: no order of four steps moves the job back, in the file or in a session", async () => {
  const steps = [0, 1].flatMap((session) => Object.keys(OPERATIONS).map((name) => [session, name] as const));
  const file = newFile();
  let traces = 0;
  // Only a save changes the file, so orders that end otherwise add nothing.
  const last = steps.filter(([, name]) => name === "save");
  for (const a of steps) for (const b of steps) for (const c of steps) for (const d of last) {
    rmSync(file, { force: true });
    const sessions = [new BatchStore(file), new BatchStore(file)];
    const { id } = sessions[0].createJob({ ...fields, status: S.SUBMITTED });
    await sessions[0].save();
    await sessions[1].restore();
    const furthest = { file: 0, 0: 0, 1: 0 };
    const advance = (where: keyof typeof furthest, job: BatchJob) => {
      const now = rank(job);
      if (now < furthest[where]) {
        throw new Error(`${JSON.stringify([a, b, c, d])}: ${where} went back from ${furthest[where]} to ${now}`);
      }
      furthest[where] = now;
    };
    for (const [session, name] of [a, b, c, d]) {
      await OPERATIONS[name](sessions[session], id);
      advance(session as 0 | 1, sessions[session].getJob(id)!); // Unsaved changes survive a restore.
      if (name === "save") advance("file", read(file)[0].job);
    }
    traces++;
  }
  expect(traces).toBe(12 ** 3 * 2);
}, 30_000);
