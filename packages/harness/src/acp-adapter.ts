/** The adapter behind every harness that is driven through an ACP command. */

import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { statSync } from "node:fs";
import { resolve } from "node:path";
import { HarnessAdapterBase } from "./adapter";
import type { HarnessDriver } from "./driver";
import { ACP_AUTH_REQUIRED, AcpClient, type AcpPermissionRequest, type AcpToolCall, type AcpToolResult } from "./protocol/acp";
import type {
	ApprovalDecision,
	ApprovalRequest,
	HarnessCapabilities,
	HarnessEvent,
	HarnessInput,
	HarnessSession,
	HarnessSessionState,
	HarnessStatus,
	HarnessTaskRequest,
	HarnessUsage,
} from "./types";

export interface AcpHarnessConfig {
	id: string;
	name: string;
	/** The command that speaks ACP on stdin and stdout. */
	command: string;
	args: string[];
	/** Start of the session ids. */
	prefix: string;
}

export interface AcpHarnessOptions {
	/**
	 * Nobody is there to call `approve()` or `send()`: decline the agent's
	 * permission requests and stop its process when the turn ends. The OMP tools
	 * run this way.
	 */
	unattended?: boolean;
}

/** One running agent process. */
interface Agent {
	child: ChildProcess;
	client: AcpClient;
	/** Resolves when the process has exited or could not be started. */
	exited: Promise<string>;
	stderr: string;
	approvals: Map<string, ApprovalRequest>;
	/** Set once the process is being stopped; resolves when it is gone. */
	stopped?: Promise<void>;
	/** Its child processes, listed when it is told to stop. */
	tree?: number[];
	/** cancel() or dispose() came while the session was still starting. */
	abandoned?: boolean;
}

const isAlive = (pid: number): boolean => {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
};

