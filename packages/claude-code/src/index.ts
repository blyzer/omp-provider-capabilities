/**
 * @omp-provider-capabilities/claude-code
 *
 * Claude Code harness adapter using @anthropic-ai/claude-agent-sdk.
 * Registers OMP tools for spawning and managing Claude Code sessions.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { getPluginSetting, isPluginSettingEnabled, t } from "@omp-provider-capabilities/harness";
import { ClaudeCodeAdapter, createClaudeCodeAdapter } from "./claude-code";

export { ClaudeCodeAdapter, createClaudeCodeAdapter };

let adapter: ClaudeCodeAdapter | null = null;

export default function claudeCodeExtension(pi: ExtensionAPI) {
  // Read once: a change takes effect the next time OMP starts.
  if (!isPluginSettingEnabled("claude-code", "claudeCode.enabled", "harness")) return;

  pi.on("session_start", async (_event, ctx: ExtensionContext) => {
    pi.logger.debug("Claude Code harness extension loaded");
    const apiKey = process.env.ANTHROPIC_API_KEY || "";
    adapter = createClaudeCodeAdapter(apiKey);
  });

  pi.registerTool({
    name: "claude_code_spawn",
    label: t("spawn", { name: "Claude Code" }),
    description: "Start a Claude Code session to execute a coding task.",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("The coding task or prompt"),
      workspacePath: pi.zod.string().optional().describe("Workspace directory"),
      model: pi.zod.string().optional().describe("Claude model to use. Leave out to use the user's default"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) {
        return {
          content: [{ type: "text", text: `${t("notReady", { name: "Claude Code" })} Ensure ANTHROPIC_API_KEY is set.` }],
          isError: true,
        };
      }
      const p = params as { task: string; workspacePath?: string; model?: string };
      try {
        const session = await adapter.start({
          task: p.task,
          workspacePath: p.workspacePath,
          model: p.model || getPluginSetting("claude-code", "claudeCode.model", "") || undefined,
        });
        return {
          content: [{ type: "text", text: t("started", { name: "Claude Code", id: session.id }) }],
          details: { sessionId: session.id },
        };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: t("startFailed", { name: "Claude Code", error: msg }) }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "claude_code_status",
    label: t("status", { name: "Claude Code" }),
    description: "Get the status of a Claude Code session. Once it has ended, output holds the answer or error says what went wrong. declinedPermissions lists what the agent was not allowed to do.",
    parameters: pi.zod.object({
      sessionId: pi.zod.string().describe("Session ID"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) {
        return { content: [{ type: "text", text: t("notReady", { name: "Claude Code" }) }], isError: true };
      }
      const p = params as { sessionId: string };
      try {
        const status = await adapter.status({ id: p.sessionId, harnessId: "claude-code", state: "created", createdAt: "", updatedAt: "" });
        return {
          content: [{ type: "text", text: JSON.stringify(status, null, 2) }],
          details: { status },
        };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: t("statusFailed", { error: msg }) }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "claude_code_cancel",
    label: t("cancel", { name: "Claude Code" }),
    description: "Cancel a running Claude Code session.",
    parameters: pi.zod.object({
      sessionId: pi.zod.string().describe("Session ID"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) {
        return { content: [{ type: "text", text: t("notReady", { name: "Claude Code" }) }], isError: true };
      }
      const p = params as { sessionId: string };
      try {
        await adapter.cancel({ id: p.sessionId, harnessId: "claude-code", state: "running", createdAt: "", updatedAt: "" });
        return { content: [{ type: "text", text: t("cancelled", { id: p.sessionId }) }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: t("cancelFailed", { error: msg }) }], isError: true };
      }
    },
  });

  pi.on("session_shutdown", async () => {
    if (adapter) {
      await adapter.dispose();
      adapter = null;
    }
  });
}
