/**
 * OpenCode harness adapter using @opencode/sdk.
 *
 * Implements HarnessDriver using the official OpenCode SDK
 * for native session management via HTTP client.
 *
 * @see https://github.com/anomalyco/opencode
 */

import { HarnessAdapterBase, PermissionDesk } from "@omp-provider-capabilities/harness";
import type {
  HarnessDriver,
  HarnessCapabilities,
  HarnessSession,
  HarnessTaskRequest,
  HarnessInput,
  HarnessEvent,
  HarnessStatus,
  HarnessUsage,
  HarnessSessionState,
  HarnessPermissionOptions,
  ApprovalDecision,
  ApprovalRequest,
  SessionCreatedEvent,
  TurnStartedEvent,
  MessageEvent,
  ToolRequestedEvent,
  ToolCompletedEvent,
  TurnCompletedEvent,
  TurnFailedEvent,
  SessionCancelledEvent,
} from "@omp-provider-capabilities/harness";

// ============================================================================
// OpenCode Harness Adapter
// ============================================================================

interface ModelRef {
  providerID: string;
  id: string;
}

/** Split `provider/model`. The model's own id can contain slashes too. */
function parseModel(model: string): ModelRef {
  const slash = model.indexOf("/");
  if (slash < 1 || slash === model.length - 1) {
    throw new Error(`OpenCode needs the model as provider/model, for example anthropic/claude-sonnet-5-6; got "${model}"`);
  }
  return { providerID: model.slice(0, slash), id: model.slice(slash + 1) };
}

type OpenCodeClient = Awaited<ReturnType<(typeof import("@opencode/sdk"))["OpenCode"]["create"]>>;
type PermissionAsked = Awaited<ReturnType<OpenCodeClient["permission"]["list"]>>[number];

/** Show an OpenCode permission request the way `ApprovalRequest` does. */
function describe(permission: PermissionAsked): ApprovalRequest {
  const { action, resources } = permission;
  const what = resources.join(", ");
  const base = { id: permission.id, name: action, parameters: { action, resources, ...permission.metadata } };
  switch (action) {
    case "shell":
      return { ...base, type: "command_execution", description: what || action };
    case "edit":
      return { ...base, type: "file_write", description: `Write ${what}` };
    case "webfetch":
    case "websearch":
      return { ...base, type: "network_access", description: `${action}: ${what}` };
    default:
      return { ...base, type: "tool_execution", description: what ? `${action}: ${what}` : action };
  }
}

/** What one OpenCode session has used so far. */
interface UsageTotal {
  cost: number;
  tokens: { input: number; output: number; reasoning: number; cache: { read: number; write: number } };
}

export interface OpenCodeOptions extends HarnessPermissionOptions {
  /** How long to wait for shell commands in the background once the agent has nothing else to do. Defaults to 10 minutes. */
  shellWaitMs?: number;
}

/**
 * Wait until the agent and its work in the background are done: sub-agents, and
 * commands that OpenCode moves there when they take long. The agent goes idle
 * meanwhile, and is woken with their results. A server that it started never
 * ends, so only shell commands have a time limit.
 */
