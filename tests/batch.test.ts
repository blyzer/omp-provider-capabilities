/**
 * Tests for batch state machine and persistence.
 */

import { BatchJobStatus, canTransition, BatchJob } from "../src/batch/state-machine.js";
import { BatchStore } from "../src/batch/persistence.js";

describe("BatchJobStatus transitions", () => {
  test("pending to validating", () => {
    expect(canTransition(BatchJobStatus.PENDING, BatchJobStatus.VALIDATING)).toBe(true);
  });

  test("validating to submitting", () => {
    expect(canTransition(BatchJobStatus.VALIDATING, BatchJobStatus.SUBMITTING)).toBe(true);
  });

  test("submitting to submitted", () => {
    expect(canTransition(BatchJobStatus.SUBMITTING, BatchJobStatus.SUBMITTED)).toBe(true);
  });

  test("processing to completed", () => {
    expect(canTransition(BatchJobStatus.PROCESSING, BatchJobStatus.COMPLETED)).toBe(true);
  });

  test("processing to partially_completed", () => {
    expect(canTransition(BatchJobStatus.PROCESSING, BatchJobStatus.PARTIALLY_COMPLETED)).toBe(true);
  });

  test("failed to pending (retry)", () => {
    expect(canTransition(BatchJobStatus.FAILED, BatchJobStatus.PENDING)).toBe(true);
  });

  test("completed has no transitions", () => {
    expect(canTransition(BatchJobStatus.COMPLETED, BatchJobStatus.PENDING)).toBe(false);
    expect(canTransition(BatchJobStatus.COMPLETED, BatchJobStatus.FAILED)).toBe(false);
  });

  test("cancelled has no transitions", () => {
    expect(canTransition(BatchJobStatus.CANCELLED, BatchJobStatus.PENDING)).toBe(false);
  });

  test("invalid transition rejected", () => {
    expect(canTransition(BatchJobStatus.PENDING, BatchJobStatus.COMPLETED)).toBe(false);
  });
});

describe("BatchStore", () => {
  let store: BatchStore;

  beforeEach(() => {
    store = new BatchStore(":memory:");
  });

  test("creates a job", () => {
    const job = store.createJob({
      provider: "anthropic",
      status: BatchJobStatus.PENDING,
      requests: [],
      results: [],
      maxRetries: 3,
      inputHash: "test",
    });
    expect(job.id).toBeDefined();
    expect(job.status).toBe(BatchJobStatus.PENDING);
    expect(job.createdAt).toBeGreaterThan(0);
  });

  test("retrieves a job", () => {
    const job = store.createJob({
      provider: "openai",
      status: BatchJobStatus.PENDING,
      requests: [],
      results: [],
      maxRetries: 3,
      inputHash: "test",
    });
    const retrieved = store.getJob(job.id);
    expect(retrieved).toEqual(job);
  });

  test("lists jobs", () => {
    store.createJob({
      provider: "anthropic",
      status: BatchJobStatus.PENDING,
      requests: [],
      results: [],
      maxRetries: 3,
      inputHash: "a",
    });
    store.createJob({
      provider: "openai",
      status: BatchJobStatus.SUBMITTED,
      requests: [],
      results: [],
      maxRetries: 3,
      inputHash: "b",
    });
    expect(store.listJobs().length).toBe(2);
    expect(store.listJobs(BatchJobStatus.PENDING).length).toBe(1);
  });

  test("updates status with valid transition", () => {
    const job = store.createJob({
      provider: "anthropic",
      status: BatchJobStatus.PENDING,
      requests: [],
      results: [],
      maxRetries: 3,
      inputHash: "test",
    });
    expect(store.updateStatus(job.id, BatchJobStatus.VALIDATING)).toBe(true);
    expect(store.getJob(job.id)!.status).toBe(BatchJobStatus.VALIDATING);
  });

  test("rejects invalid transition", () => {
    const job = store.createJob({
      provider: "anthropic",
      status: BatchJobStatus.PENDING,
      requests: [],
      results: [],
      maxRetries: 3,
      inputHash: "test",
    });
    expect(store.updateStatus(job.id, BatchJobStatus.COMPLETED)).toBe(false);
  });

  test("deletes a job", () => {
    const job = store.createJob({
      provider: "anthropic",
      status: BatchJobStatus.PENDING,
      requests: [],
      results: [],
      maxRetries: 3,
      inputHash: "test",
    });
    expect(store.deleteJob(job.id)).toBe(true);
    expect(store.getJob(job.id)).toBeUndefined();
  });

  test("returns status counts", () => {
    store.createJob({
      provider: "anthropic",
      status: BatchJobStatus.PENDING,
      requests: [],
      results: [],
      maxRetries: 3,
      inputHash: "a",
    });
    store.createJob({
      provider: "openai",
      status: BatchJobStatus.PENDING,
      requests: [],
      results: [],
      maxRetries: 3,
      inputHash: "b",
    });
    const counts = store.getStatusCounts();
    expect(counts[BatchJobStatus.PENDING]).toBe(2);
  });

  test("sets completedAt on completion", () => {
    const job = store.createJob({
      provider: "anthropic",
      status: BatchJobStatus.PROCESSING,
      requests: [],
      results: [],
      maxRetries: 3,
      inputHash: "test",
    });
    store.updateStatus(job.id, BatchJobStatus.COMPLETED);
    expect(store.getJob(job.id)!.completedAt).toBeDefined();
  });
});
