/**
 * Batch job state machine.
 *
 * Defines the lifecycle states and transitions for a batch job.
 */

export enum BatchJobStatus {
  PENDING = "pending",
  VALIDATING = "validating",
  SUBMITTING = "submitting",
  SUBMITTED = "submitted",
  PROCESSING = "processing",
  COMPLETED = "completed",
  PARTIALLY_COMPLETED = "partially_completed",
  FAILED = "failed",
  CANCELLING = "cancelling",
  CANCELLED = "cancelled",
  EXPIRED = "expired",
}

export interface BatchRequest {
  id: string;
  model: string;
  messages: Array<{ role: string; content: string }>;
  metadata?: Record<string, unknown>;
}

export interface BatchResult {
  requestId: string;
  success: boolean;
  response?: unknown;
  error?: string;
  usage?: { inputTokens: number; outputTokens: number };
  cost?: number;
}

export interface BatchJob {
  id: string;
  provider: string;
  status: BatchJobStatus;
  requests: BatchRequest[];
  results: BatchResult[];
  providerBatchId?: string;
  createdAt: number;
  submittedAt?: number;
  completedAt?: number;
  error?: string;
  retryCount: number;
  maxRetries: number;
  inputHash: string;
}

/** Valid state transitions. */
export const VALID_TRANSITIONS: Record<BatchJobStatus, BatchJobStatus[]> = {
  [BatchJobStatus.PENDING]: [BatchJobStatus.VALIDATING, BatchJobStatus.CANCELLING],
  [BatchJobStatus.VALIDATING]: [BatchJobStatus.SUBMITTING, BatchJobStatus.FAILED, BatchJobStatus.CANCELLING],
  [BatchJobStatus.SUBMITTING]: [BatchJobStatus.SUBMITTED, BatchJobStatus.FAILED, BatchJobStatus.CANCELLING],
  [BatchJobStatus.SUBMITTED]: [BatchJobStatus.PROCESSING, BatchJobStatus.CANCELLING],
  [BatchJobStatus.PROCESSING]: [
    BatchJobStatus.COMPLETED,
    BatchJobStatus.PARTIALLY_COMPLETED,
    BatchJobStatus.FAILED,
    BatchJobStatus.CANCELLING,
    BatchJobStatus.EXPIRED,
  ],
  [BatchJobStatus.COMPLETED]: [],
  [BatchJobStatus.PARTIALLY_COMPLETED]: [],
  [BatchJobStatus.FAILED]: [BatchJobStatus.PENDING], // retry
  [BatchJobStatus.CANCELLING]: [BatchJobStatus.CANCELLED, BatchJobStatus.FAILED],
  [BatchJobStatus.CANCELLED]: [],
  [BatchJobStatus.EXPIRED]: [],
};

/** Check if a transition is valid. */
export function canTransition(from: BatchJobStatus, to: BatchJobStatus): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}
