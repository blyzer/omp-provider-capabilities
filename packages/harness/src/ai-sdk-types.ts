/**
 * AI SDK-compatible type definitions.
 *
 * Mirrors the AI SDK's stream types so our harness events can be converted
 * to AI SDK-compatible format for use with `useChat` React hooks and other
 * AI SDK UI surfaces.
 *
 * These types are simplified versions of the AI SDK's internal types to avoid
 * a hard dependency on the AI SDK package.
 */

// ============================================================================
// Text Stream Parts
// ============================================================================

/**
 * A piece of a text stream, mirroring AI SDK's `TextStreamPart`.
 */
export type AISDKTextStreamPart =
	| AISDKTextDeltaPart
	| AISDKToolCallPart
	| AISDKToolResultPart
	| AISDKFinishPart
	| AISDKStepMapPart
	| AISDKErrorPart;

/** Text delta — a chunk of generated text. */
export interface AISDKTextDeltaPart {
	type: "text-delta";
	textDelta: string;
}

/** Tool call — the model is invoking a tool. */
export interface AISDKToolCallPart {
	type: "tool-call";
	toolCallId: string;
	toolName: string;
	args: unknown;
}

/** Tool result — a tool has completed execution. */
export interface AISDKToolResultPart {
	type: "tool-result";
	toolCallId: string;
	toolName: string;
	result: unknown;
}

/** Finish — the stream has completed. */
export interface AISDKFinishPart {
	type: "finish";
	content: string;
	usage: AISDKUsage;
}

/** Step map — tracks step progression. */
export interface AISDKStepMapPart {
	type: "step-map";
	stepMap: number[];
}

/** Error — the stream encountered an error. */
export interface AISDKErrorPart {
	type: "error";
	error: string;
}

// ============================================================================
// Usage
// ============================================================================

/** Token usage, mirroring AI SDK's usage type. */
export interface AISDKUsage {
	/** Input tokens. */
	usage: number;
	/** Output tokens. */
	output: number;
	/** Total tokens. */
	total: number;
	/** Cache read tokens. */
	cacheRead?: number;
	/** Cache write tokens. */
	cacheWrite?: number;
}

// ============================================================================
// Stream Result
// ============================================================================

/**
 * Result from streaming a harness, mirroring AI SDK's `StreamTextResult`.
 */
export interface AISDKStreamTextResult {
	/** Stream of text parts. */
	fullStream: AsyncIterable<AISDKTextStreamPart>;
	/** Stream of text only. */
	textStream: AsyncIterable<string>;
	/** Promise that resolves with the full response. */
	response: Promise<AISDKResponse>;
}

/** Full response after streaming completes. */
export interface AISDKResponse {
	/** Full text response. */
	text: string;
	/** Token usage. */
	usage: AISDKUsage;
	/** Tool calls made during the stream. */
	toolCalls: AISDKToolCallPart[];
	/** Tool results. */
	toolResults: AISDKToolResultPart[];
	/** Step map. */
	stepMap: number[];
}

// ============================================================================
// Generate Result
// ============================================================================

/**
 * Result from a non-streaming generate call, mirroring AI SDK's `GenerateTextResult`.
 */
export interface AISDKGenerateTextResult {
	/** Full text response. */
	text: string;
	/** Token usage. */
	usage: AISDKUsage;
	/** Tool calls made. */
	toolCalls: AISDKToolCallPart[];
	/** Tool results. */
	toolResults: AISDKToolResultPart[];
	/** Finish reason. */
	finishReason: "stop" | "error" | "cancelled";
}

// ============================================================================
// Options
// ============================================================================

/** Options for creating a harness session. */
export interface AISDKCreateSessionOptions {
	/** Workspace path. */
	workspacePath?: string;
	/** Environment variables. */
	env?: Record<string, string>;
}

/** Options for streaming a harness. */
export interface AISDKStreamOptions {
	/** The prompt or task. */
	prompt: string;
	/** Optional model identifier. */
	model?: string;
	/** Optional system prompt. */
	system?: string;
	/** Optional tool definitions. */
	tools?: Record<string, unknown>;
	/** Optional max tokens. */
	maxTokens?: number;
}

/** Options for a non-streaming generate call. */
export interface AISDKGenerateOptions {
	/** The prompt or task. */
	prompt: string;
	/** Optional model identifier. */
	model?: string;
	/** Optional system prompt. */
	system?: string;
}

// ============================================================================
// Sandbox Template
// ============================================================================

/** Sandbox template for AI SDK compatibility. */
export interface AISDKSandboxTemplate {
	/** Template ID. */
	id: string;
	/** Key-value store for sandbox configuration. */
	keyValueStore?: Record<string, string>;
}
