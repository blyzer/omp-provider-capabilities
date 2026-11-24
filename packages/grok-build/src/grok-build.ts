/**
 * Grok Build harness adapter using the shared ACP client.
 *
 * Implements HarnessDriver by spawning `grok agent stdio` and connecting
 * the ACP protocol client for session management, streaming, and cancellation.
 *
 * @see https://github.com/xai-org/grok-build
 */

import { spawn, ChildProcess } from "node:child_process";
import { EventEmitter } from "node:events";
import { AcpClient, AcpSessionState } from "@omp-provider-capabilities/harness";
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
  ApprovalDecision,
  SessionCreatedEvent,
  TurnStartedEvent,
  MessageEvent,
  ToolRequestedEvent,
  ToolCompletedEvent,
  PermissionRequestedEvent,
  PermissionResolvedEvent,
  TurnCompletedEvent,
  TurnFailedEvent,
  SessionCancelledEvent,
} from "@omp-provider-capabilities/harness";

// ============================================================================
// Grok Build ACP Adapter
// ============================================================================

export class GrokBuildAdapter extends EventEmitter implements HarnessDriver {
  readonly id = "grok-build";
  readonly name = "Grok Build";

  private _sessions = new Map<string, HarnessSession>();
  private _acpClients = new Map<string, AcpClient>();
  private _processes = new Map<string, ChildProcess>();
  private _turnCounters = new Map<string, number>();
  private _usageStore = new Map<string, HarnessUsage>();
  private _sessionState = new Map<string, HarnessSessionState>();
  private _startTime = new Map<string, number>();
  private _grokSessionIds = new Map<string, string>();
  private _eventQueues = new Map<string, HarnessEvent[]>();
  private _resolvers = new Map<string, (value: void) => void>();

  /** Path to the Grok Build executable */
  private _binaryPath = process.env.GROK_BUILD_PATH || "grok";

  capabilities(): HarnessCapabilities {
    return {
      persistentSessions: true,
      liveSteering: true,
      structuredEvents: true,
      cancellation: true,
      resumption: true,
      permissionHandling: true,
      usageReporting: true,
      modelSelection: true,
      workspaceIsolation: true,
      concurrentSessions: true,
      structuredOutput: false,
      protocol: "acp",
    };
  }

