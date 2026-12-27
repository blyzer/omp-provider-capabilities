/**
 * @omp-provider-capabilities/grok-build
 *
 * xAI Grok Build harness adapter using shared ACP client.
 * Registers OMP tools for spawning and managing Grok Build sessions.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { isPluginSettingEnabled, t } from "@omp-provider-capabilities/harness";
import { GrokBuildAdapter, createGrokBuildAdapter } from "./grok-build";

export { GrokBuildAdapter, createGrokBuildAdapter };

let adapter: GrokBuildAdapter | null = null;

export default function grokBuildExtension(pi: ExtensionAPI) {
  // Read once: a change takes effect the next time OMP starts.
  if (!isPluginSettingEnabled("grok-build", "grok-build.enabled", "harness")) return;

  pi.on("session_start", async (_event, _ctx: ExtensionContext) => {
    pi.logger.debug("xAI Grok Build harness extension loaded");
    // These tools cannot answer a permission request or send a follow-up.
    adapter = createGrokBuildAdapter({ unattended: true });
  });

  pi.registerTool({
    name: "grok_build_spawn",
    label: t("spawn", { name: "xAI Grok Build" }),
    description: "Start a Grok Build session to execute a coding task.",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("The coding task or prompt"),
      workspacePath: pi.zod.string().optional().describe("Workspace directory"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) {
        return { content: [{ type: "text", text: t("notReady", { name: "Grok Build" }) }], isError: true };
      }
      const p = params as { task: string; workspacePath?: string };
      try {
        const session = await adapter.start({ task: p.task, workspacePath: p.workspacePath });
        return { content: [{ type: "text", text: t("started", { name: "Grok Build", id: session.id }) }], details: { sessionId: session.id } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: t("startFailed", { name: "Grok Build", error: msg }) }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "grok_build_status",
    label: t("status", { name: "xAI Grok Build" }),
    description: "Get the status of a Grok Build session. Once it has ended, output holds the answer or error says what went wrong.",
    parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) return { content: [{ type: "text", text: t("notReady", { name: "Grok Build" }) }], isError: true };
      const p = params as { sessionId: string };
      try {
        const status = await adapter.status({ id: p.sessionId, harnessId: "grok-build", state: "created", createdAt: "", updatedAt: "" });
        return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }], details: { status } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: t("statusFailed", { error: msg }) }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "grok_build_cancel",
    label: t("cancel", { name: "xAI Grok Build" }),
    description: "Cancel a running Grok Build session.",
    parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) return { content: [{ type: "text", text: t("notReady", { name: "Grok Build" }) }], isError: true };
      const p = params as { sessionId: string };
      try {
        await adapter.cancel({ id: p.sessionId, harnessId: "grok-build", state: "running", createdAt: "", updatedAt: "" });
        return { content: [{ type: "text", text: t("cancelled", { id: p.sessionId }) }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: t("cancelFailed", { error: msg }) }], isError: true };
      }
    },
  });

  pi.on("session_shutdown", async () => {
    if (adapter) { await adapter.dispose(); adapter = null; }
  });
}
