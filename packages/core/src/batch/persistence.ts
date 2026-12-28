/**
 * Durable batch job persistence.
 *
 * Stores batch job state to disk so jobs survive process restarts.
 * Uses JSON files for compatibility with OMPv1 extension runtime.
 */

import { BatchJob, BatchJobStatus, canTransition } from "./state-machine.js";

/** How long to wait for another process to finish saving. */
const LOCK_TIMEOUT_MS = 5000;
/** A lock this old was left behind by a process that died. */
const LOCK_STALE_MS = 30000;

/** How far along a job is, to tell a newer copy from a stale one. */
function progress(job: BatchJob): number {
  switch (job.status) {
    case BatchJobStatus.PENDING:
    case BatchJobStatus.VALIDATING:
    case BatchJobStatus.SUBMITTING:
    case BatchJobStatus.SUBMITTED:
      return 0;
    case BatchJobStatus.PROCESSING:
      return 1;
    case BatchJobStatus.CANCELLING:
      return 2;
    default:
      if (job.results.length === 0) return 3;
      return job.resultsIncomplete ? 4 : 5;
  }
}

interface StoreEntry {
  id: string;
  job: BatchJob;
}

const STATUSES = new Set<unknown>(Object.values(BatchJobStatus));

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** Whether an entry has every field that listing and polling a job read. */
function isStoreEntry(entry: unknown): entry is StoreEntry {
  if (!isObject(entry) || typeof entry.id !== "string" || !isObject(entry.job)) return false;
  const { id, provider, status, requests, results } = entry.job;
  return (
    id === entry.id &&
    typeof provider === "string" &&
    STATUSES.has(status) &&
    Array.isArray(requests) &&
    requests.every(isObject) &&
    Array.isArray(results) &&
    results.every(isObject)
  );
}

/** Read a store file. Throws when it holds no list of jobs; entries that are not jobs are set apart. */
function parseStore(raw: string): { entries: StoreEntry[]; damaged: unknown[] } {
  const jobs: unknown = JSON.parse(raw)?.jobs;
  if (!Array.isArray(jobs)) throw new Error("it has no list of jobs");
  return { entries: jobs.filter(isStoreEntry), damaged: jobs.filter((entry) => !isStoreEntry(entry)) };
}

export class BatchStore {
  private jobs: Map<string, BatchJob> = new Map();
  private storePath: string;
  /** Jobs this instance changed since the last save. Only these overwrite the file. */
  private dirty: Set<string> = new Set();
  private deleted: Set<string> = new Set();
  private reportedDamage = false;

  constructor(storePath?: string) {
    this.storePath = storePath || ".batch-store.json";
  }

