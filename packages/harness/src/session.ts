/**
 * Session manager — tracks and manages harness sessions.
 *
 * Provides session lifecycle tracking, state transitions, and event correlation.
 */

import type {
	HarnessSession,
	HarnessSessionState,
	HarnessEvent,
	HarnessStatus,
	ApprovalRequest,
	HarnessUsage,
} from "./types";

/**
 * Session manager tracks active sessions and their state.
 */
export class SessionManager {
	private sessions = new Map<string, HarnessSession>();
	private eventListeners = new Map<
		string,
		Array<(event: HarnessEvent) => void>
	>();
	private usageAccumulators = new Map<string, HarnessUsage>();

	/** Register a new session. */
	register(session: HarnessSession): void {
		this.sessions.set(session.id, session);
		this.usageAccumulators.set(session.id, {
			inputTokens: 0,
			outputTokens: 0,
			requests: 0,
			durationMs: 0,
		});
	}

	/** Get a session by ID. */
	get(id: string): HarnessSession | undefined {
		return this.sessions.get(id);
	}

	/** Update session state. */
	updateState(id: string, state: HarnessSessionState): void {
		const session = this.sessions.get(id);
		if (!session) return;

		session.state = state;
		session.updatedAt = new Date().toISOString();
	}

	/** List all active sessions. */
	list(): HarnessSession[] {
		return Array.from(this.sessions.values());
	}

	/** List sessions by harness ID. */
	listByHarness(harnessId: string): HarnessSession[] {
		return this.list().filter((s) => s.harnessId === harnessId);
	}

	/** Remove a completed/cancelled session. */
	remove(id: string): void {
		this.sessions.delete(id);
		this.eventListeners.delete(id);
		this.usageAccumulators.delete(id);
	}

	/**
	 * Process a normalized event, updating session state and usage.
	 */
	processEvent(event: HarnessEvent): void {
		const { sessionId, type } = event;

		// Update session state based on event type
		switch (type) {
			case "turn_started":
				this.updateState(sessionId, "running");
				break;
			case "turn_completed":
			case "turn_failed":
				// Session may go idle or stay running depending on context
				break;
			case "session_cancelled":
				this.updateState(sessionId, "cancelled");
				break;
			case "session_terminated":
				this.updateState(sessionId, "terminated");
				break;
			case "usage":
				this.accumulateUsage(
					sessionId,
					(event as any).usage as HarnessUsage,
				);
				break;
		}

		// Notify listeners
		const listeners = this.eventListeners.get(sessionId);
		if (listeners) {
			for (const listener of listeners) {
				try {
					listener(event);
				} catch (e) {
					console.error(
						`Error in event listener for session ${sessionId}:`,
						e,
					);
				}
			}
		}
	}

	/**
	 * Subscribe to events for a session.
	 * Returns an unsubscribe function.
	 */
	onEvent(
		sessionId: string,
		listener: (event: HarnessEvent) => void,
	): () => void {
		const listeners =
			this.eventListeners.get(sessionId) || [];
		listeners.push(listener);
		this.eventListeners.set(sessionId, listeners);

		return () => {
			const idx = listeners.indexOf(listener);
			if (idx >= 0) listeners.splice(idx, 1);
		};
	}

	/**
	 * Accumulate usage statistics for a session.
	 */
	private accumulateUsage(sessionId: string, usage: HarnessUsage): void {
		const acc = this.usageAccumulators.get(sessionId);
		if (!acc) return;

		acc.inputTokens += usage.inputTokens;
		acc.outputTokens += usage.outputTokens;
		acc.requests += usage.requests;
		acc.durationMs += usage.durationMs;
		if (usage.costUsd) {
			acc.costUsd = (acc.costUsd || 0) + usage.costUsd;
		}
		if (usage.cacheReadTokens) {
			acc.cacheReadTokens =
				(acc.cacheReadTokens || 0) + usage.cacheReadTokens;
		}
		if (usage.cacheWriteTokens) {
			acc.cacheWriteTokens =
				(acc.cacheWriteTokens || 0) + usage.cacheWriteTokens;
		}
	}

	/**
	 * Get accumulated usage for a session.
	 */
	getUsage(sessionId: string): HarnessUsage | undefined {
		return this.usageAccumulators.get(sessionId);
	}

	/**
	 * Get status for a session.
	 */
	getStatus(sessionId: string): HarnessStatus | null {
		const session = this.sessions.get(sessionId);
		if (!session) return null;

		return {
			state: session.state,
			turnActive: session.state === "running",
			usage: this.getUsage(sessionId),
		};
	}
}

/** Global singleton session manager. */
export const sessionManager = new SessionManager();
