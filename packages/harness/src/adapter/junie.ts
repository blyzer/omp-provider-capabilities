/**
 * JetBrains Junie CLI harness adapter.
 *
 * Controls Junie via ACP (Agent Client Protocol) over stdio, with headless
 * mode as a fallback for CI/CD scenarios. Junie is JetBrains' LLM-agnostic
 * terminal coding agent, co-lead maintainer of the ACP specification.
 *
 * **Primary mode — ACP over stdio:**
 * Junie CLI supports `junie --acp true` which runs as an ACP server over
 * JSON-RPC 2.0 stdio. This is the same protocol used by Zed, JetBrains IDEs,
 * and other ACP-compatible editors. Requires Junie CLI installed and
 * authenticated.
 *
 * **Fallback mode — Headless CLI:**
 * When ACP is not needed, Junie supports headless execution for CI/CD:
 * `junie --auth="$JUNIE_API_KEY" --output-format json-stream "prompt"`
 * This mode provides JSONL event streaming, session resumption via
 * `--session-id`, model selection via `--model`, and step limits via
 * `--max-steps`.
 *
 * ACP mode provides:
 * - Real-time bidirectional communication via stdio JSON-RPC
 * - Session lifecycle: initialize, new_session, send_prompt, etc.
 * - Structured events with tool calls and results
 * - Live steering and mid-turn interaction
 * - IDE integration features via `/ide` command
 *
 * Headless mode provides:
 * - JSONL event streaming via `--output-format json-stream`
 * - Session resumption via `--session-id`
 * - Model selection via `--model`
 * - Step limits via `--max-steps`
 * - Project trust via `--trust-project`
 * - Session forking via `--fork-session`
 *
 * Authentication:
 * - ACP mode: requires Junie CLI installed and authenticated locally
 * - Headless mode: requires `--auth` token from junie.jetbrains.com/cli
 *   or `JUNIE_API_KEY` environment variable
 *
 * References:
 * - https://junie.jetbrains.com/docs/junie-cli-acp.html
 * - https://junie.jetbrains.com/docs/junie-headless.html
 * - https://junie.jetbrains.com/docs/parameters.html
 */

import { spawn, type ChildProcess } from "node:child_process";
import { createInterface, type Interface as ReadLineInterface } from "node:readline";
import type { HarnessDriver } from "../driver";
import type {
	HarnessCapabilities,
	HarnessSession,
	HarnessTaskRequest,
	HarnessInput,
	HarnessEvent,
	HarnessStatus,
	ApprovalDecision,
} from "../types";

// ============================================================================
// Junie ACP JSON-RPC Types
// ============================================================================

/** JSON-RPC 2.0 request from/to Junie ACP server. */
interface JsonRpcRequest {
	jsonrpc: "2.0";
	id: number | string;
	method: string;
	params?: Record<string, unknown>;
}

/** JSON-RPC 2.0 response from Junie ACP server. */
interface JsonRpcResponse {
	jsonrpc: "2.0";
	id: number | string;
	result?: Record<string, unknown>;
	error?: { code: number; message: string };
}

/** JSON-RPC 2.0 notification from Junie ACP server. */
interface JsonRpcNotification {
	jsonrpc: "2.0";
	method: string;
	params?: Record<string, unknown>;
}

/** Any JSON-RPC message. */
type JsonRpcMessage =
	| JsonRpcRequest
	| JsonRpcResponse
	| JsonRpcNotification;

// ============================================================================
// Junie Headless JSON-Stream Event Types
// ============================================================================

/** JSONL event frame from Junie headless mode. */
interface JunieJsonFrame {
	type: string;
	[key: string]: unknown;
}

// ============================================================================
// Junie Adapter
// ============================================================================

/** Configuration for the Junie adapter. */
export interface JunieAdapterConfig {
	/** Mode: "acp" (primary, stdio JSON-RPC) or "headless" (fallback, CLI). */
	mode?: "acp" | "headless";
	/** Path to the executable. Defaults to "junie". */
	executable?: string;
	/** Authentication token for headless mode. */
	authToken?: string;
	/** API key environment variable name. Defaults to "JUNIE_API_KEY". */
	apiKeyEnv?: string;
	/** Model to use (e.g., "sonnet", "opus"). */
	model?: string;
	/** Maximum agent steps per task. */
	maxSteps?: number;
	/** Project path. */
	projectPath?: string;
	/** Trust the project without prompting. */
	trustProject?: boolean;
	/** Custom cache directory. */
	cacheDir?: string;
	/** Agent mode: "classic" or "chat". */
	agentMode?: "classic" | "chat";
}

