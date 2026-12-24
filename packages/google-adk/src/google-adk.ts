/**
 * Google ADK harness adapter using @google/adk.
 *
 * Runs one LlmAgent turn per session, each in its own process (see worker.mjs). The agent has no
 * tools: it answers from the task text and cannot read files or run commands.
 * This is not Antigravity; OMPv1 supports the Antigravity CLI natively.
 *
 * @see https://github.com/google/adk-js
 */

import { spawn } from "node:child_process";
import { EventEmitter } from "node:events";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import type {
	ApprovalDecision,
	HarnessCapabilities,
	HarnessDriver,
	HarnessEvent,
	HarnessInput,
	HarnessSession,
	HarnessSessionState,
	HarnessStatus,
	HarnessTaskRequest,
	HarnessUsage,
} from "@omp-provider-capabilities/harness";

const DEFAULT_MODEL = "gemini-flash-latest";
/** Finished sessions that can still be read. */
const MAX_FINISHED = 50;

/** Status, plus the answer once there is one. */
export interface GoogleAdkStatus extends HarnessStatus {
	output?: string;
}

/** Starts each message from the worker. */
const MARK = "\u001eadk ";

interface WorkerEvent {
	type: "event";
	errorCode?: string;
	errorMessage?: string;
	finishReason?: string;
	partial?: boolean;
	usage?: Record<string, number | undefined>;
	text: string;
	calls: Array<{ id?: string; name?: string; args?: Record<string, unknown> }>;
	results: Array<{ id?: string; name?: string; response?: Record<string, unknown> }>;
}

type WorkerMessage = WorkerEvent | { type: "started" } | { type: "done" } | { type: "failed"; error: string };

interface Run {
	session: HarnessSession;
	abort: AbortController;
	startedAt: number;
	turnNumber: number;
	usage: HarnessUsage;
	output: string;
	error?: string;
	/** Every event so far, so a subscriber that arrives late misses nothing. */
	log: HarnessEvent[];
}

const isDone = (state: HarnessSessionState) => state === "completed" || state === "failed" || state === "cancelled";

export class GoogleAdkAdapter extends EventEmitter implements HarnessDriver {
	readonly id = "google-adk";
	readonly name = "Google ADK";

	private _apiKey: string | undefined;
	private _initialized = false;
	private _runs = new Map<string, Run>();

	/** `worker` replaces the script that runs ADK, for tests. */
	constructor(private _worker = fileURLToPath(new URL("./worker.mjs", import.meta.url))) {
		super();
		// Every open events() reader is a listener.
		this.setMaxListeners(0);
	}

	/**
	 * Without a key, the SDK reads GOOGLE_GENAI_API_KEY, GOOGLE_API_KEY or
	 * GEMINI_API_KEY itself, or its Vertex AI variables.
	 */
	initialize(apiKey?: string): void {
		this._apiKey = apiKey;
		this._initialized = true;
	}

