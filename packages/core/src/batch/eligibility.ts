/**
 * Deterministic batch eligibility evaluator.
 *
 * Validates whether requests are eligible for batch submission
 * before they reach the provider API.
 */

import { CapabilityRegistry, ProviderId } from "../providers/capabilities.js";
import { BatchRequest } from "./state-machine.js";

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[];
  warnings: string[];
}

export interface EligibilityOptions {
  maxExpectedCost?: number;
  deadline?: number; // epoch ms
  maxRequests?: number;
}

/**
 * @deprecated Nothing in these packages uses it, and it will be removed in a later release. A batch client checks
 * its provider's limits when it submits.
 */
export class BatchEligibility {
  constructor(private registry: CapabilityRegistry) {}

  /** Evaluate eligibility of requests for a provider. */
  evaluate(
    provider: ProviderId,
    requests: BatchRequest[],
    options: EligibilityOptions = {},
  ): EligibilityResult {
    const reasons: string[] = [];
    const warnings: string[] = [];

    // Check provider supports batch
    if (!this.registry.supportsBatch(provider)) {
      reasons.push(`${provider} does not support batch API`);
      return { eligible: false, reasons, warnings };
    }

    // Check request count
    if (requests.length === 0) {
      reasons.push("No requests provided");
      return { eligible: false, reasons, warnings };
    }

    const batchCap = this.registry.getBatchCapability(provider);
    const maxRequests = options.maxRequests ?? batchCap?.maxRequestsPerBatch ?? 1000;
    if (requests.length > maxRequests) {
      reasons.push(`Too many requests: ${requests.length} > ${maxRequests}`);
    }

    // Check model eligibility
    if (batchCap?.eligibleModels && batchCap.eligibleModels.length > 0) {
      for (const req of requests) {
        const eligible = batchCap.eligibleModels.some((m) => req.model.includes(m.split("-")[0]));
        if (!eligible) {
          reasons.push(`Model ${req.model} is not eligible for ${provider} batch`);
        }
      }
    }

    // Check for interactive requirements
    for (const req of requests) {
      if (req.messages.length === 0) {
        reasons.push(`Request ${req.id} has no messages`);
      }
      // Check for tool results that require immediate execution
      for (const msg of req.messages) {
        if (msg.role === "tool" && typeof msg.content === "string" && msg.content.includes("__IMMEDIATE__")) {
          reasons.push(`Request ${req.id} contains immediate tool results — not batchable`);
        }
      }
    }

    // Check deadline
    if (options.deadline) {
      const now = Date.now();
      if (options.deadline <= now) {
        reasons.push("Deadline has already passed");
      } else if (options.deadline - now < 3600000) {
        warnings.push("Deadline is less than 1 hour away — batch may not complete in time");
      }
    }

    // Check expected cost
    if (options.maxExpectedCost) {
      // Rough estimate: $0.01 per request
      const estimatedCost = requests.length * 0.01;
      if (estimatedCost > options.maxExpectedCost) {
        warnings.push(`Estimated cost $${estimatedCost.toFixed(2)} exceeds budget $${options.maxExpectedCost.toFixed(2)}`);
      }
    }

    const eligible = reasons.length === 0;
    return { eligible, reasons, warnings };
  }

  /** Check if a single request is batchable. */
  isRequestBatchable(request: BatchRequest): boolean {
    if (!request.id || !request.model) return false;
    if (request.messages.length === 0) return false;
    // Requests requiring immediate local tool execution are not batchable
    for (const msg of request.messages) {
      if (msg.role === "tool") return false;
    }
    return true;
  }
}