export class JunieAdapter implements HarnessDriver {
	public readonly id = "junie";
	public readonly name = "JetBrains Junie";

	protected config: JunieAdapterConfig;
	protected processes = new Map<string, ChildProcess>();
	protected readlines = new Map<string, ReadLineInterface>();
	protected sessions = new Map<string, HarnessSession>();
	protected eventConsumers = new Map<
		string,
		Set<{ resolve: (event: HarnessEvent) => void }>
	>();
	protected turnNumbers = new Map<string, number>();

	// ACP-specific state
	protected acpRequestId = 0;
	protected acpPendingRequests = new Map<
		number | string,
		{ resolve: (result: unknown) => void; reject: (error: Error) => void }
	>();
	protected acpInitialized = new Map<string, boolean>();

	constructor(config: JunieAdapterConfig = {}) {
		this.config = config;
	}

	/** Get the executable path. */
	protected getExecutable(): string {
		return this.config.executable || "junie";
	}

	capabilities(): HarnessCapabilities {
		const isAcp = this.config.mode !== "headless";
		return {
			persistentSessions: true,
			liveSteering: isAcp,
			structuredEvents: true,
			cancellation: true,
			resumption: true,
			permissionHandling: isAcp,
			usageReporting: true,
			modelSelection: true,
			workspaceIsolation: true,
			concurrentSessions: true,
			structuredOutput: true,
			protocol: isAcp ? "acp" : "structured_cli",
		};
	}

	// ========================================================================
	// ACP Mode
	// ========================================================================

