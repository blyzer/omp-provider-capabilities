/** Event log and result handling shared by the harness adapters. */

import { EventEmitter } from "node:events";
import type { HarnessEvent, HarnessSession, MessageEvent, SessionTerminatedEvent, TurnFailedEvent } from "./types";

/** Finished sessions whose events stay readable. */
const MAX_FINISHED = 50;

const TURN_END = new Set(["turn_completed", "turn_failed", "session_cancelled", "session_terminated"]);

interface SessionLog {
	events: HarnessEvent[];
	/** No turn is running. A new `turn_started` clears it. */
	done: boolean;
	output?: string;
	error?: string;
	wake: Set<() => void>;
}

/**
 * Keeps every event an adapter emits as `"event"`, so `events()` can be read at
 * any time and `status()` can return the agent's answer.
 */
export abstract class HarnessAdapterBase extends EventEmitter {
	private _logs = new Map<string, SessionLog>();

	constructor() {
		super();
		this.setMaxListeners(0);
	}

	override emit(name: string | symbol, ...args: any[]): boolean {
		if (name === "event" && !this._record(args[0] as HarnessEvent)) return false;
		const listeners = this.rawListeners(name);
		if (listeners.length === 0) return super.emit(name, ...args);
		for (const listener of listeners) {
			try {
				listener.apply(this, args);
			} catch (error) {
				// A listener's own bug must not change how the run ends, or what the others see.
				process.emitWarning(error instanceof Error ? error : String(error));
			}
		}
		return true;
	}

	/**
	 * A session's events from the beginning. The stream ends with the current
	 * turn: `turn_completed`, `turn_failed`, `session_cancelled` or
	 * `session_terminated`.
	 */
	async *events(session: HarnessSession): AsyncIterable<HarnessEvent> {
		const log = this._logs.get(session.id);
		if (!log) throw new Error(`Session ${session.id} not found`);
		for (let next = 0; ; ) {
			while (next < log.events.length) yield log.events[next++];
			if (log.done) return;
			await new Promise<void>((resolve) => log.wake.add(resolve));
		}
	}

	/** The agent's answer and error in the latest turn. */
	protected _result(sessionId: string): { output?: string; error?: string } {
		const log = this._logs.get(sessionId);
		return {
			...(log?.output !== undefined ? { output: log.output } : {}),
			...(log?.error !== undefined ? { error: log.error } : {}),
		};
	}

	/** Drop what the adapter itself stores about an old session. */
	protected abstract _forget(sessionId: string): void;

	/** End every open `events()` stream and drop the logs. */
	protected _clearLogs(): void {
		for (const log of this._logs.values()) {
			log.done = true;
			this._wake(log);
		}
		this._logs.clear();
	}

	/** Returns false for an event that arrives after the turn has ended. */
	private _record(event: HarnessEvent): boolean {
		const starts = event.type === "session_created" || event.type === "session_resumed" || event.type === "turn_started";
		let log = this._logs.get(event.sessionId);
		if (!log) {
			if (!starts) return true;
			log = { events: [], done: false, wake: new Set() };
			this._logs.set(event.sessionId, log);
		}
		if (event.type === "turn_started") {
			log.done = false;
			log.output = undefined;
			log.error = undefined;
		} else if (log.done && event.type !== "session_resumed") {
			return false;
		}

		log.events.push(event);
		if (event.type === "message" && (event as MessageEvent).isFinal) log.output = (event as MessageEvent).text;
		if (event.type === "turn_failed" || event.type === "session_terminated") {
			log.error = (event as TurnFailedEvent | SessionTerminatedEvent).error;
		}
		if (TURN_END.has(event.type)) {
			log.done = true;
			this._prune(event.sessionId);
		}
		this._wake(log);
		return true;
	}

	private _wake(log: SessionLog): void {
		for (const resolve of log.wake) resolve();
		log.wake.clear();
	}

	private _prune(latest: string): void {
		// Move the session to the end, so the map is ordered by when a turn last ended.
		const log = this._logs.get(latest)!;
		this._logs.delete(latest);
		this._logs.set(latest, log);
		const finished = [...this._logs].filter(([, l]) => l.done);
		for (const [id] of finished.slice(0, Math.max(0, finished.length - MAX_FINISHED))) {
			this._logs.delete(id);
			this._forget(id);
		}
	}
}
