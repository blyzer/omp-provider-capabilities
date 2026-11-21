/**
 * Durable batch job persistence.
 *
 * Stores batch job state to disk so jobs survive process restarts.
 * Uses JSON files for compatibility with OMPv1 extension runtime.
 */

import { BatchJob, BatchJobStatus, canTransition } from "./state-machine.js";

export class BatchStore {
  private jobs: Map<string, BatchJob> = new Map();
  private storePath: string;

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
    return true;
  }

  /** Add results to a job. */
  addResults(id: string, results: BatchJob["results"]): boolean {
    const job = this.jobs.get(id);
    if (!job) return false;
    job.results = results;
    return true;
  }

  /** Delete a job. */
  deleteJob(id: string): boolean {
    return this.jobs.delete(id);
  }

  /** Save all jobs to disk. */
  async save(): Promise<void> {
    const data = {
      version: 1,
      savedAt: Date.now(),
      jobs: Array.from(this.jobs.entries()).map(([id, job]) => ({ id, job })),
    };
    try {
      const fs = await import("fs");
      fs.writeFileSync(this.storePath, JSON.stringify(data, null, 2), "utf-8");
    } catch (e) {
      console.error(`Failed to save batch store: ${e}`);
    }
  }

  /** Restore jobs from disk. */
  async restore(): Promise<void> {
    try {
      const fs = await import("fs");
      if (!fs.existsSync(this.storePath)) return;
      const raw = fs.readFileSync(this.storePath, "utf-8");
      const data = JSON.parse(raw);
      if (data?.jobs?.length) {
        for (const { id, job } of data.jobs) {
          this.jobs.set(id, job);
        }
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