	protected startAcpMode(
		request: HarnessTaskRequest,
	): Promise<HarnessSession> {
		return new Promise((resolve, reject) => {
			const now = new Date().toISOString();
			const sessionId = `junie-acp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

			const executable = this.config.executable || "junie";
			const childProcess = spawn(executable, ["--acp", "true"], {
				cwd: request.workspacePath || globalThis.process.cwd(),
				env: { ...globalThis.process.env, ...(request.env || {}) },
				stdio: ["pipe", "pipe", "inherit"],
			});

			const readline = createInterface({
				input: childProcess.stdout!,
				crlfDelay: Number.POSITIVE_INFINITY,
			});

			this.processes.set(sessionId, childProcess);
			this.readlines.set(sessionId, readline);
			this.turnNumbers.set(sessionId, 0);

			const session: HarnessSession = {
				id: sessionId,
				harnessId: this.id,
				state: "running",
				createdAt: now,
				updatedAt: now,
				ompTaskId: request.ompTaskId,
				workspacePath: request.workspacePath,
				processId: childProcess.pid,
			};

			this.sessions.set(sessionId, session);

			// Read JSON-RPC messages
			readline.on("line", (line: string) => {
				try {
					const message = JSON.parse(line) as JsonRpcMessage;
					this.handleAcpMessage(sessionId, message);
				} catch {
					// Ignore non-JSON lines
				}
			});

			childProcess.on("error", (err) => {
				this.processes.delete(sessionId);
				readline.close();
				reject(err);
			});

			childProcess.on("exit", (code) => {
				this.processes.delete(sessionId);
				readline.close();

				const sess = this.sessions.get(sessionId);
				if (sess) {
					sess.state = code === 0 ? "completed" : "terminated";
					sess.updatedAt = new Date().toISOString();

					this.deliverEvent(sessionId, {
						type: "session_terminated",
						timestamp: new Date().toISOString(),
						sessionId,
						exitCode: code,
					} as any);
				}
			});

			// Initialize ACP session
			this.acpInitialize(sessionId)
				.then(() => {
					// Create a new session
					return this.acpNewSession(sessionId);
				})
				.then(() => {
					// Send the initial prompt
					if (request.task) {
						return this.acpSendPrompt(sessionId, request.task);
					}
				})
				.then(() => {
					resolve(session);
				})
				.catch(reject);
		});
	}

	protected startHeadlessMode(
		request: HarnessTaskRequest,
	): Promise<HarnessSession> {
		return new Promise((resolve, reject) => {
			const now = new Date().toISOString();
			const sessionId = `junie-headless-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

			const executable = this.config.executable || "junie";
			const cliArgs = this.buildHeadlessArgs(request);

			const childEnv = {
				...globalThis.process.env,
				...(request.env || {}),
			};

			// Set auth token if provided
			if (this.config.authToken) {
				childEnv["JUNIE_API_KEY"] = this.config.authToken;
			}

			const childProcess = spawn(executable, cliArgs, {
				cwd: request.workspacePath || globalThis.process.cwd(),
				env: childEnv,
				stdio: ["pipe", "pipe", "inherit"],
			});

			const readline = createInterface({
				input: childProcess.stdout!,
				crlfDelay: Number.POSITIVE_INFINITY,
			});

			this.processes.set(sessionId, childProcess);
			this.readlines.set(sessionId, readline);
			this.turnNumbers.set(sessionId, 0);

			const session: HarnessSession = {
				id: sessionId,
				harnessId: this.id,
				state: "running",
				createdAt: now,
				updatedAt: now,
				ompTaskId: request.ompTaskId,
				workspacePath: request.workspacePath,
				processId: childProcess.pid,
			};

			this.sessions.set(sessionId, session);

			// Parse JSONL events
			readline.on("line", (line: string) => {
				try {
					const frame = JSON.parse(line) as JunieJsonFrame;
					const event = this.normalizeHeadlessEvent(sessionId, frame);
					if (event) {
						this.deliverEvent(sessionId, event);
					}
				} catch {
					// Ignore non-JSON lines
				}
			});

			childProcess.on("error", (err) => {
				this.processes.delete(sessionId);
				readline.close();
				reject(err);
			});

			childProcess.on("exit", (code) => {
				this.processes.delete(sessionId);
				readline.close();

				const sess = this.sessions.get(sessionId);
				if (sess) {
					sess.state = code === 0 ? "completed" : "terminated";
					sess.updatedAt = new Date().toISOString();

					this.deliverEvent(sessionId, {
						type: "session_terminated",
						timestamp: new Date().toISOString(),
						sessionId,
						exitCode: code,
					} as any);
				}
			});

			resolve(session);
		});
	}

	protected buildHeadlessArgs(request: HarnessTaskRequest): string[] {
		const args: string[] = [];

		// Auth token
		if (this.config.authToken) {
			args.push("--auth", this.config.authToken);
		}

		// Output format for structured events
		args.push("--output-format", "json-stream");

		// Model selection
		if (this.config.model || request.model) {
			args.push("--model", this.config.model || request.model || "");
		}

		// Session resumption
  if (request.env?.['JUNIE_SESSION_ID']) {
			args.push("--session-id", request.env['JUNIE_SESSION_ID']);
		}

		// Step limits
		if (this.config.maxSteps) {
			args.push("--max-steps", String(this.config.maxSteps));
		}

		// Project path
		if (this.config.projectPath || request.workspacePath) {
			args.push("--project", this.config.projectPath || request.workspacePath || "");
		}

		// Trust project
		if (this.config.trustProject) {
			args.push("--trust-project");
		}

		// Cache directory
		if (this.config.cacheDir) {
			args.push("--cache-dir", this.config.cacheDir);
		}

		// Agent mode
		if (this.config.agentMode) {
			args.push("--agent-mode", this.config.agentMode);
		}

		// The prompt is always last
		args.push(request.task);

		return args;
	}

