/**
 * Harness infrastructure — driver contract, types, session management,
 * and shared protocol clients (ACP, JSON-RPC).
 *
 * This package is the foundation for all harness adapters. Each harness
 * adapter is now a separate independently installable package:
 *
 * - @omp-provider-capabilities/claude-code — Claude Code via @anthropic-ai/claude-agent-sdk
 * - @omp-provider-capabilities/codex — OpenAI Codex via @openai/codex-sdk
 * - @omp-provider-capabilities/google-adk — Google ADK via @google/adk (not Antigravity)
 * - @omp-provider-capabilities/muse-code-harness — Meta Muse Code via @muse-code/sdk
 * - @omp-provider-capabilities/opencode-harness — OpenCode via @opencode/sdk
 * - @omp-provider-capabilities/copilot — GitHub Copilot via @microsoft/copilot-sdk
 * - @omp-provider-capabilities/grok-build — xAI Grok Build via ACP
 * - @omp-provider-capabilities/dsh — DeepSeek Harness via ACP
 * - @omp-provider-capabilities/kimi-code — Kimi Code via ACP
 * - @omp-provider-capabilities/kiro-harness — Kiro via ACP
 * - @omp-provider-capabilities/kilo-code — Kilo Code via ACP
 *
 * Antigravity CLI is OMPv1-native — do not reimplement it here.
 *
 * Install only what you need:
 *   omp plugin install @omp-provider-capabilities/claude-code
 */

export * from "./types";
export * from "./driver";
export * from "./session";
export * from "./adapter";
export * from "./acp-adapter";
export * from "./permissions";

// The settings users change in OMP, for the adapter packages.
export { getPluginSetting, isPluginSettingEnabled } from "@omp-provider-capabilities/core/src/plugin-settings";
export type { PluginSettingOptions } from "@omp-provider-capabilities/core/src/plugin-settings";
export { t } from "@omp-provider-capabilities/core/src/locale";
export type { MessageKey } from "@omp-provider-capabilities/core/src/locale";

// Protocol layer — shared infrastructure for ACP-compatible harnesses
export * from "./protocol/jsonrpc";
export * from "./protocol/acp";
