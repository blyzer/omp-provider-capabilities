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

type NewJob = Omit<BatchJob, "id" | "createdAt" | "retryCount">;

function newJob(job: NewJob): BatchJob {
  const now = Date.now();
  return { ...job, id: `batch_${now}_${Math.random().toString(36).slice(2, 8)}`, createdAt: now, retryCount: 0 };
}

/** Make a rename in `path` durable. Windows cannot open a directory, and needs no such step. */
function syncDirectory(fs: typeof import("fs"), path: string): void {
  let directory: number | undefined;
  try {
    directory = fs.openSync(path, "r");
    fs.fsyncSync(directory);
  } catch {
    // The store itself is already written.
  } finally {
    if (directory !== undefined) fs.closeSync(directory);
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
  createJob(job: NewJob): BatchJob {
    const created = newJob(job);
    this.jobs.set(created.id, created);
    this.dirty.add(created.id);
    return created;
  }

  /**
   * Write a new job before the billable request that it records, unless a job
   * that `conflicts` accepts is already there: that one is returned instead, and
   * nothing is added. The check and the write happen under the file lock, so two
   * sessions cannot both reserve one submission. Throws when the record cannot
   * be written, and then the request must not be sent.
   */
  async reserve(job: NewJob, conflicts: (saved: BatchJob) => boolean): Promise<{ job: BatchJob; existing: boolean }> {
    const created = newJob(job);
    const found = await this.write(created, conflicts);
    return found ? { job: found, existing: true } : { job: created, existing: false };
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
    try {
      await this.write();
      return true;
    } catch (e) {
      console.error(`Failed to save batch store: ${e}`);
      return false;
    }
  }

  /** `save`, adding `added` unless a job conflicts with it. Returns that job, and then writes nothing. */
  private async write(added?: BatchJob, conflicts?: (saved: BatchJob) => boolean): Promise<BatchJob | undefined> {
    const fs = await import("fs");
    const { dirname } = await import("path");
    const unlock = await this.lock();
    try {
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

      if (added) {
        const found = [...merged.values()].find(conflicts!);
        if (found) {
          this.jobs.set(found.id, found);
          return found;
        }
        merged.set(added.id, added);
      }

      const data = {
        version: 1,
        savedAt: Date.now(),
        // Entries this version cannot read go back as they were: one may still name a billed batch.
        jobs: [...Array.from(merged.entries()).map(([id, job]) => ({ id, job })), ...damaged],
      };
      const temp = `${this.storePath}.${process.pid}.tmp`;
      const file = fs.openSync(temp, "w", 0o600);
      try {
        fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf-8");
        // On disk before the rename, so a power loss leaves the old store or the new one.
        fs.fsyncSync(file);
      } finally {
        fs.closeSync(file);
      }
      fs.renameSync(temp, this.storePath);
      syncDirectory(fs, dirname(this.storePath));
      if (added) this.jobs.set(added.id, added);
      this.dirty.clear();
      this.deleted.clear();
      return undefined;
    } finally {
      unlock();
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