	protected normalizeHeadlessEvent(
		sessionId: string,
		frame: JunieJsonFrame,
	): HarnessEvent | null {
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		const base = { timestamp: new Date().toISOString(), sessionId, original: frame };

		switch (frame.type) {
			// Session/init events
			case "init":
				this.turnNumbers.set(sessionId, 0);
				return {
					...base,
					type: "session_created",
					sessionId,
				} as HarnessEvent;

			// Turn start
			case "turn_start":
				this.turnNumbers.set(sessionId, turnNumber + 1);
				return {
					...base,
					type: "turn_started",
					turnId: `turn-${turnNumber + 1}`,
					turnNumber: turnNumber + 1,
				} as HarnessEvent;

			// Text output from the agent
			case "message":
			case "text":
				return {
					...base,
					type: "message",
					turnId: `turn-${turnNumber}`,
					text: (frame.text as string) || (frame.content as string) || "",
					isFinal: false,
				} as HarnessEvent;

			// Tool calls
			case "tool_use":
			case "tool_call":
				return {
					...base,
					type: "tool_requested",
					toolExecutionId: (frame.tool_call_id as string) || (frame.id as string) || `tool-${Date.now()}`,
					turnId: `turn-${turnNumber}`,
					toolName: (frame.name as string) || "",
					parameters: (frame.input as Record<string, unknown>) || (frame.parameters as Record<string, unknown>) || {},
				} as HarnessEvent;

			// Tool results
			case "tool_result":
			case "tool_output":
				return {
					...base,
					type: "tool_completed",
					toolExecutionId: (frame.tool_call_id as string) || (frame.id as string) || "",
					turnId: `turn-${turnNumber}`,
					toolName: "",
					success: !(frame.is_error as boolean),
					durationMs: 0,
				} as HarnessEvent;

			// Thinking/reasoning output
			case "thinking":
				return {
					...base,
					type: "message",
					turnId: `turn-${turnNumber}`,
					text: (frame.text as string) || "",
					isFinal: false,
				} as HarnessEvent;

			// Permission requests
			case "permission_request":
			case "approval":
				return {
					...base,
					type: "permission_requested",
					turnId: `turn-${turnNumber}`,
					permissionId: (frame.permission_id as string) || (frame.id as string) || `perm-${Date.now()}`,
					toolName: (frame.tool_name as string) || (frame.name as string) || "",
					description: (frame.description as string) || "",
				} as HarnessEvent;

			// File modifications
			case "file_modified":
				return {
					...base,
					type: "file_modified",
					turnId: `turn-${turnNumber}`,
					filePath: (frame.file_path as string) || (frame.path as string) || "",
					operation: (frame.operation as string) || "write",
				} as HarnessEvent;

			// Process execution
			case "process_started":
				return {
					...base,
					type: "process_started",
					turnId: `turn-${turnNumber}`,
					command: (frame.command as string) || "",
					processId: (frame.process_id as number) || 0,
				} as HarnessEvent;

			case "process_completed":
				return {
					...base,
					type: "process_completed",
					turnId: `turn-${turnNumber}`,
					command: (frame.command as string) || "",
					exitCode: (frame.exit_code as number) || 0,
					durationMs: (frame.duration_ms as number) || 0,
				} as HarnessEvent;

			// Usage reporting
			case "usage":
				return {
					...base,
					type: "usage",
					turnId: `turn-${turnNumber}`,
					inputTokens: (frame.input_tokens as number) || 0,
					outputTokens: (frame.output_tokens as number) || 0,
					totalTokens: (frame.total_tokens as number) || 0,
					cost: (frame.cost as number) || 0,
				} as HarnessEvent;

			// Turn completion
			case "result":
			case "done":
			case "turn_end":
				return {
					...base,
					type: "turn_completed",
					turnId: `turn-${turnNumber}`,
					turnNumber,
					durationMs: (frame.duration_ms as number) || 0,
				} as HarnessEvent;

			// Error events
			case "error":
				return {
					...base,
					type: "turn_failed",
					turnId: `turn-${turnNumber}`,
					turnNumber,
					error: (frame.error as string) || (frame.message as string) || "Unknown error",
				} as HarnessEvent;

			default:
				return null;
		}
	}

	// ========================================================================
	// ACP JSON-RPC Methods
	// ========================================================================

	protected acpInitialize(sessionId: string): Promise<unknown> {
		return this.sendAcpRequest(sessionId, "initialize", {
			capabilities: {
				client: {
					fileSystem: true,
					terminal: true,
				},
			},
		});
	}

	protected acpNewSession(sessionId: string): Promise<unknown> {
		return this.sendAcpRequest(sessionId, "session/new", {
			workspace: this.config.projectPath || globalThis.process.cwd(),
		});
	}

	protected acpSendPrompt(sessionId: string, prompt: string): Promise<unknown> {
		return this.sendAcpRequest(sessionId, "session/prompt", {
			prompt,
		});
	}

