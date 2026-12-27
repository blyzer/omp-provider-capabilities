/**
 * Core types for harness orchestration.
 *
 * Defines normalized event types, capabilities, session states, and request/response
 * structures that are harness-agnostic.
 */

// ============================================================================
// Harness Capabilities
// ============================================================================

/** Describes what a harness can and cannot do. A flag is `true` only when a test shows the behaviour. */
export interface HarnessCapabilities {
	/** Whether the harness supports persistent sessions that survive process restarts. */
	persistentSessions: boolean;
	/** Whether the harness supports live mid-turn steering (injecting messages during execution). */
	liveSteering: boolean;
	/** Whether the harness supports structured event streaming. */
	structuredEvents: boolean;
	/** Whether the harness supports explicit cancellation. */
	cancellation: boolean;
	/** Whether the harness supports session resumption after OMP restart: another adapter instance can continue the session. */
	resumption: boolean;
	/** Whether the harness supports permission/approval forwarding: `approve()` has an effect. */
	permissionHandling: boolean;
	/** Whether the harness supports usage reporting. */
	usageReporting: boolean;
	/** Whether the harness supports model selection per task. */
	modelSelection: boolean;
	/** Whether the harness can work in its own copy of the workspace, as `isolated` asks. */
	workspaceIsolation: boolean;
	/** Whether the harness supports concurrent sessions. */
	concurrentSessions: boolean;
	/** Whether the harness supports structured output schemas: `outputSchema` reaches the agent. */
	structuredOutput: boolean;
	/** The protocol used by this harness. */
	protocol: HarnessProtocol;
	/** Maximum concurrent sessions, or undefined for unlimited. */
	maxConcurrentSessions?: number;
}

/** The control protocol used by a harness. */
export type HarnessProtocol =
	| "jsonl_stdio"    // OMP RPC mode
	| "json_rpc_http"  // Codex App Server
	| "http_sse"       // OpenCode
	| "structured_cli" // Claude Code, Gemini CLI
	| "websocket"      // WebSocket-based
	| "grpc"           // gRPC
	| "mcp"            // Model Context Protocol
	| "pty"            // PTY fallback (last resort)
	| "acp"            // Agent Client Protocol
	| "sdk";           // Official npm SDK (e.g., @microsoft/copilot-sdk, @anthropic-ai/claude-agent-sdk)

// ============================================================================
// Session Lifecycle
// ============================================================================

/** Current state of a harness session. */
export type HarnessSessionState =
	| "created"      // Session created, not yet started
	| "running"      // Actively executing a turn
	| "idle"         // Waiting for input
	| "cancelled"    // Explicitly cancelled
	| "failed"       // Failed with an error
	| "completed"    // Completed successfully
	| "resuming"     // Reconnecting to a persisted session
	| "terminated";  // Process terminated unexpectedly

/** A harness session handle. */
export interface HarnessSession {
	/** Unique session identifier. */
	id: string;
	/** Harness driver ID that created this session. */
	harnessId: string;
	/** Current session state. */
	state: HarnessSessionState;
	/** Harness-specific session identifier (e.g., thread ID, session ID). */
	remoteId?: string;
	/** Timestamp when the session was created (ISO 8601). */
	createdAt: string;
	/** Timestamp when the session last changed state (ISO 8601). */
	updatedAt: string;
	/** OMP task ID that initiated this session. */
	ompTaskId?: string;
	/** Workspace path associated with this session. */
	workspacePath?: string;
	/** Git revision/branch associated with this session. */
	gitRevision?: string;
	/** Harness-specific metadata for session resumption. */
	resumeData?: Record<string, unknown>;
	/** Process ID if the harness runs as a subprocess. */
	processId?: number;
}

// ============================================================================
// Task Request
// ============================================================================

/** Request to start a harness session. */
export interface HarnessTaskRequest {
	/** The task description or prompt. */
	task: string;
	/** Optional model identifier (provider/model-id). */
	model?: string;
	/** Optional workspace path. */
	workspacePath?: string;
	/** Optional Git branch or revision. */
	gitRevision?: string;
	/** Optional thinking/effort level. */
	thinkingLevel?: "none" | "low" | "medium" | "high" | "max";
	/** Optional structured output schema. */
	outputSchema?: Record<string, unknown>;
	/** Optional tool allowlist. */
	tools?: string[];
	/** Whether to run in an isolated workspace. */
	isolated?: boolean;
	/** Optional credential source reference. */
	credentialSource?: string;
	/** Optional environment variables to pass to the harness. */
	env?: Record<string, string>;
	/** Optional timeout in milliseconds. */
	timeoutMs?: number;
	/** OMP task ID for correlation. */
	ompTaskId?: string;
}

/** Input to send to a running harness session. */
export interface HarnessInput {
	/** The message or prompt text. */
	content: string;
	/** Delivery mode. */
	deliverAs?: "steer" | "followUp" | "nextTurn" | "aside";
}

// ============================================================================
// Status
// ============================================================================

/** Current status of a harness session. */
export interface HarnessStatus {
	/** Session state. */
	state: HarnessSessionState;
	/** Current turn number. */
	turnNumber?: number;
	/** Whether a turn is actively running. */
	turnActive: boolean;
	/** Pending permission requests. */
	pendingApprovals?: ApprovalRequest[];
	/** Usage statistics. */
	usage?: HarnessUsage;
	/** Last error message, if any. */
	error?: string;
	/** The agent's answer in the latest turn. After a failure it can be incomplete. */
	output?: string;
	/** Permission requests that were declined because nobody could answer them. */
	declinedPermissions?: string[];
}