async function finished(client: OpenCodeClient, sessionID: string, shellWaitMs: number, signal: AbortSignal): Promise<void> {
  await client.sessions.wait({ sessionID });
  let idleSince = Date.now();
  // Shortly after such work ends, nothing is running until the agent is woken.
  for (let quiet = 0; quiet < 6 && !signal.aborted; quiet++) {
    const active = Object.keys(await client.sessions.active());
    // Experimental in OpenCode: without it, only sub-agents are waited for.
    const jobs = await (async () => client.experimental.job.list({ sessionID, descendants: true, status: "running" }))().catch(() => []);
    await Promise.all(active.map((id) => client.sessions.wait({ sessionID: id })));
    const others = active.length > 0 || jobs.some(({ kind }) => kind !== "shell");
    if (others) idleSince = Date.now();
    if (others || (jobs.length > 0 && Date.now() - idleSince < shellWaitMs)) quiet = -1;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

export class OpenCodeAdapter extends HarnessAdapterBase implements HarnessDriver {
  readonly id = "opencode";
  readonly name = "OpenCode";

  private _sessions = new Map<string, HarnessSession>();
  private _abortControllers = new Map<string, AbortController>();
  private _turnCounters = new Map<string, number>();
  private _usageStore = new Map<string, HarnessUsage>();
  private _sessionState = new Map<string, HarnessSessionState>();
  private _startTime = new Map<string, number>();
  private _opencodeSessionIds = new Map<string, string>();
  private _permissions: PermissionDesk;
  /** The step that each waiting request belongs to. */
  private _steps = new Map<string, string>();
  private _declinedSteps = new Set<string>();
  /** Requests declined along with another one of their step. */
  private _declinedAlong = new Set<string>();
  /** Somebody answers with `approve()`, so a refusal is theirs. */
  private _attended: boolean;

  private _shellWaitMs: number;

  constructor(options: OpenCodeOptions = {}) {
    super();
    this._shellWaitMs = options.shellWaitMs ?? 10 * 60_000;
    this._attended = (options.permissions ?? "ask") === "ask";
    this._permissions = new PermissionDesk(options.permissions ?? "ask", (event) => this.emit("event", event));
  }

  capabilities(): HarnessCapabilities {
    return {
      persistentSessions: false,
      liveSteering: false,
      structuredEvents: true,
      cancellation: true,
      resumption: false,
      permissionHandling: true,
      usageReporting: true,
      modelSelection: true,
      workspaceIsolation: false,
      concurrentSessions: true,
      structuredOutput: false,
      protocol: "sdk",
    };
  }

  async start(request: HarnessTaskRequest): Promise<HarnessSession> {
    const now = new Date().toISOString();
    const sessionId = `opencode_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const abortController = new AbortController();

    const session: HarnessSession = {
      id: sessionId,
      harnessId: this.id,
      state: "created",
      createdAt: now,
      updatedAt: now,
      workspacePath: request.workspacePath,
      gitRevision: request.gitRevision,
      ompTaskId: request.ompTaskId,
    };

    const model = request.model ? parseModel(request.model) : undefined;

    this._sessions.set(sessionId, session);
    this._abortControllers.set(sessionId, abortController);
    this._turnCounters.set(sessionId, 0);
    this._usageStore.set(sessionId, { inputTokens: 0, outputTokens: 0, requests: 0, durationMs: 0 });
    this._sessionState.set(sessionId, "created");
    this._startTime.set(sessionId, Date.now());

    const createdEvent: SessionCreatedEvent = {
      type: "session_created",
      timestamp: now,
      sessionId,
      session,
    };
    this.emit("event", createdEvent);

    // Start the agent run in the background
    this._runAgent(session, request, model, abortController).catch((err) => {
      this._handleError(session, err.message || "Agent run failed");
    });

    return session;
  }

  async resume(session: HarnessSession): Promise<HarnessSession> {
    // Only sessions of this adapter: they live in memory and end with it.
    const existing = this._sessions.get(session.id);
    if (existing) {
      return existing;
    }
    throw new Error(`Session ${session.id} not found`);
  }

  async send(_session: HarnessSession, _input: HarnessInput): Promise<void> {
    // The SDK manages conversation internally via session.prompt().
  }

  async status(session: HarnessSession): Promise<HarnessStatus> {
    const state = this._sessionState.get(session.id);
    if (!state) throw new Error(`Session ${session.id} not found`);
    const usage = this._usageStore.get(session.id);

    return {
      state,
      turnNumber: this._turnCounters.get(session.id) || 0,
      turnActive: state === "running",
      usage,
      ...this._permissions.status(session.id),
      ...this._result(session.id),
    };
  }

  /** Stop a session. One that has already finished keeps its state and answer. */
  async cancel(session: HarnessSession): Promise<void> {
    const state = this._sessionState.get(session.id);
    if (!state) throw new Error(`Session ${session.id} not found`);
    if (state === "completed" || state === "failed" || state === "cancelled") return;

    const abortController = this._abortControllers.get(session.id);
    if (abortController) {
      abortController.abort();
      this._abortControllers.delete(session.id);
    }

    const now = new Date().toISOString();
    this._sessionState.set(session.id, "cancelled");
    for (const target of [session, this._sessions.get(session.id)]) {
      if (!target) continue;
      target.state = "cancelled";
      target.updatedAt = now;
    }

    const cancelledEvent: SessionCancelledEvent = {
      type: "session_cancelled",
      timestamp: now,
      sessionId: session.id,
    };
    this.emit("event", cancelledEvent);
  }

  /** Answer a request in `status().pendingApprovals`. */
  async approve(session: HarnessSession, decision: ApprovalDecision): Promise<void> {
    // A program can decline everything that was pending, one by one.
    if (!decision.approved && this._declinedAlong.has(decision.requestId)) return;
    const step = this._steps.get(decision.requestId);
    this._permissions.answer(session.id, decision);
    // OpenCode declines the other requests of the same step along with this one.
    if (decision.approved || !step) return;
    this._declinedSteps.add(step);
    this._permissions.withdraw(session.id, (id) => {
      const along = this._steps.get(id) === step;
      if (along) this._declinedAlong.add(id);
      return along;
    }, false);
  }

  /** Update the counts of a run from the totals of its sessions: the agent's and its sub-agents'. */
  private _countUsage(sessionId: string, totals: Map<string, UsageTotal>, requests: number): void {
    const sum = (count: (total: UsageTotal) => number) => [...totals.values()].reduce((all, total) => all + count(total), 0);
    this._usageStore.set(sessionId, {
      inputTokens: sum(({ tokens }) => tokens.input),
      outputTokens: sum(({ tokens }) => tokens.output + tokens.reasoning),
      cacheReadTokens: sum(({ tokens }) => tokens.cache.read),
      cacheWriteTokens: sum(({ tokens }) => tokens.cache.write),
      costUsd: sum(({ cost }) => cost),
      requests,
      durationMs: Date.now() - (this._startTime.get(sessionId) ?? Date.now()),
    });
  }

  /**
   * Answer what the agent asks, for as long as the turn lasts. Each run has its
   * own host, so sub-agents' requests arrive here too, and so does what every
   * session of the run uses. Resolves once it is
   * listening; `fail` ends a turn that would otherwise wait for good.
   */
  private async _answerRequests(
    client: OpenCodeClient,
    session: HarnessSession,
    signal: AbortSignal,
    fail: (error: Error) => void,
  ): Promise<void> {
    const events = client.events
      .subscribe({ types: ["permission.asked", "permission.replied", "form.created", "session.step.ended", "session.step.failed", "session.usage.updated"], signal })
      [Symbol.asyncIterator]();
    // The first event says that the stream is open: nothing asked from now on is missed.
    if ((await events.next()).done && !signal.aborted) throw new Error("OpenCode closed its event stream");

    const permission = async (asked: PermissionAsked) => {
      const step = `${session.id}:${asked.sessionID}:${asked.source?.messageID ?? asked.id}`;
      this._steps.set(asked.id, step);
      // Another request of this step was declined just before this one arrived.
      const cannotApprove = this._declinedSteps.has(step);
      if (cannotApprove) this._declinedAlong.add(asked.id);
      const { approved, reason } = await this._permissions.request(session.id, describe(asked), { cannotApprove, signal });
      this._steps.delete(asked.id);
      if (signal.aborted) return;
      const request = { sessionID: asked.sessionID, requestID: asked.id };
      // Without a message OpenCode ends the turn; with one, the agent goes on without the permission.
      const refusal = reason?.trim() || (this._attended ? "The user declined this." : "Nobody is available to approve this. Go on without it.");
      await client.permission
        .reply({ ...request, ...(approved ? { decision: "once" } : { decision: "reject", message: refusal }) })
        .catch(async (error) => {
          // Declining one request also settles the others of the same step.
          const waiting = await client.permission.list({ sessionID: asked.sessionID });
          if (waiting.some(({ id }) => id === asked.id)) throw error;
        });
    };

    const totals = new Map<string, UsageTotal>();
    let requests = 0;
    void (async () => {
      for (let next = await events.next(); !next.done; next = await events.next()) {
        const event = next.value;
        let answer: Promise<void> | undefined;
        if (event.type === "permission.asked") {
          answer = permission(event.data);
        } else if (event.type === "permission.replied") {
          const { requestID, reply } = event.data;
          this._permissions.withdraw(session.id, (id) => id === requestID, reply !== "reject");
        } else if (event.type === "form.created") {
          // A question to the user. There is no way to pass it on, so the agent has to do without.
          const { id: formID, sessionID } = event.data.form;
          // A form of an MCP server belongs to no session: OpenCode finds it by its directory.
          const headers = event.location && { "x-opencode-directory": encodeURIComponent(event.location.directory) };
          answer = client.sessions.form.cancel({ sessionID, formID, message: "Nobody is available to answer." }, { headers });
        } else if (event.type === "session.usage.updated") {
          totals.set(event.data.sessionID, event.data);
          this._countUsage(session.id, totals, requests);
        } else if (event.type === "session.step.ended" || event.type === "session.step.failed") {
          this._countUsage(session.id, totals, ++requests);
        }
        answer?.catch((error) => {
          if (!signal.aborted) fail(new Error(`OpenCode did not take the answer to a request: ${error instanceof Error ? error.message : error}`));
        });
      }
      if (!signal.aborted) fail(new Error("OpenCode closed its event stream"));
    })().catch((error) => {
      if (!signal.aborted) fail(error instanceof Error ? error : new Error(String(error)));
    });
  }

  private async _runAgent(
    session: HarnessSession,
    request: HarnessTaskRequest,
    model: ModelRef | undefined,
    abortController: AbortController,
  ): Promise<void> {
    if (abortController.signal.aborted) return;

    const now = new Date().toISOString();
    this._sessionState.set(session.id, "running");
    session.state = "running";
    session.updatedAt = now;

    /** Ends the turn when a request of the agent cannot be answered. */
    const stuck = new AbortController();
    /** Aborted when the turn is over, so that nothing waits for an answer any more. */
    const ended = new AbortController();
    const turnId = `turn_${Date.now()}`;

    try {
      const sdk = await import("@opencode/sdk").catch(() => null);
      if (!sdk?.OpenCode?.create) {
        throw new Error("@opencode/sdk not installed. Run: npm install @opencode/sdk");
      }
      if (abortController.signal.aborted) return;

      this._turnCounters.set(session.id, (this._turnCounters.get(session.id) || 0) + 1);
      const turnEvent: TurnStartedEvent = {
        type: "turn_started",
        timestamp: now,
        sessionId: session.id,
        turnId,
        turnNumber: this._turnCounters.get(session.id) || 1,
      };
      this.emit("event", turnEvent);

      // Official embedded host: OpenCode.create → sessions.create / prompt / wait
      const client = await sdk.OpenCode.create();

      try {
        if (abortController.signal.aborted) return;
        const ocSession = await client.sessions.create({
          ...(request.workspacePath
            ? { location: { directory: request.workspacePath } }
            : {}),
          ...(model ? { model } : {}),
        });

        this._opencodeSessionIds.set(session.id, ocSession.id);

        if (abortController.signal.aborted) return;
        const stop = AbortSignal.any([abortController.signal, stuck.signal]);
        stop.addEventListener("abort", () => {
          void client.sessions.interrupt({ sessionID: ocSession.id }).catch(() => {});
        }, { once: true });
        const stopped = new Promise<never>((_, reject) => {
          stop.addEventListener("abort", () => reject(stop.reason), { once: true });
        });
        stopped.catch(() => {});

        await this._answerRequests(client, session, AbortSignal.any([stop, ended.signal]), (error) => stuck.abort(error));
        if (abortController.signal.aborted) return;

        await client.sessions.prompt({
          sessionID: ocSession.id,
          text: request.task,
        });

        if (abortController.signal.aborted) {
          // The first interrupt can have come before the turn had started.
          await client.sessions.interrupt({ sessionID: ocSession.id });
          return;
        }

        await Promise.race([finished(client, ocSession.id, this._shellWaitMs, AbortSignal.any([stop, ended.signal])), stopped]);
        ended.abort();

        if (abortController.signal.aborted) return;

        const messages = await client.sessions.context({ sessionID: ocSession.id });
        if (abortController.signal.aborted) return;
        const replies = messages.filter((message) => message.type === "assistant");
        const last = replies.at(-1);
        const finalText = (last?.content ?? [])
          .flatMap((part) => (part.type === "text" ? [part.text] : []))
          .join("");

        if (finalText) {
          this.emit("event", {
            type: "message",
            timestamp: new Date().toISOString(),
            sessionId: session.id,
            turnId,
            text: finalText,
            isFinal: true,
          } as MessageEvent);
        }

        if (abortController.signal.aborted) return;

        if (last?.error) throw new Error(last.error.message);
        if (last?.finish === "length" || last?.finish === "content-filter" || last?.finish === "error") {
          throw new Error(`OpenCode stopped early: ${last.finish}`);
        }
        if (!last) {
          const hint = request.model ? `. Check that OpenCode knows the model ${request.model}` : "";
          throw new Error(`OpenCode ended the turn without an answer${hint}`);
        }

        const usage: HarnessUsage = {
          ...(this._usageStore.get(session.id) ?? { inputTokens: 0, outputTokens: 0, requests: 0 }),
          durationMs: Date.now() - (this._startTime.get(session.id) || Date.now()),
        };
        this._usageStore.set(session.id, usage);

        const completedAt = new Date().toISOString();
        this._sessionState.set(session.id, "completed");
        session.state = "completed";
        session.updatedAt = completedAt;

        const turnDone: TurnCompletedEvent = {
          type: "turn_completed",
          timestamp: completedAt,
          sessionId: session.id,
          turnId,
          turnNumber: this._turnCounters.get(session.id) || 1,
          durationMs: usage.durationMs,
          usage,
        };
        this.emit("event", turnDone);
      } finally {
        ended.abort();
        try {
          await client.close();
        } catch {
          /* ignore */
        }
      }
    } catch (error) {
      if (error instanceof Error && (error.name === "AbortError" || abortController.signal.aborted)) {
        return;
      }
      this._handleError(session, error instanceof Error ? error.message : String(error));
    }
  }

  private _handleError(session: HarnessSession, errorMessage: string): void {
    const now = new Date().toISOString();
    this._sessionState.set(session.id, "failed");
    session.state = "failed";
    session.updatedAt = now;

    const failedEvent: TurnFailedEvent = {
      type: "turn_failed",
      timestamp: now,
      sessionId: session.id,
      turnId: `error_${Date.now()}`,
      turnNumber: this._turnCounters.get(session.id) || 1,
      error: errorMessage,
    };
    this.emit("event", failedEvent);
  }

  protected _forget(sessionId: string): void {
    this._sessions.delete(sessionId);
    this._abortControllers.delete(sessionId);
    this._turnCounters.delete(sessionId);
    this._usageStore.delete(sessionId);
    this._sessionState.delete(sessionId);
    this._startTime.delete(sessionId);
    this._opencodeSessionIds.delete(sessionId);
    this._permissions.forget(sessionId);
  }

  async dispose(): Promise<void> {
    for (const [, session] of this._sessions) {
      if (session.state === "running") {
        this.cancel(session).catch(() => {});
      }
    }
    this._clearLogs();
    this._sessions.clear();
    this._abortControllers.clear();
    this._turnCounters.clear();
    this._usageStore.clear();
    this._sessionState.clear();
    this._startTime.clear();
    this._opencodeSessionIds.clear();
    this._permissions.clear();
    this._steps.clear();
    this._declinedSteps.clear();
    this._declinedAlong.clear();
  }
}

export function createOpenCodeAdapter(options?: OpenCodeOptions): OpenCodeAdapter {
  return new OpenCodeAdapter(options);
}