	protected sendAcpRequest(
		sessionId: string,
		method: string,
		params?: Record<string, unknown>,
	): Promise<unknown> {
		return new Promise((resolve, reject) => {
			const process = this.processes.get(sessionId);
			if (!process) {
				reject(new Error(`No process for session ${sessionId}`));
				return;
			}

			const id = ++this.acpRequestId;
			const request: JsonRpcRequest = {
				jsonrpc: "2.0",
				id,
				method,
				params,
			};

			this.acpPendingRequests.set(id, { resolve, reject });
			process.stdin!.write(JSON.stringify(request) + "\n");
		});
	}

	protected handleAcpMessage(sessionId: string, message: JsonRpcMessage): void {
		if ("id" in message && "result" in message) {
			// Response to a request
			const response = message as JsonRpcResponse;
			const pending = this.acpPendingRequests.get(response.id);
			if (pending) {
				this.acpPendingRequests.delete(response.id);
				if (response.error) {
					pending.reject(new Error(response.error.message));
				} else {
					pending.resolve(response.result || null);
				}
			}
		} else if ("method" in message && !("id" in message)) {
			// Notification from the server
			const notification = message as JsonRpcNotification;
			this.handleAcpNotification(sessionId, notification);
		}
	}

	protected handleAcpNotification(
		sessionId: string,
		notification: JsonRpcNotification,
	): void {
		const turnNumber = this.turnNumbers.get(sessionId) || 0;
		const base = {
			timestamp: new Date().toISOString(),
			sessionId,
			original: notification,
		};

		switch (notification.method) {
			case "session/created":
				this.deliverEvent(sessionId, {
					...base,
					type: "session_created",
					sessionId,
				} as HarnessEvent);
				break;

			case "session/turn_started":
				this.turnNumbers.set(sessionId, turnNumber + 1);
				this.deliverEvent(sessionId, {
					...base,
					type: "turn_started",
					turnId: `turn-${turnNumber + 1}`,
					turnNumber: turnNumber + 1,
				} as HarnessEvent);
				break;

			case "session/text":
				this.deliverEvent(sessionId, {
					...base,
					type: "message",
					turnId: `turn-${turnNumber}`,
					text: (notification.params as any)?.text || "",
					isFinal: false,
				} as HarnessEvent);
				break;

			case "session/tool_use":
				const toolUse = notification.params as any;
				this.deliverEvent(sessionId, {
					...base,
					type: "tool_requested",
					toolExecutionId: toolUse?.id || `tool-${Date.now()}`,
					turnId: `turn-${turnNumber}`,
					toolName: toolUse?.name || "",
					parameters: toolUse?.input || {},
				} as HarnessEvent);
				break;

			case "session/tool_result":
				const toolResult = notification.params as any;
				this.deliverEvent(sessionId, {
					...base,
					type: "tool_completed",
					toolExecutionId: toolResult?.id || "",
					turnId: `turn-${turnNumber}`,
					toolName: "",
					success: !(toolResult?.isError as boolean),
					durationMs: 0,
				} as HarnessEvent);
				break;

			case "session/permission_request":
				const perm = notification.params as any;
				this.deliverEvent(sessionId, {
					...base,
					type: "permission_requested",
					turnId: `turn-${turnNumber}`,
					permissionId: perm?.id || `perm-${Date.now()}`,
					toolName: perm?.toolName || "",
					description: perm?.description || "",
				} as HarnessEvent);
				break;

			case "session/turn_completed":
				this.deliverEvent(sessionId, {
					...base,
					type: "turn_completed",
					turnId: `turn-${turnNumber}`,
					turnNumber,
					durationMs: (notification.params as any)?.durationMs || 0,
				} as HarnessEvent);
				break;

			case "session/turn_failed":
				this.deliverEvent(sessionId, {
					...base,
					type: "turn_failed",
					turnId: `turn-${turnNumber}`,
					turnNumber,
					error: (notification.params as any)?.error || "Unknown error",
				} as HarnessEvent);
				break;

			case "session/usage":
				const usage = notification.params as any;
				this.deliverEvent(sessionId, {
					...base,
					type: "usage",
					turnId: `turn-${turnNumber}`,
					inputTokens: usage?.inputTokens || 0,
					outputTokens: usage?.outputTokens || 0,
					totalTokens: usage?.totalTokens || 0,
					cost: usage?.cost || 0,
				} as HarnessEvent);
				break;
		}
	}