/** Usage statistics from a harness. */
export interface HarnessUsage {
	/** Input tokens consumed. */
	inputTokens: number;
	/** Output tokens produced. */
	outputTokens: number;
	/** Cache read tokens. */
	cacheReadTokens?: number;
	/** Cache write tokens. */
	cacheWriteTokens?: number;
	/** Total cost in USD. */
	costUsd?: number;
	/** Number of API requests. */
	requests: number;
	/** Duration in milliseconds. */
	durationMs: number;
}

// ============================================================================
// Permissions & Approvals
// ============================================================================

/** A permission request from the harness. */
export interface ApprovalRequest {
	/** Unique request ID. */
	id: string;
	/** Type of permission being requested. */
	type: "tool_execution" | "command_execution" | "file_write" | "network_access" | "custom";
	/** Description of what is being requested. */
	description: string;
	/** Tool or command name. */
	name?: string;
	/** Arguments or parameters. */
	parameters?: Record<string, unknown>;
}

/** Decision on a permission request. */
export interface ApprovalDecision {
	/** The request ID. */
	requestId: string;
	/** Whether to approve. */
	approved: boolean;
	/** Optional reason for rejection. */
	reason?: string;
}

// ============================================================================
// Normalized Events
// ============================================================================

/** Base normalized harness event. */
export interface HarnessEvent {
	/** Event type discriminator. */
	type: HarnessEventType;
	/** Timestamp (ISO 8601). */
	timestamp: string;
	/** Session ID this event belongs to. */
	sessionId: string;
	/** OMP task ID for correlation. */
	ompTaskId?: string;
	/** Provider-specific turn ID. */
	turnId?: string;
	/** Tool execution ID for correlation. */
	toolExecutionId?: string;
	/** Original provider event data (preserved for debugging). */
	original?: unknown;
}

/** All normalized event types. */
export type HarnessEventType =
	| "session_created"
	| "session_resumed"
	| "turn_started"
	| "message"
	| "tool_requested"
	| "tool_completed"
	| "permission_requested"
	| "permission_resolved"
	| "file_modified"
	| "process_started"
	| "process_completed"
	| "usage"
	| "retry"
	| "turn_completed"
	| "turn_failed"
	| "session_cancelled"
	| "session_terminated";

/** Session created event. */
export interface SessionCreatedEvent extends HarnessEvent {
	type: "session_created";
	session: HarnessSession;
}

/** Session resumed event. */
export interface SessionResumedEvent extends HarnessEvent {
	type: "session_resumed";
	session: HarnessSession;
}

/** Turn started event. */
export interface TurnStartedEvent extends HarnessEvent {
	type: "turn_started";
	turnId: string;
	turnNumber: number;
}

/** Message emitted event. */
export interface MessageEvent extends HarnessEvent {
	type: "message";
	turnId: string;
	/** Partial text delta or complete message. */
	text: string;
	/** Whether this is the final chunk of the message. */
	isFinal: boolean;
}

/** Tool requested event. */
export interface ToolRequestedEvent extends HarnessEvent {
	type: "tool_requested";
	toolExecutionId: string;
	turnId: string;
	toolName: string;
	parameters: Record<string, unknown>;
}

/** Tool completed event. */
export interface ToolCompletedEvent extends HarnessEvent {
	type: "tool_completed";
	toolExecutionId: string;
	turnId: string;
	toolName: string;
	success: boolean;
	error?: string;
	durationMs: number;
}

/** Permission requested event. */
export interface PermissionRequestedEvent extends HarnessEvent {
	type: "permission_requested";
	approval: ApprovalRequest;
}

/** Permission resolved event. */
export interface PermissionResolvedEvent extends HarnessEvent {
	type: "permission_resolved";
	requestId: string;
	approved: boolean;
}

/** File modified event. */
export interface FileModifiedEvent extends HarnessEvent {
	type: "file_modified";
	path: string;
	operation: "create" | "write" | "delete" | "rename";
}

/** Process started event. */
export interface ProcessStartedEvent extends HarnessEvent {
	type: "process_started";
	processId: number;
	command: string;
	args?: string[];
}

/** Process completed event. */
export interface ProcessCompletedEvent extends HarnessEvent {
	type: "process_completed";
	processId: number;
	exitCode: number;
	durationMs: number;
}

/** Usage reported event. */
export interface UsageEvent extends HarnessEvent {
	type: "usage";
	usage: HarnessUsage;
}

/** Retry requested event. */
export interface RetryEvent extends HarnessEvent {
	type: "retry";
	turnId: string;
	reason: string;
	attempt: number;
}

/** Turn completed event. */
export interface TurnCompletedEvent extends HarnessEvent {
	type: "turn_completed";
	turnId: string;
	turnNumber: number;
	durationMs: number;
	usage?: HarnessUsage;
}

/** Turn failed event. */
export interface TurnFailedEvent extends HarnessEvent {
	type: "turn_failed";
	turnId: string;
	turnNumber: number;
	error: string;
}

/** Session cancelled event. */
export interface SessionCancelledEvent extends HarnessEvent {
	type: "session_cancelled";
	reason?: string;
}

/** Session terminated unexpectedly. */
export interface SessionTerminatedEvent extends HarnessEvent {
	type: "session_terminated";
	exitCode?: number;
	error?: string;
}