	capabilities(): HarnessCapabilities {
		return {
			persistentSessions: false,
			liveSteering: false,
			structuredEvents: true,
			cancellation: true,
			resumption: false,
			permissionHandling: false,
			usageReporting: true,
			modelSelection: true,
			workspaceIsolation: false,
			concurrentSessions: true,
			structuredOutput: false,
			protocol: "sdk",
		};
	}

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		if (!this._initialized) {
			throw new Error("Google ADK adapter not initialized. Call initialize(apiKey?) first.");
		}
		const now = new Date().toISOString();
		const session: HarnessSession = {
			id: `google_adk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
			harnessId: this.id,
			state: "created",
			createdAt: now,
			updatedAt: now,
			ompTaskId: request.ompTaskId,
		};
		const run: Run = {
			session,
			abort: new AbortController(),
			startedAt: Date.now(),
			turnNumber: 0,
			usage: { inputTokens: 0, outputTokens: 0, requests: 0, durationMs: 0 },
			output: "",
			log: [],
		};
		const finished = [...this._runs.values()].filter((other) => isDone(other.session.state));
		for (const old of finished.slice(0, -MAX_FINISHED + 1)) this._runs.delete(old.session.id);
		this._runs.set(session.id, run);
		this._emit(run, "session_created", { session });
		void this._execute(run, request);
		return session;
	}

	async send(_session: HarnessSession, _input: HarnessInput): Promise<void> {
		throw new Error("Google ADK sessions take one task. Start a new session for a follow-up.");
	}

	async approve(_session: HarnessSession, _decision: ApprovalDecision): Promise<void> {
		throw new Error("Google ADK sessions never ask for approval.");
	}

	/** All events of a session from its start. Ends when the session does. */
	async *events(session: HarnessSession): AsyncIterable<HarnessEvent> {
		const run = this._find(session.id);
		let wake = () => {};
		const listener = () => wake();
		this.on("event", listener);
		try {
			for (let next = 0; ; ) {
				while (next < run.log.length) yield run.log[next++];
				if (isDone(run.session.state)) return;
				await new Promise<void>((resolve) => {
					wake = resolve;
				});
			}
		} finally {
			this.off("event", listener);
		}
	}

	async status(session: Pick<HarnessSession, "id">): Promise<GoogleAdkStatus> {
		const run = this._find(session.id);
		return {
			state: run.session.state,
			turnNumber: run.turnNumber,
			turnActive: run.session.state === "running",
			usage: { ...run.usage },
			...(run.output && { output: run.output }),
			...(run.error && { error: run.error }),
		};
	}

	async cancel(session: Pick<HarnessSession, "id">): Promise<void> {
		const run = this._find(session.id);
		if (isDone(run.session.state)) {
			throw new Error(`Session ${session.id} is already ${run.session.state}`);
		}
		this._cancel(run);
	}

	async dispose(): Promise<void> {
		for (const run of this._runs.values()) {
			if (!isDone(run.session.state)) this._cancel(run);
		}
		this._runs.clear();
	}

	private _find(id: string): Run {
		const run = this._runs.get(id);
		if (!run) throw new Error(`Unknown Google ADK session: ${id}`);
		return run;
	}

	private _emit(run: Run, type: HarnessEvent["type"], fields: Record<string, unknown> = {}): void {
		const event = { type, timestamp: new Date().toISOString(), sessionId: run.session.id, ...fields } as HarnessEvent;
		run.log.push(event);
		try {
			this.emit("event", event);
		} catch (error) {
			// A faulty listener must not end the session.
			console.error("Google ADK event listener failed:", error);
		}
	}

	private _setState(run: Run, state: HarnessSessionState): void {
		run.session.state = state;
		run.session.updatedAt = new Date().toISOString();
		run.usage.durationMs = Date.now() - run.startedAt;
	}

	private _cancel(run: Run): void {
		this._setState(run, "cancelled");
		run.abort.abort();
		this._emit(run, "session_cancelled");
	}

	private _fail(run: Run, turnId: string, error: string): void {
		run.error = error;
		this._setState(run, "failed");
		this._emit(run, "turn_failed", { turnId, turnNumber: run.turnNumber, error });
	}

	private async _execute(run: Run, request: HarnessTaskRequest): Promise<void> {
		const turnId = `turn_${run.session.id}`;
		const timeout = request.timeoutMs
			? setTimeout(() => {
					if (isDone(run.session.state)) return;
					// End the session here: a model that ignores the signal would keep it running.
					this._fail(run, turnId, `Timed out after ${request.timeoutMs} ms`);
					run.abort.abort();
				}, request.timeoutMs)
			: undefined;
		let error: string | undefined;
		try {
			error = await this._runTurn(run, request, turnId);
		} catch (thrown) {
			error = thrown instanceof Error ? thrown.message : String(thrown);
		} finally {
			clearTimeout(timeout);
		}

		// A session that was cancelled or timed out keeps that state, whatever the SDK did afterwards.
		if (isDone(run.session.state)) return;
		const turn = { turnId, turnNumber: run.turnNumber };
		if (error) return this._fail(run, turnId, error);
		this._setState(run, "completed");
		this._emit(run, "message", { turnId, text: run.output, isFinal: true });
		this._emit(run, "turn_completed", { ...turn, durationMs: run.usage.durationMs, usage: { ...run.usage } });
	}

	/** Run the agent in its own process. Returns the error that ADK reported, if any. */
	private async _runTurn(run: Run, request: HarnessTaskRequest, turnId: string): Promise<string | undefined> {
		// OMP can be a compiled binary. With this variable it behaves as plain Bun.
		const child = spawn(process.execPath, [this._worker], {
			env: { ...process.env, BUN_BE_BUN: "1" },
			stdio: ["pipe", "pipe", "pipe"],
			windowsHide: true,
		});
		const kill = () => child.kill("SIGKILL");
		run.abort.signal.addEventListener("abort", kill, { once: true });
		let stderr = "";
		child.stderr.on("data", (chunk) => {
			stderr = (stderr + chunk).slice(-2000);
		});
		const exit = new Promise<string>((resolve) => {
			child.once("error", (error) => resolve(error.message));
			child.once("close", (code, signal) => resolve(`The ADK process ended early (${signal ?? code}). ${stderr}`.trim()));
		});
		// A process that already ended reports its reason through `exit`.
		child.stdin.on("error", () => {});
		const model = (request.model || DEFAULT_MODEL).replace(/^google\//, "");
		child.stdin.write(`${JSON.stringify({ task: request.task, model, apiKey: this._apiKey })}\n`);

		const requestedAt = new Map<string, number>();
		let error: string | undefined;
		try {
			for await (const line of createInterface({ input: child.stdout })) {
				if (isDone(run.session.state)) return;
				const start = line.indexOf(MARK);
				if (start === -1) continue;
				const message = JSON.parse(line.slice(start + MARK.length)) as WorkerMessage;
				if (message.type === "failed") return message.error;
				if (message.type === "done") return error ?? (run.output ? undefined : "The model returned no text");
				if (message.type === "started") {
					run.turnNumber = 1;
					this._setState(run, "running");
					this._emit(run, "turn_started", { turnId, turnNumber: 1 });
					continue;
				}
				error = this._onEvent(run, turnId, message, requestedAt) ?? error;
			}
			return await exit;
		} finally {
			run.abort.signal.removeEventListener("abort", kill);
			kill();
		}
	}

	/** Record one ADK event. Returns the error it carries, if any. */
	private _onEvent(run: Run, turnId: string, event: WorkerEvent, requestedAt: Map<string, number>): string | undefined {
		if (event.text) this._emit(run, "message", { turnId, text: event.text, isFinal: false });
		// ADK reports model and API failures as events instead of throwing them.
		let error = [event.errorCode, event.errorMessage].filter(Boolean).join(": ") || undefined;
		// The complete event that follows repeats the text and usage of partial ones.
		if (event.partial) return error;
		run.output += event.text;
		if (event.finishReason && !["STOP", "FINISH_REASON_UNSPECIFIED"].includes(event.finishReason)) {
			error ??= `The answer stopped early: ${event.finishReason}`;
		}
		const usage = event.usage;
		if (usage) {
			run.usage.requests++;
			run.usage.inputTokens += usage.promptTokenCount ?? 0;
			run.usage.outputTokens += (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0);
			run.usage.cacheReadTokens = (run.usage.cacheReadTokens ?? 0) + (usage.cachedContentTokenCount ?? 0);
		}
		for (const call of event.calls) {
			const toolExecutionId = call.id ?? call.name ?? "";
			requestedAt.set(toolExecutionId, Date.now());
			this._emit(run, "tool_requested", {
				turnId,
				toolExecutionId,
				toolName: call.name ?? "",
				parameters: call.args ?? {},
			});
		}
		for (const result of event.results) {
			const toolExecutionId = result.id ?? result.name ?? "";
			const failure = result.response?.error;
			this._emit(run, "tool_completed", {
				turnId,
				toolExecutionId,
				toolName: result.name ?? "",
				success: failure === undefined,
				...(failure !== undefined && { error: String(failure) }),
				durationMs: Date.now() - (requestedAt.get(toolExecutionId) ?? Date.now()),
			});
		}
		return error;
	}
}

export function createGoogleAdkAdapter(): GoogleAdkAdapter {
	return new GoogleAdkAdapter();
}