/** The processes started by `root`, and by those. */
function descendants(root: number): number[] {
	let table: number[][];
	try {
		const output = execFileSync("ps", ["-A", "-o", "pid=,ppid="], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
		table = output.trim().split("\n").map((line) => line.trim().split(/\s+/).map(Number));
	} catch {
		return [];
	}
	const found = [root];
	for (const parent of found) for (const [pid, ppid] of table) if (ppid === parent) found.push(pid);
	return found.slice(1);
}

function isRunning({ child, tree = [] }: Agent): boolean {
	return (child.pid !== undefined && child.exitCode === null && child.signalCode === null) || tree.some(isAlive);
}

/** Signal the agent and what it started: the command is often a launcher. */
function signal(agent: Agent, name: "SIGTERM" | "SIGKILL"): void {
	const { child } = agent;
	if (child.pid === undefined) return;
	if (process.platform === "win32") {
		spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" }).on("error", () => child.kill());
		return;
	}
	agent.tree ??= descendants(child.pid);
	child.kill(name);
	for (const pid of agent.tree) {
		try {
			process.kill(pid, name);
		} catch {
			/* already gone */
		}
	}
}

async function waitUntilGone(agent: Agent, ms: number): Promise<boolean> {
	for (const end = Date.now() + ms; isRunning(agent); ) {
		if (Date.now() >= end) return false;
		await new Promise((done) => setTimeout(done, 20));
	}
	return true;
}

/** Agents of every adapter, to stop them when this process exits without dispose(). */
const running = new Set<Agent>();
let watchingExit = false;
function track(agent: Agent): void {
	running.add(agent);
	if (watchingExit) return;
	watchingExit = true;
	process.on("exit", () => {
		for (const left of running) signal(left, "SIGTERM");
	});
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

export class AcpHarnessAdapter extends HarnessAdapterBase implements HarnessDriver {
	readonly id: string;
	readonly name: string;

	/** @internal test seam */
	_sessionState = new Map<string, HarnessSessionState>();
	/** @internal test seam */
	_turnCounters = new Map<string, number>();
	/** @internal test seam */
	_usageStore = new Map<string, HarnessUsage>();

	private _config: AcpHarnessConfig;
	private _unattended: boolean;
	private _sessions = new Map<string, HarnessSession>();
	private _agents = new Map<string, Agent>();
	private _declined = new Map<string, string[]>();
	/** Every agent of this adapter, including those that are still starting. */
	private _children = new Set<Agent>();
	private _starting = new Map<string, Agent>();
	private _resuming = new Map<string, Promise<HarnessSession>>();
	/** The turn in progress. cancel() and dispose() clear it. */
	private _turns = new Map<string, symbol>();

	constructor(config: AcpHarnessConfig, options: AcpHarnessOptions = {}) {
		super();
		this.id = config.id;
		this.name = config.name;
		this._config = config;
		this._unattended = options.unattended ?? false;
	}

	capabilities(): HarnessCapabilities {
		return {
			persistentSessions: true,
			liveSteering: false,
			structuredEvents: true,
			cancellation: true,
			resumption: true,
			permissionHandling: true,
			usageReporting: true,
			modelSelection: true,
			workspaceIsolation: false,
			concurrentSessions: true,
			structuredOutput: false,
			protocol: "acp",
		};
	}

	/** Start the agent and give it the task. Returns once the task is sent, not when it is done. */
	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const session: HarnessSession = {
			id: `${this._config.prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
			harnessId: this.id,
			state: "created",
			createdAt: now,
			updatedAt: now,
			workspacePath: request.workspacePath,
			gitRevision: request.gitRevision,
			ompTaskId: request.ompTaskId,
		};
		const cwd = resolve(request.workspacePath || process.cwd());
		await this._connect(session, cwd, request.env, (client) => client.createSession({ cwd, model: request.model }));
		this._emit(session.id, { type: "session_created", session });
		// A listener can have cancelled it already.
		if (request.task && this._sessionState.get(session.id) === "created") await this.send(session, { content: request.task });
		return session;
	}

	/** Reopen a session by the agent's own id, `remoteId`. */
	async resume(session: HarnessSession): Promise<HarnessSession> {
		const existing = this._sessions.get(session.id);
		if (existing && this._agents.has(session.id)) return existing;
		let resuming = this._resuming.get(session.id);
		if (!resuming) {
			resuming = this._reopen(session).finally(() => this._resuming.delete(session.id));
			this._resuming.set(session.id, resuming);
		}
		return resuming;
	}

	private async _reopen(session: HarnessSession): Promise<HarnessSession> {
		const { remoteId } = session;
		if (!remoteId) throw new Error(`Session ${session.id} has no remote ID`);

		const resumed: HarnessSession = { ...session };
		const cwd = resolve(session.workspacePath || process.cwd());
		await this._connect(resumed, cwd, undefined, (client) => client.resumeSession(remoteId, { cwd }));
		this._setState(session.id, "idle");
		this._emit(session.id, { type: "session_resumed", session: resumed });
		return resumed;
	}

	/** Start a turn. Its result arrives through `events()` and `status()`. */
	async send(session: HarnessSession, input: HarnessInput): Promise<void> {
		const { id } = session;
		const agent = this._agents.get(id);
		if (!agent) throw new Error(`No ACP client for session ${id}`);
		if (this._sessionState.get(id) === "running") throw new Error(`Session ${id} is still working on the previous turn`);

		const turnNumber = (this._turnCounters.get(id) ?? 0) + 1;
		this._turnCounters.set(id, turnNumber);
		this._declined.delete(id);
		this._setState(id, "running");
		const turnId = `turn_${turnNumber}`;
		const turn = Symbol(turnId);
		this._turns.set(id, turn);
		this._emit(id, { type: "turn_started", turnId, turnNumber });
		if (this._turns.get(id) !== turn) return; // cancelled by a listener
		void this._runTurn(id, agent, turn, turnId, turnNumber, input.content);
	}

	async status(session: HarnessSession): Promise<HarnessStatus> {
		const state = this._sessionState.get(session.id);
		if (!state) throw new Error(`Session ${session.id} not found`);
		const approvals = [...(this._agents.get(session.id)?.approvals.values() ?? [])];
		const declined = this._declined.get(session.id);
		return {
			state,
			turnNumber: this._turnCounters.get(session.id) ?? 0,
			turnActive: state === "running",
			...(approvals.length > 0 ? { pendingApprovals: approvals } : {}),
			...(declined ? { declinedPermissions: declined } : {}),
			usage: this._usageStore.get(session.id),
			...this._result(session.id),
		};
	}

	/** Stop the agent. A session that has already finished keeps its state and answer. */
	async cancel(session: HarnessSession): Promise<void> {
		const { id } = session;
		const state = this._sessionState.get(id);
		if (!state && !this._starting.has(id)) throw new Error(`Session ${id} not found`);
		if (state && state !== "completed" && state !== "failed" && state !== "cancelled") {
			this._setState(id, "cancelled");
			session.state = "cancelled";
			this._emit(id, { type: "session_cancelled" });
		}
		this._stop(id);
	}

	async approve(session: HarnessSession, decision: ApprovalDecision): Promise<void> {
		const agent = this._agents.get(session.id);
		if (!agent) return;
		await agent.client.respondPermission(decision.requestId, decision.approved);
		agent.approvals.delete(decision.requestId);
		this._emit(session.id, { type: "permission_resolved", requestId: decision.requestId, approved: decision.approved });
	}

	async dispose(): Promise<void> {
		for (const agent of this._children) agent.abandoned = true;
		const stopped = [...this._children].map((agent) => this._kill(agent));
		this._agents.clear();
		this._turns.clear();
		this._clearLogs();
		this._sessions.clear();
		this._sessionState.clear();
		this._turnCounters.clear();
		this._usageStore.clear();
		this._declined.clear();
		await Promise.all(stopped);
	}

	protected _forget(id: string): void {
		this._stop(id);
		this._sessions.delete(id);
		this._sessionState.delete(id);
		this._turnCounters.delete(id);
		this._usageStore.delete(id);
		this._declined.delete(id);
	}

	private async _connect(
		session: HarnessSession,
		cwd: string,
		env: Record<string, string> | undefined,
		open: (client: AcpClient) => Promise<{ sessionId: string }>,
	): Promise<void> {
		if (!statSync(cwd, { throwIfNoEntry: false })?.isDirectory()) throw new Error(`Workspace directory not found: ${cwd}`);
		const child = spawn(this._config.command, this._config.args, {
			cwd,
			env: { ...process.env, ...env },
			stdio: ["pipe", "pipe", "pipe"],
		});
		const client = new AcpClient({ readStream: child.stdout, writeStream: child.stdin, requestTimeout: 60_000 });
		const agent: Agent = {
			child,
			client,
			stderr: "",
			approvals: new Map(),
			exited: new Promise((done) => {
				child.once("error", (error) => done(`could not run "${this._config.command}": ${error.message}`));
				child.once("exit", (code, signal) => {
					const reason = `${this._config.command} exited with ${signal ? `signal ${signal}` : `code ${code}`}`;
					// Its last output can still be unread; "close" comes after it, unless another process holds the pipe.
					const timer = setTimeout(() => done(reason), 500);
					child.once("close", () => {
						clearTimeout(timer);
						done(reason);
					});
				});
			}),
		};
		child.stderr.on("data", (chunk) => {
			agent.stderr = (agent.stderr + String(chunk)).slice(-2000);
		});
		this._children.add(agent);
		this._starting.set(session.id, agent);
		track(agent);
		void agent.exited.then(() => {
			if (this._agents.get(session.id) === agent) this._agents.delete(session.id);
			void this._kill(agent);
		});

		try {
			await client.initialize();
			session.remoteId = (await open(client)).sessionId;
		} catch (error) {
			const reason = agent.abandoned ? "" : await this._explain(agent, error);
			void this._kill(agent);
			throw new Error(reason || `${this.name} was stopped while the session was starting`);
		} finally {
			if (this._starting.get(session.id) === agent) this._starting.delete(session.id);
		}
		if (agent.abandoned) throw new Error(`${this.name} was stopped while the session was starting`);
		session.processId = child.pid;
		this._agents.set(session.id, agent);
		this._sessions.set(session.id, session);
		this._sessionState.set(session.id, "created");
		this._turnCounters.set(session.id, 0);
		this._usageStore.set(session.id, { inputTokens: 0, outputTokens: 0, requests: 0, durationMs: 0 });
	}

	private async _runTurn(id: string, agent: Agent, turn: symbol, turnId: string, turnNumber: number, prompt: string): Promise<void> {
		const { client } = agent;
		const startedAt = Date.now();
		// The answer is the agent's last message: text before a tool call is commentary.
		let answer = "";
		let lastMessageId: unknown;
		let newMessage = false;

		const onText = (text: string, messageId: unknown) => {
			if (newMessage || (messageId !== undefined && lastMessageId !== undefined && messageId !== lastMessageId)) {
				if (!text.trim()) return;
				answer = "";
			}
			newMessage = false;
			lastMessageId = messageId;
			answer += text;
			this._emit(id, { type: "message", turnId, text, isFinal: false });
		};
		const onToolUse = ({ toolCall }: { toolCall: AcpToolCall }) => {
			newMessage = true;
			this._emit(id, {
				type: "tool_requested",
				turnId,
				toolExecutionId: toolCall.toolCallId,
				toolName: toolCall.name,
				parameters: toolCall.input,
			});
		};
		const onToolResult = ({ toolResult }: { toolResult: AcpToolResult }) => {
			this._emit(id, {
				type: "tool_completed",
				turnId,
				toolExecutionId: toolResult.toolCallId,
				toolName: toolResult.name,
				success: toolResult.success,
				durationMs: 0,
			});
		};
		const onPermission = ({ permission }: { permission: AcpPermissionRequest }) => this._onPermission(id, agent, permission);
		client.on("text", onText);
		client.on("tool_use", onToolUse);
		client.on("tool_result", onToolResult);
		client.on("permission_requested", onPermission);

		let error: string | undefined;
		let cancelled = false;
		let tokens: Partial<HarnessUsage> = {};
		try {
			const result = await client.sendPrompt(prompt);
			cancelled = result.stopReason === "cancelled";
			if (!cancelled && result.stopReason !== "end_turn") error = `The agent stopped early: ${result.stopReason}`;
			tokens = {
				inputTokens: result.usage?.inputTokens ?? 0,
				outputTokens: result.usage?.outputTokens ?? 0,
				...(result.usage?.cachedReadTokens ? { cacheReadTokens: result.usage.cachedReadTokens } : {}),
				...(result.usage?.cachedWriteTokens ? { cacheWriteTokens: result.usage.cachedWriteTokens } : {}),
			};
		} catch (cause) {
			error = await this._explain(agent, cause);
		} finally {
			client.off("text", onText);
			client.off("tool_use", onToolUse);
			client.off("tool_result", onToolResult);
			client.off("permission_requested", onPermission);
			agent.approvals.clear();
		}
		// cancel() or dispose() has already ended the turn, and a new one may be running.
		if (this._turns.get(id) !== turn) return;

		const total = this._usageStore.get(id);
		const usage: HarnessUsage = { inputTokens: 0, outputTokens: 0, ...tokens, requests: 1, durationMs: Date.now() - startedAt };
		this._usageStore.set(id, {
			...usage,
			inputTokens: usage.inputTokens + (total?.inputTokens ?? 0),
			outputTokens: usage.outputTokens + (total?.outputTokens ?? 0),
			requests: turnNumber,
			durationMs: usage.durationMs + (total?.durationMs ?? 0),
		});
		if (answer) this._emit(id, { type: "message", turnId, text: answer, isFinal: true });
		if (this._turns.get(id) !== turn) return; // cancelled by a listener
		this._turns.delete(id);
		this._setState(id, cancelled ? "cancelled" : error ? "failed" : "completed");
		if (cancelled) this._emit(id, { type: "session_cancelled" });
		else if (error) this._emit(id, { type: "turn_failed", turnId, turnNumber, error });
		else this._emit(id, { type: "turn_completed", turnId, turnNumber, durationMs: usage.durationMs, usage });
		if (this._unattended) this._stop(id);
	}

	private _onPermission(id: string, agent: Agent, permission: AcpPermissionRequest): void {
		const approval: ApprovalRequest = {
			id: permission.permissionId,
			type: "custom",
			description: permission.title,
			parameters: permission.input,
		};
		agent.approvals.set(approval.id, approval);
		this._emit(id, { type: "permission_requested", approval });
		if (!this._unattended) return;
		this._declined.set(id, [...(this._declined.get(id) ?? []), permission.title]);
		void this.approve({ id } as HarnessSession, { requestId: approval.id, approved: false }).catch(() => {});
	}

	/** Turn a failed request into something the user can act on. */
	private async _explain(agent: Agent, error: unknown): Promise<string> {
		const code = (error as { code?: unknown } | null)?.code;
		if (code === ACP_AUTH_REQUIRED) {
			return `${this.name} needs you to sign in: ${message(error)}. Sign in with its own CLI, then try again.`;
		}
		// A closed connection usually means that the process died; give its exit a moment to arrive.
		const exit = await Promise.race([
			agent.exited,
			new Promise<undefined>((done) => setTimeout(done, message(error).includes("closed") ? 1000 : 0, undefined)),
		]);
		if (exit === undefined) return message(error);
		const stderr = agent.stderr.trim();
		return stderr ? `${exit}: ${stderr}` : exit;
	}

	private _stop(id: string): void {
		this._turns.delete(id);
		const starting = this._starting.get(id);
		if (starting) {
			starting.abandoned = true;
			void this._kill(starting);
		}
		const agent = this._agents.get(id);
		if (!agent) return;
		this._agents.delete(id);
		void this._kill(agent);
	}

	/** Closing stdin ends an ACP agent; the signals are for one that does not listen. */
	private _kill(agent: Agent): Promise<void> {
		agent.stopped ??= (async () => {
			const { child } = agent;
			// Listed now: once the agent has exited, what it leaves behind can no longer be found.
			if (process.platform !== "win32" && child.pid !== undefined && isRunning(agent)) agent.tree ??= descendants(child.pid);
			await agent.client.cancel().catch(() => {});
			await agent.client.close().catch(() => {});
			child.stdin?.end();
			if (!(await waitUntilGone(agent, 500))) {
				signal(agent, "SIGTERM");
				if (!(await waitUntilGone(agent, 2000))) {
					signal(agent, "SIGKILL");
					await waitUntilGone(agent, 500);
				}
			}
			// A process that detached itself can hold these open, and would keep the host alive.
			child.stdout?.destroy();
			child.stderr?.destroy();
			this._children.delete(agent);
			running.delete(agent);
		})();
		return agent.stopped;
	}

	private _setState(id: string, state: HarnessSessionState): void {
		this._sessionState.set(id, state);
		const session = this._sessions.get(id);
		if (session) {
			session.state = state;
			session.updatedAt = new Date().toISOString();
		}
	}

	private _emit(sessionId: string, event: { type: HarnessEvent["type"]; [key: string]: unknown }): void {
		this.emit("event", { timestamp: new Date().toISOString(), sessionId, ...event });
	}
}
