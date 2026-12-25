/** Permission requests of the harnesses whose SDK asks through a callback. */

import type { ApprovalDecision, ApprovalRequest, HarnessEvent, HarnessStatus } from "./types";

/**
 * Who answers the agent's permission requests:
 *
 * - `ask`: the program, with `approve()`. The agent waits until then.
 * - `decline`: nobody is there, so every request is declined and listed in the status.
 * - `approve`: every request is approved without anyone looking at it.
 */
export type PermissionMode = "ask" | "decline" | "approve";

export interface HarnessPermissionOptions {
	/** Defaults to `ask`. The OMP tools use `decline` unless the user's settings say `approve`. */
	permissions?: PermissionMode;
}

interface Waiting {
	approval: ApprovalRequest;
	answer: (decision: { approved: boolean; reason?: string }) => void;
}

/** Answers permission requests, and keeps what `status()` reports about them. */
export class PermissionDesk {
	private _waiting = new Map<string, Map<string, Waiting>>();
	private _declined = new Map<string, string[]>();

	constructor(
		private _mode: PermissionMode,
		private _emit: (event: HarnessEvent) => void,
	) {}

	/**
	 * Get an answer to a request. `needsPerson` marks one that a policy reserves
	 * for a person: it is never approved automatically.
	 */
	async request(
		sessionId: string,
		approval: ApprovalRequest,
		options: { needsPerson?: boolean; signal?: AbortSignal } = {},
	): Promise<{ approved: boolean; reason?: string }> {
		const { signal } = options;
		if (signal?.aborted) return { approved: false };
		const event = (body: object) => this._emit({ timestamp: new Date().toISOString(), sessionId, ...body } as HarnessEvent);

		let decision: { approved: boolean; reason?: string };
		if (this._mode === "ask") {
			const waiting = this._waiting.get(sessionId) ?? new Map<string, Waiting>();
			this._waiting.set(sessionId, waiting);
			const answered = new Promise<{ approved: boolean; reason?: string }>((resolve) => {
				waiting.set(approval.id, { approval, answer: resolve });
				signal?.addEventListener("abort", () => resolve({ approved: false }), { once: true });
			});
			// A listener can call approve() at once, so the request has to be in place first.
			event({ type: "permission_requested", approval });
			decision = await answered;
			waiting.delete(approval.id);
		} else {
			event({ type: "permission_requested", approval });
			decision = { approved: this._mode === "approve" && !options.needsPerson };
			if (!decision.approved) {
				this._declined.set(sessionId, [...(this._declined.get(sessionId) ?? []), approval.description]);
			}
		}
		event({ type: "permission_resolved", requestId: approval.id, approved: decision.approved });
		return decision;
	}

	/** Answer a waiting request. */
	answer(sessionId: string, decision: ApprovalDecision): void {
		const waiting = this._waiting.get(sessionId)?.get(decision.requestId);
		if (!waiting) throw new Error(`Permission request ${decision.requestId} is not waiting for an answer`);
		waiting.answer({ approved: decision.approved, reason: decision.reason });
	}

	status(sessionId: string): Pick<HarnessStatus, "pendingApprovals" | "declinedPermissions"> {
		const waiting = [...(this._waiting.get(sessionId)?.values() ?? [])].map(({ approval }) => approval);
		const declined = this._declined.get(sessionId);
		return {
			...(waiting.length > 0 ? { pendingApprovals: waiting } : {}),
			...(declined ? { declinedPermissions: declined } : {}),
		};
	}

	forget(sessionId: string): void {
		this._waiting.delete(sessionId);
		this._declined.delete(sessionId);
	}

	clear(): void {
		this._waiting.clear();
		this._declined.clear();
	}
}
