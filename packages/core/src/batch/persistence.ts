/**
 * Durable batch job persistence.
 *
 * Stores batch job state to disk so jobs survive process restarts.
 * Uses JSON files for compatibility with OMPv1 extension runtime.
 */

import { BatchJob, BatchJobStatus, canTransition } from "./state-machine.js";

function parseStore(raw: string): Array<{ id: string; job: BatchJob }> {
  const jobs = JSON.parse(raw)?.jobs;
  return Array.isArray(jobs) ? jobs : [];
}

export class BatchStore {
  private jobs: Map<string, BatchJob> = new Map();
  private storePath: string;
  /** Jobs this instance changed since the last save. Only these overwrite the file. */
  private dirty: Set<string> = new Set();
  private deleted: Set<string> = new Set();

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
   * into what is there instead of replacing it.
   */
  async save(): Promise<void> {
    if (this.dirty.size === 0 && this.deleted.size === 0) return;
    try {
      const fs = await import("fs");
      // Synchronous from here on, so stores in this process cannot interleave.
      const merged = new Map<string, BatchJob>();
      if (fs.existsSync(this.storePath)) {
        try {
          for (const { id, job } of parseStore(fs.readFileSync(this.storePath, "utf-8"))) merged.set(id, job);
        } catch (e) {
          const backup = `${this.storePath}.corrupt-${Date.now()}`;
          fs.renameSync(this.storePath, backup);
          console.error(`Batch store was unreadable and was moved to ${backup}: ${e}`);
        }
      }
      for (const id of this.dirty) merged.set(id, this.jobs.get(id)!);
      for (const id of this.deleted) merged.delete(id);

      const data = {
        version: 1,
        savedAt: Date.now(),
        jobs: Array.from(merged.entries()).map(([id, job]) => ({ id, job })),
      };
      const temp = `${this.storePath}.${process.pid}.tmp`;
      fs.writeFileSync(temp, JSON.stringify(data, null, 2), { encoding: "utf-8", mode: 0o600 });
      fs.renameSync(temp, this.storePath);
      this.dirty.clear();
      this.deleted.clear();
    } catch (e) {
      console.error(`Failed to save batch store: ${e}`);
    }
  }

  /** Load jobs from disk. Unsaved changes in this instance win. */
  async restore(): Promise<void> {
    try {
      const fs = await import("fs");
      if (!fs.existsSync(this.storePath)) return;
      for (const { id, job } of parseStore(fs.readFileSync(this.storePath, "utf-8"))) {
        if (!this.dirty.has(id) && !this.deleted.has(id)) this.jobs.set(id, job);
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