  async start(request: HarnessTaskRequest): Promise<HarnessSession> {
    const now = new Date().toISOString();
    const sessionId = `grok_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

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

    this._sessions.set(sessionId, session);
    this._turnCounters.set(sessionId, 0);
    this._usageStore.set(sessionId, { inputTokens: 0, outputTokens: 0, requests: 0, durationMs: 0 });
    this._sessionState.set(sessionId, "created");
    this._startTime.set(sessionId, Date.now());
    this._eventQueues.set(sessionId, []);

    // Spawn the Grok Build ACP process
    const env = { ...process.env, ...(request.env || {}) };
    if (request.workspacePath) {
      env.CWD = request.workspacePath;
    }

    const child = spawn(
      this._binaryPath,
      ["agent", "stdio"],
      {
        cwd: request.workspacePath || process.cwd(),
        env,
        stdio: ["pipe", "pipe", "pipe"],
      }
    );

    this._processes.set(sessionId, child);
    session.processId = child.pid;

    // Set up ACP client
    const acpClient = new AcpClient({
      readStream: child.stdout!,
      writeStream: child.stdin!,
      requestTimeout: 30000,
    });

    this._acpClients.set(sessionId, acpClient);

    // Initialize ACP connection
    const capabilities = await acpClient.initialize();

    // Create ACP session
    const acpSession = await acpClient.createSession({
      model: request.model,
      system: request.thinkingLevel ? `Thinking level: ${request.thinkingLevel}` : undefined,
    });

    this._grokSessionIds.set(sessionId, acpSession.sessionId);
    session.remoteId = acpSession.sessionId;

    // Wire up ACP events to HarnessEvent normalization
    this._wireAcpEvents(sessionId, acpClient);

    // Handle process exit
    child.on("exit", (code) => this._handleProcessExit(sessionId, code));
    child.stderr!.on("data", (chunk) => {
      const stderr = chunk.toString().trim();
      if (stderr) {
        this.emit("event", {
          type: "message",
          timestamp: new Date().toISOString(),
          sessionId,
          turnId: `stderr_${Date.now()}`,
          text: `[stderr] ${stderr}`,
          isFinal: true,
        } as MessageEvent);
      }
    });

    const createdEvent: SessionCreatedEvent = {
      type: "session_created",
      timestamp: now,
      sessionId,
      session,
    };
    this.emit("event", createdEvent);

    // Send the initial prompt
    if (request.task) {
      await this.send(session, { content: request.task });
    }

    return session;
  }

  async resume(session: HarnessSession): Promise<HarnessSession> {
    const existing = this._sessions.get(session.id);
    if (existing) {
      return existing;
    }

    // Resume via ACP session ID
    if (!session.remoteId) {
      throw new Error(`Session ${session.id} has no remote ID for resumption`);
    }

    const now = new Date().toISOString();
    const resumedSession: HarnessSession = {
      ...session,
      state: "resuming",
      updatedAt: now,
    };

    this._sessions.set(session.id, resumedSession);
    this._turnCounters.set(session.id, 0);
    this._usageStore.set(session.id, { inputTokens: 0, outputTokens: 0, requests: 0, durationMs: 0 });
    this._sessionState.set(session.id, "resuming");
    this._startTime.set(session.id, Date.now());
    this._eventQueues.set(session.id, []);

    // Spawn and resume
    const child = spawn(
      this._binaryPath,
      ["agent", "stdio"],
      {
        cwd: session.workspacePath || process.cwd(),
        env: { ...process.env },
        stdio: ["pipe", "pipe", "pipe"],
      }
    );

    this._processes.set(session.id, child);
    resumedSession.processId = child.pid;

    const acpClient = new AcpClient({
      readStream: child.stdout!,
      writeStream: child.stdin!,
      requestTimeout: 30000,
    });

    this._acpClients.set(session.id, acpClient);

    await acpClient.initialize();
    const acpSession = await acpClient.resumeSession(session.remoteId);

    this._grokSessionIds.set(session.id, acpSession.sessionId);
    resumedSession.remoteId = acpSession.sessionId;

    this._wireAcpEvents(session.id, acpClient);
    child.on("exit", (code) => this._handleProcessExit(session.id, code));

    this._sessionState.set(session.id, "running");
    resumedSession.state = "running";
    resumedSession.updatedAt = new Date().toISOString();

    this.emit("event", {
      type: "session_resumed",
      timestamp: new Date().toISOString(),
      sessionId: session.id,
      session: resumedSession,
    });

    return resumedSession;
  }

  async send(session: HarnessSession, input: HarnessInput): Promise<void> {
    const acpClient = this._acpClients.get(session.id);
    if (!acpClient) {
      throw new Error(`No ACP client for session ${session.id}`);
    }

    this._turnCounters.set(session.id, (this._turnCounters.get(session.id) || 0) + 1);
    const turnId = `turn_${Date.now()}`;
    const turnNumber = this._turnCounters.get(session.id) || 1;

    const turnEvent: TurnStartedEvent = {
      type: "turn_started",
      timestamp: new Date().toISOString(),
      sessionId: session.id,
      turnId,
      turnNumber,
    };
    this.emit("event", turnEvent);

    await acpClient.sendPrompt(input.content);
  }

  async *events(session: HarnessSession): AsyncIterable<HarnessEvent> {
    const ended = new Promise<void>((resolve) => {
      const check = (e: HarnessEvent) => {
        if (e.sessionId === session.id) {
          if (["turn_completed", "turn_failed", "session_cancelled", "session_terminated"].includes(e.type)) {
            this.off("event", check);
            resolve();
          }
        }
      };
      this.on("event", check);
    });

    const queue = this._eventQueues.get(session.id) || [];
    const drain = (e: HarnessEvent) => {
      if (e.sessionId === session.id) queue.push(e);
    };
    this.on("event", drain);

    try {
      while (true) {
        if (queue.length > 0) {
          yield queue.shift()!;
          continue;
        }
        await Promise.race([
          ended,
          new Promise((resolve) => setTimeout(resolve, 100)),
        ]);
      }
    } finally {
      this.off("event", drain);
    }
  }

  async status(session: HarnessSession): Promise<HarnessStatus> {
    const state = this._sessionState.get(session.id) || "created";
    const usage = this._usageStore.get(session.id);

    return {
      state,
      turnNumber: this._turnCounters.get(session.id) || 0,
      turnActive: state === "running",
      usage,
    };
  }

  async cancel(session: HarnessSession): Promise<void> {
    const acpClient = this._acpClients.get(session.id);
    if (acpClient) {
      try {
        await acpClient.cancel();
      } catch {
        // Ignore cancellation errors
      }
    }

    const child = this._processes.get(session.id);
    if (child && !child.killed) {
      child.kill("SIGINT");
    }

    const now = new Date().toISOString();
    this._sessionState.set(session.id, "cancelled");
    session.state = "cancelled";
    session.updatedAt = now;

    const cancelledEvent: SessionCancelledEvent = {
      type: "session_cancelled",
      timestamp: now,
      sessionId: session.id,
    };
    this.emit("event", cancelledEvent);
  }

  async approve(session: HarnessSession, decision: ApprovalDecision): Promise<void> {
    const acpClient = this._acpClients.get(session.id);
    if (!acpClient) return;

    try {
      await acpClient.respondPermission(decision.requestId, decision.approved);
    } catch {
      // Ignore approval errors
    }

    this.emit("event", {
      type: "permission_resolved",
      timestamp: new Date().toISOString(),
      sessionId: session.id,
      requestId: decision.requestId,
      approved: decision.approved,
    } as PermissionResolvedEvent);
  }

  async dispose(): Promise<void> {
    for (const [sessionId] of this._sessions) {
      const session = this._sessions.get(sessionId);
      if (session && session.state === "running") {
        this.cancel(session).catch(() => {});
      }
    }

    for (const [, child] of this._processes) {
      if (!child.killed) {
        child.kill("SIGTERM");
      }
    }

    this._sessions.clear();
    this._acpClients.clear();
    this._processes.clear();
    this._turnCounters.clear();
    this._usageStore.clear();
    this._sessionState.clear();
    this._startTime.clear();
    this._grokSessionIds.clear();
    this._eventQueues.clear();
    this._resolvers.clear();
  }

  // ============================================================================
  // Internal Methods
  // ============================================================================

  private _wireAcpEvents(sessionId: string, acpClient: AcpClient): void {
    let toolCallCount = 0;
    let currentTurnId = `turn_${Date.now()}`;

    acpClient.on("text", (text: string) => {
      this.emit("event", {
        type: "message",
        timestamp: new Date().toISOString(),
        sessionId,
        turnId: currentTurnId,
        text,
        isFinal: false,
      } as MessageEvent);
    });

    acpClient.on("tool_use", ({ toolCall }: { toolCall: { toolCallId: string; name: string; input: Record<string, unknown> } }) => {
      toolCallCount++;
      const execId = `exec_${toolCallCount}`;
      this.emit("event", {
        type: "tool_requested",
        timestamp: new Date().toISOString(),
        sessionId,
        turnId: currentTurnId,
        toolExecutionId: execId,
        toolName: toolCall.name,
        parameters: toolCall.input || {},
      } as ToolRequestedEvent);
    });

    acpClient.on("tool_result", ({ toolResult }: { toolResult: { toolCallId: string; output: string; success: boolean } }) => {
      this.emit("event", {
        type: "tool_completed",
        timestamp: new Date().toISOString(),
        sessionId,
        turnId: currentTurnId,
        toolExecutionId: toolResult.toolCallId,
        toolName: "unknown",
        success: toolResult.success,
        durationMs: 0,
      } as ToolCompletedEvent);
    });

    acpClient.on("permission_requested", ({ permission }: { permission: { permissionId: string; type: string; description: string } }) => {
      this.emit("event", {
        type: "permission_requested",
        timestamp: new Date().toISOString(),
        sessionId,
        approval: {
          id: permission.permissionId,
          type: "custom",
          description: permission.description,
          name: permission.type,
        },
      } as PermissionRequestedEvent);
    });

    acpClient.on("session_completed", () => {
      this._sessionState.set(sessionId, "completed");
      const session = this._sessions.get(sessionId);
      if (session) {
        session.state = "completed";
        session.updatedAt = new Date().toISOString();
      }

      const durationMs = Date.now() - (this._startTime.get(sessionId) || Date.now());
      const usage: HarnessUsage = {
        inputTokens: 0,
        outputTokens: 0,
        requests: this._turnCounters.get(sessionId) || 1,
        durationMs,
      };
      this._usageStore.set(sessionId, usage);

      this.emit("event", {
        type: "turn_completed",
        timestamp: new Date().toISOString(),
        sessionId,
        turnId: currentTurnId,
        turnNumber: this._turnCounters.get(sessionId) || 1,
        durationMs,
        usage,
      } as TurnCompletedEvent);
    });

    acpClient.on("session_failed", (error: string) => {
      this._handleError(sessionId, currentTurnId, error);
    });

    acpClient.on("error", (err: Error) => {
      this._handleError(sessionId, currentTurnId, err.message);
    });

    acpClient.on("close", () => {
      this._handleProcessExit(sessionId, null);
    });
  }

  private _handleError(sessionId: string, turnId: string, errorMessage: string): void {
    this._sessionState.set(sessionId, "failed");
    const session = this._sessions.get(sessionId);
    if (session) {
      session.state = "failed";
      session.updatedAt = new Date().toISOString();
    }

    this.emit("event", {
      type: "turn_failed",
      timestamp: new Date().toISOString(),
      sessionId,
      turnId,
      turnNumber: this._turnCounters.get(sessionId) || 1,
      error: errorMessage,
    } as TurnFailedEvent);
  }

  private _handleProcessExit(sessionId: string, code: number | null): void {
    const state = this._sessionState.get(sessionId);
    if (state === "cancelled" || state === "completed") return;

    this._sessionState.set(sessionId, "terminated");
    const session = this._sessions.get(sessionId);
    if (session) {
      session.state = "terminated";
      session.updatedAt = new Date().toISOString();
    }

    this.emit("event", {
      type: "session_terminated",
      timestamp: new Date().toISOString(),
      sessionId,
      exitCode: code ?? undefined,
      error: code === null ? "Process exited unexpectedly" : undefined,
    });
  }
}

export function createGrokBuildAdapter(): GrokBuildAdapter {
  return new GrokBuildAdapter();
}
