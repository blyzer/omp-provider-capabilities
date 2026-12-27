/**
 * @omp-provider-capabilities/kilo-code
 *
 * Kilo Code harness adapter using shared ACP client.
 * Registers OMP tools for spawning and managing Kilo Code sessions.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { isPluginSettingEnabled, t } from "@omp-provider-capabilities/harness";
import { KiloCodeAdapter, createKiloCodeAdapter } from "./kilo-code";

export { KiloCodeAdapter, createKiloCodeAdapter };

let adapter: KiloCodeAdapter | null = null;

export default function kiloCodeExtension(pi: ExtensionAPI) {
  // Read once: a change takes effect the next time OMP starts.
  if (!isPluginSettingEnabled("kilo-code", "kilo-code.enabled", "harness")) return;

  pi.on("session_start", async (_event, _ctx: ExtensionContext) => {
    pi.logger.debug("Kilo Code harness extension loaded");
    // These tools cannot answer a permission request or send a follow-up.
    adapter = createKiloCodeAdapter({ unattended: true });
  });

  pi.registerTool({
    name: "kilo_code_spawn",
    label: t("spawn", { name: "Kilo Code" }),
    description: "Start a Kilo Code session to execute a coding task.",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("The coding task or prompt"),
      workspacePath: pi.zod.string().optional().describe("Workspace directory"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) {
        return { content: [{ type: "text", text: t("notReady", { name: "Kilo Code" }) }], isError: true };
      }
      const p = params as { task: string; workspacePath?: string };
      try {
        const session = await adapter.start({ task: p.task, workspacePath: p.workspacePath });
        return { content: [{ type: "text", text: t("started", { name: "Kilo Code", id: session.id }) }], details: { sessionId: session.id } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: t("startFailed", { name: "Kilo Code", error: msg }) }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "kilo_code_status",
    label: t("status", { name: "Kilo Code" }),
    description: "Get the status of a Kilo Code session. Once it has ended, output holds the answer or error says what went wrong.",
    parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) return { content: [{ type: "text", text: t("notReady", { name: "Kilo Code" }) }], isError: true };
      const p = params as { sessionId: string };
      try {
        const status = await adapter.status({ id: p.sessionId, harnessId: "kilo-code", state: "created", createdAt: "", updatedAt: "" });
        return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }], details: { status } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: t("statusFailed", { error: msg }) }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "kilo_code_cancel",
    label: t("cancel", { name: "Kilo Code" }),
    description: "Cancel a running Kilo Code session.",
    parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) return { content: [{ type: "text", text: t("notReady", { name: "Kilo Code" }) }], isError: true };
      const p = params as { sessionId: string };
      try {
        await adapter.cancel({ id: p.sessionId, harnessId: "kilo-code", state: "running", createdAt: "", updatedAt: "" });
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
