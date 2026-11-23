/**
 * Harness infrastructure only — no CLI adapter wrappers.
 *
 * All 23 harness adapters were removed because they were CLI wrappers
 * that duplicate what OMP already provides natively. OMP has direct API
 * integrations for all providers (cursor.ts 7,599 lines, devin.ts 906 lines,
 * antigravity-cli.ts ~600 lines, etc.) that are far more capable than
 * subprocess-based CLI wrappers.
 *
 * This package provides only the shared types and driver contract that
 * could be used by future non-CLI integrations.
 */

export * from "./types";
export * from "./driver";
export * from "./session";

// Protocol layer — shared infrastructure for ACP-compatible harnesses
export * from "./protocol/jsonrpc";
export * from "./protocol/acp";
