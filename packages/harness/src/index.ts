/**
 * Harness infrastructure — driver contract, types, session management,
 * protocol clients, and ACP-based harness adapters.
 *
 * All 23 CLI wrapper adapters were removed because they were subprocess-based
 * CLI wrappers that duplicated what OMP already provides natively via direct
 * API integrations (cursor.ts 7,599 lines, devin.ts 906 lines, etc.).
 *
 * The remaining adapters use the Agent Client Protocol (ACP) — a standardized
 * protocol for IDE-to-agent communication. ACP requires the orchestrator to
 * maintain an active stdio connection to the agent process. This is by design:
 * ACP is for IDE/tool integration, not detached service execution.
 *
 * For fire-and-forget scenarios, use the provider's headless mode instead:
 * - Grok Build: `grok -p "prompt" --output-format json`
 * - DeepSeek: `dsh --profile headless "job" --json`
 */

export * from "./types";
export * from "./driver";
export * from "./session";

// Protocol layer — shared infrastructure for ACP-compatible harnesses
export * from "./protocol/jsonrpc";
export * from "./protocol/acp";

// ACP-based harness adapters
export { GrokBuildAdapter, createGrokBuildAdapter } from "./adapter/grok-build";
export { DshAdapter, createDshAdapter } from "./adapter/dsh";
export { KimiCodeAdapter, createKimiCodeAdapter } from "./adapter/kimi-code";
export { KiroAdapter, createKiroAdapter } from "./adapter/kiro";
export { KiloCodeAdapter, createKiloCodeAdapter } from "./adapter/kilo-code";

// SDK-based harness adapter
export { OpenCodeAdapter, createOpenCodeAdapter } from "./adapter/opencode";
