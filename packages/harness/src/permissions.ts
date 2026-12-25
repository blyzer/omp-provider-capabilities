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

interface PermissionAnswer {
	approved: boolean;
	reason?: string;
}

interface Waiting {
	approval: ApprovalRequest;
	/** `outcome` is what to report when it differs from the answer. */
	settle: (answer: PermissionAnswer, outcome?: boolean) => void;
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
	 * for a person: it is never approved automatically. `cannotApprove` marks one
	 * that offers no acceptable way to say yes: it is declined in every mode.
	 */
	async request(
		sessionId: string,
		approval: ApprovalRequest,
		options: { needsPerson?: boolean; cannotApprove?: boolean; signal?: AbortSignal } = {},
	): Promise<PermissionAnswer> {
		const { signal } = options;
		if (signal?.aborted) return { approved: false };
		if (this._mode === "ask" && !options.cannotApprove) {
			return new Promise((resolve) => {
				const waiting = this._waiting.get(sessionId) ?? new Map<string, Waiting>();
				this._waiting.set(sessionId, waiting);
				const settle: Waiting["settle"] = (answer, outcome = answer.approved) => {
					if (waiting.get(approval.id)?.settle !== settle) return;
					waiting.delete(approval.id);
					signal?.removeEventListener("abort", onAbort);
					this._resolved(sessionId, approval.id, outcome);
					resolve(answer);
				};
				const onAbort = () => settle({ approved: false });
				// The same request asked again replaces the earlier one.
				waiting.get(approval.id)?.settle({ approved: false });
				waiting.set(approval.id, { approval, settle });
				signal?.addEventListener("abort", onAbort, { once: true });
				// A listener can call approve() at once, so the request has to be in place first.
				this._requested(sessionId, approval);
			});
		}
		this._requested(sessionId, approval);
		// A listener can cancel the session.
		if (signal?.aborted) {
			this._resolved(sessionId, approval.id, false);
			return { approved: false };
		}
		const approved = this._mode === "approve" && !options.needsPerson && !options.cannotApprove;
		if (!approved) this._declined.set(sessionId, [...(this._declined.get(sessionId) ?? []), approval.description]);
		this._resolved(sessionId, approval.id, approved);
		return { approved };
	}

	private _requested(sessionId: string, approval: ApprovalRequest): void {
		this._emit({ type: "permission_requested", timestamp: new Date().toISOString(), sessionId, approval } as HarnessEvent);
	}

	private _resolved(sessionId: string, requestId: string, approved: boolean): void {
		this._emit({ type: "permission_resolved", timestamp: new Date().toISOString(), sessionId, requestId, approved } as HarnessEvent);
	}

	/** The agent's side decided these requests itself, so nobody has to answer them any more. */
	withdraw(sessionId: string, matches: (requestId: string) => boolean, approved: boolean): void {
		for (const [id, { settle }] of [...(this._waiting.get(sessionId) ?? [])]) {
			if (matches(id)) settle({ approved: false }, approved);
		}
	}

	/** Answer a waiting request. */
	answer(sessionId: string, decision: ApprovalDecision): void {
		const waiting = this._waiting.get(sessionId)?.get(decision.requestId);
		if (!waiting) throw new Error(`Permission request ${decision.requestId} is not waiting for an answer`);
		waiting.settle({ approved: decision.approved, reason: decision.reason });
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
