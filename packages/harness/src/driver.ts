/**
 * Unified HarnessDriver contract.
 *
 * Every external coding-agent harness adapter implements this interface.
 * The driver abstracts away harness-specific protocols (JSONL stdio, JSON-RPC,
 * HTTP/SSE, structured CLI, etc.) behind a consistent API.
 */

import type {
	HarnessCapabilities,
	HarnessSession,
	HarnessTaskRequest,
	HarnessInput,
	HarnessEvent,
	HarnessStatus,
	ApprovalDecision,
} from "./types";

/**
 * Unified interface for controlling an external coding-agent harness.
 *
 * Implementations handle protocol-specific details (JSONL, JSON-RPC, HTTP/SSE,
 * CLI, etc.) while exposing a consistent API for session management, event
 * streaming, and control operations.
 */
export interface HarnessDriver {
	// =========================================================================
	// Identity
	// =========================================================================

	/** Unique harness identifier (e.g., "omp-rpc", "claude-code", "codex-app-server"). */
	id: string;

	/** Human-readable name. */
	name: string;

	// =========================================================================
	// Capabilities
	// =========================================================================

	/**
	 * Returns the harness's capabilities.
	 *
	 * This is a static call — it does not require a running session.
	 * It describes what the harness can and cannot do.
	 */
	capabilities(): HarnessCapabilities;

	// =========================================================================
	// Session Lifecycle
	// =========================================================================

	/**
	 * Start a new harness session.
	 *
	 * @returns A session handle that can be used for all subsequent operations.
	 */
	start(request: HarnessTaskRequest): Promise<HarnessSession>;

	/**
	 * Send input to a running harness session.
	 *
	 * The harness processes the input and emits events via the `events()` stream.
	 */
	send(session: HarnessSession, input: HarnessInput): Promise<void>;

	/**
	 * Stream normalized events from a harness session.
	 *
	 * Returns an async iterable that yields events as they occur.
	 * The caller should consume this stream to receive real-time updates.
	 */
	events(session: HarnessSession): AsyncIterable<HarnessEvent>;

	/**
	 * Get the current status of a harness session.
	 */
	status(session: HarnessSession): Promise<HarnessStatus>;

	/**
	 * Cancel a running harness session.
	 *
	 * The harness should stop its current turn and transition to a cancelled state.
	 */
	cancel(session: HarnessSession): Promise<void>;

	/**
	 * Resume a previously created session.
	 *
	 * Only available if the harness supports session persistence.
	 * Returns a new session handle for the resumed session.
	 */
	resume?(session: HarnessSession): Promise<HarnessSession>;

	/**
	 * Approve or reject a permission request.
	 *
	 * Only available if the harness supports permission forwarding.
	 */
	approve?(session: HarnessSession, decision: ApprovalDecision): Promise<void>;

	/**
	 * Clean up resources associated with this driver.
	 *
	 * Called when the extension is unloaded or the driver is being disposed.
	 */
	dispose?(): Promise<void>;
}

/**
 * Result of a capability check.
 */
export type CapabilityResult<T> =
	| { success: true; value: T }
	| { success: false; error: string };

/**
 * Check whether a driver supports a specific capability.
 *
 * Returns a clear unsupported-capability result rather than silently
 * emulating behavior incorrectly.
 */
export function checkCapability(
	driver: HarnessDriver,
	capability: keyof HarnessCapabilities,
): CapabilityResult<boolean> {
	const caps = driver.capabilities();
	const value = caps[capability];

	if (value === undefined) {
		return {
			success: false,
			error: `Capability "${capability}" is not defined for harness "${driver.id}"`,
		};
	}

	return { success: true, value: Boolean(value) };
}

/**
 * Require a capability, throwing if unsupported.
 */
export function requireCapability(
	driver: HarnessDriver,
	capability: keyof HarnessCapabilities,
): void {
	const result = checkCapability(driver, capability);
	if (!result.success) {
		throw new Error(result.error);
	}
	if (!result.value) {
		throw new Error(
			`Harness "${driver.id}" does not support "${capability}"`,
		);
	}
}
