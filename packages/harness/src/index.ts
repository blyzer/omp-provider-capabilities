/**
 * Unified harness driver contract and normalized event types.
 *
 * This module defines the shared interface that all external coding-agent
 * harness adapters implement, along with normalized event types, capabilities,
 * and session lifecycle management.
 */

export * from "./types";
export * from "./driver";
export * from "./registry";
export * from "./session";
export * from "./orchestrator";
export * from "./extension";
export * from "./adapter/omp-rpc";
export * from "./adapter/claude-code";
export * from "./adapter/codex-app-server";
export * from "./adapter/dsh";
export * from "./adapter/devin";
export * from "./adapter/qwen-code";
export * from "./adapter/kiro";
export * from "./adapter/kilo-code";
export * from "./adapter/kimi-code";
export * from "./adapter/mistral-vibe";
export * from "./adapter/hermes-agent";
export * from "./adapter/mimo-code";
export * from "./adapter/command-code";
export * from "./adapter/opencode";
export * from "./adapter/cline";
export * from "./adapter/cursor";
export * from "./adapter/deepagents";
export * from "./adapter/fx";
export * from "./adapter/github-copilot";
export * from "./adapter/grok-build";
export * from "./adapter/muse-code";
export * from "./adapter/junie";
export * from "./adapter/antigravity";
export * from "./sandbox";
export { NativeIsolationSandbox, createNativeIsolationSandbox, detectNativeBackend, isNativeIsolationAvailable } from "./sandbox/just-bash";
export { OvnfsSandbox, createOvnfsSandbox, isOvnfsAvailable } from "./sandbox/ovnfs";
export * from "./sandbox/vercel";
export * from "./sandbox/e2b";
export * from "./ai-sdk-types";
export * from "./ai-sdk";
export * from "./daemon";