  /** Create a new batch job. */
  createJob(job: Omit<BatchJob, "id" | "createdAt" | "retryCount">): BatchJob {
    const id = `batch_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = Date.now();
    const jobWithId: BatchJob = {
      ...job,
      id,
      createdAt: now,
      retryCount: 0,
    };
    this.jobs.set(id, jobWithId);
    this.dirty.add(id);
    return jobWithId;
  }

  /** Get a job by ID. */
  getJob(id: string): BatchJob | undefined {
    return this.jobs.get(id);
  }

  /** List all jobs, optionally filtered by status. */
  listJobs(status?: BatchJobStatus): BatchJob[] {
    const all = Array.from(this.jobs.values());
    if (status) return all.filter((j) => j.status === status);
    return all;
  }

  /** Update job status with transition validation. */
  updateStatus(id: string, newStatus: BatchJobStatus, error?: string): boolean {
    const job = this.jobs.get(id);
    if (!job) return false;
    if (!canTransition(job.status, newStatus)) return false;

    job.status = newStatus;
    if (error) job.error = error;
    if (newStatus === BatchJobStatus.COMPLETED || newStatus === BatchJobStatus.PARTIALLY_COMPLETED) {
      job.completedAt = Date.now();
    }
    this.dirty.add(id);
    return true;
  }

  /** Change job fields other than the status (see `updateStatus`). */
  updateJob(id: string, patch: Partial<Omit<BatchJob, "id" | "status">>): boolean {
    const job = this.jobs.get(id);
    if (!job) return false;
    Object.assign(job, patch);
    this.dirty.add(id);
    return true;
  }

  /** Add results to a job. */
  addResults(id: string, results: BatchJob["results"]): boolean {
    const job = this.jobs.get(id);
    if (!job) return false;
    job.results = results;
    this.dirty.add(id);
    return true;
  }

  /** Delete a job. */
  deleteJob(id: string): boolean {
    this.dirty.delete(id);
    this.deleted.add(id);
    return this.jobs.delete(id);
  }

  /** Where jobs are stored on disk. */
  get path(): string {
    return this.storePath;
  }

  /**
   * Save changed jobs to disk.
   *
   * Every provider extension has its own store on the same file, so this merges
   * into what is there instead of replacing it. Returns false when the jobs
   * could not be written; they stay pending for the next save.
   */
  async save(): Promise<boolean> {
    if (this.dirty.size === 0 && this.deleted.size === 0) return true;
    let unlock: (() => void) | undefined;
    try {
      const fs = await import("fs");
      unlock = await this.lock();
      // Synchronous from here on, so stores in this process cannot interleave.
      const merged = new Map<string, BatchJob>();
      let damaged: unknown[] = [];
      if (fs.existsSync(this.storePath)) {
        const raw = fs.readFileSync(this.storePath, "utf-8");
        try {
          const stored = parseStore(raw);
          for (const { id, job } of stored.entries) merged.set(id, job);
          damaged = stored.damaged;
        } catch (e) {
          const backup = `${this.storePath}.corrupt-${Date.now()}`;
          fs.renameSync(this.storePath, backup);
          console.error(`Batch store was unreadable and was moved to ${backup}: ${e}`);
        }
      }
      for (const id of this.dirty) {
        const mine = this.jobs.get(id)!;
        const saved = merged.get(id);
        // Another session may have moved the job on while this one was waiting.
        if (saved && progress(saved) > progress(mine)) this.jobs.set(id, saved);
        else merged.set(id, mine);
      }
      for (const id of this.deleted) merged.delete(id);

      const data = {
        version: 1,
        savedAt: Date.now(),
        // Entries this version cannot read go back as they were: one may still name a billed batch.
        jobs: [...Array.from(merged.entries()).map(([id, job]) => ({ id, job })), ...damaged],
      };
      const temp = `${this.storePath}.${process.pid}.tmp`;
      fs.writeFileSync(temp, JSON.stringify(data, null, 2), { encoding: "utf-8", mode: 0o600 });
      fs.renameSync(temp, this.storePath);
      this.dirty.clear();
      this.deleted.clear();
      return true;
    } catch (e) {
      console.error(`Failed to save batch store: ${e}`);
      return false;
    } finally {
      unlock?.();
    }
  }

  /** Take the lock that serializes saves across processes. */
  private async lock(): Promise<() => void> {
    const fs = await import("fs");
    const path = `${this.storePath}.lock`;
    const deadline = Date.now() + LOCK_TIMEOUT_MS;
    for (;;) {
      try {
        fs.closeSync(fs.openSync(path, "wx"));
        return () => fs.rmSync(path, { force: true });
      } catch (e) {
        if ((e as { code?: string }).code !== "EEXIST") throw e;
        const age = Date.now() - (fs.statSync(path, { throwIfNoEntry: false })?.mtimeMs ?? Date.now());
        if (age > LOCK_STALE_MS) fs.rmSync(path, { force: true });
        else if (Date.now() > deadline) throw new Error(`${path} is held by another process`);
        else await new Promise((resolve) => setTimeout(resolve, 20));
      }
    }
  }

  /** Load jobs from disk. Unsaved changes in this instance win. */
  async restore(): Promise<void> {
    try {
      const fs = await import("fs");
      if (!fs.existsSync(this.storePath)) return;
      const { entries, damaged } = parseStore(fs.readFileSync(this.storePath, "utf-8"));
      for (const { id, job } of entries) {
        if (!this.dirty.has(id) && !this.deleted.has(id)) this.jobs.set(id, job);
      }
      if (damaged.length > 0 && !this.reportedDamage) {
        this.reportedDamage = true;
        console.error(`Ignored ${damaged.length} unreadable entries in ${this.storePath}; they stay in the file`);
      }
    } catch (e) {
      console.error(`Failed to restore batch store: ${e}`);
    }
  }

  /** Get count of jobs by status. */
  getStatusCounts(): Record<BatchJobStatus, number> {
    const counts = {} as Record<BatchJobStatus, number>;
    for (const status of Object.values(BatchJobStatus)) {
      counts[status] = 0;
    }
    for (const job of this.jobs.values()) {
      counts[job.status]++;
    }
    return counts;
  }
}