	// ========================================================================
	// HarnessDriver Interface
	// ========================================================================

	async start(request: HarnessTaskRequest): Promise<HarnessSession> {
		if (this.config.mode === "headless") {
			return this.startHeadlessMode(request);
		}
		return this.startAcpMode(request);
	}

	async send(session: HarnessSession, input: HarnessInput): Promise<void> {
		if (this.config.mode === "headless") {
			throw new Error(`Harness "${this.id}" does not support live steering in headless mode`);
		}
		// ACP mode: send prompt to the session
  if (input.content) {
			await this.acpSendPrompt(session.id, input.content);
		}
	}

	async *events(session: HarnessSession): AsyncIterable<HarnessEvent> {
		if (!this.eventConsumers.has(session.id)) {
			this.eventConsumers.set(session.id, new Set());
		}
		const consumers = this.eventConsumers.get(session.id)!;

		for (;;) {
			const event = await new Promise<HarnessEvent>((resolve) => {
				const entry = { resolve };
				consumers.add(entry as any);
			});

			yield event;

			if (
				event.type === "session_cancelled" ||
				event.type === "session_terminated"
			) {
				break;
			}
		}
	}

	async status(session: HarnessSession): Promise<HarnessStatus> {
		const turnNumber = this.turnNumbers.get(session.id) || 0;

		return {
			state: session.state,
			turnActive: session.state === "running",
			turnNumber,
		};
	}

	async cancel(session: HarnessSession): Promise<void> {
		const process = this.processes.get(session.id);
		if (process) {
			process.kill("SIGINT");
		}

		session.state = "cancelled";
		session.updatedAt = new Date().toISOString();

		this.deliverEvent(session.id, {
			type: "session_cancelled",
			timestamp: new Date().toISOString(),
			sessionId: session.id,
		} as HarnessEvent);
	}

	async resume(session: HarnessSession): Promise<HarnessSession> {
		const now = new Date().toISOString();
		const resumedSession: HarnessSession = {
			...session,
			state: "running",
			updatedAt: now,
		};

		if (this.config.mode === "headless") {
			// For headless mode, restart with --session-id
   const request: HarnessTaskRequest = {
				task: "",
				workspacePath: session.workspacePath,
				ompTaskId: session.ompTaskId,
				env: {
					'JUNIE_SESSION_ID': session.id,
				},
			};
			return this.startHeadlessMode(request);
		}

		// For ACP mode, send resume command
		await this.sendAcpRequest(session.id, "session/resume", {});
		return resumedSession;
	}

	async approve(
		session: HarnessSession,
		decision: ApprovalDecision,
	): Promise<void> {
		if (this.config.mode === "headless") {
			console.warn(`Harness "${this.id}" does not support runtime approval forwarding in headless mode`);
			return;
		}
		// ACP mode: send approval response
  await this.sendAcpRequest(session.id, "session/approve", {
			requestId: decision.requestId,
			approved: decision.approved,
		});
	}

	async dispose(): Promise<void> {
		for (const [id, process] of this.processes) {
			process.kill("SIGTERM");
			const sess = this.sessions.get(id);
			if (sess && sess.state !== "terminated") {
				sess.state = "terminated" as const;
				sess.updatedAt = new Date().toISOString();
			}
		}
		this.processes.clear();
		this.readlines.clear();
		this.sessions.clear();
		this.eventConsumers.clear();
		this.turnNumbers.clear();
		this.acpPendingRequests.clear();
		this.acpInitialized.clear();
	}

	// ========================================================================
	// Internal Methods
	// ========================================================================

	protected deliverEvent(sessionId: string, event: HarnessEvent): void {
		const consumers = this.eventConsumers.get(sessionId);
		if (!consumers || consumers.size === 0) return;

		const consumer = consumers.values().next().value;
		if (consumer) {
			consumer.resolve(event);
		}
	}
}

export function createJunieAdapter(config?: JunieAdapterConfig) {
	return new JunieAdapter(config);
}
