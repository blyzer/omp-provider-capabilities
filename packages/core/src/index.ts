/**
 * @omp-provider-capabilities/core
 *
 * Shared infrastructure for OMP provider capabilities extensions.
 * Provides batch execution, credential resolution, capability registry,
 * beta features, and OpenAI-compatible batch client.
 */

// Batch infrastructure
export {
  BatchJobStatus,
  VALID_TRANSITIONS,
  canTransition,
} from "./batch/state-machine.js";
export type {
  BatchRequest,
  BatchResult,
  BatchJob,
} from "./batch/state-machine.js";
export type {
  BatchJobStatus as BatchJobStatusType,
  BatchRequest as BatchRequestType,
  BatchResult as BatchResultType,
  BatchJob as BatchJobType,
} from "./batch/state-machine.js";

export { BatchStore } from "./batch/persistence.js";
export { BatchEligibility } from "./batch/eligibility.js";
export type { EligibilityResult, EligibilityOptions } from "./batch/eligibility.js";

export { OpenAICompatibleBatchClient } from "./batch/openai-compatible.js";
export type { OpenAICompatibleBatchConfig } from "./batch/openai-compatible.js";

// Credential resolution
export { CredentialResolver } from "./credentials/resolver.js";
export type { ResolvedCredential, CredentialAdapter } from "./credentials/resolver.js";

// Provider capabilities
export {
  CapabilityRegistry,
  FeatureStatus,
  ProviderId,
} from "./providers/capabilities.js";
export type {
  FeatureDef,
  BatchCapability,
  ProviderCapability,
} from "./providers/capabilities.js";

// Beta features
export { BetaFeatureRegistry } from "./features/beta-features.js";
export type { BetaFeatureConfig } from "./features/beta-features.js";
