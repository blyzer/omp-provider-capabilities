/**
 * @omp-provider-capabilities/copilot
 *
 * GitHub Copilot harness adapter using @microsoft/copilot-sdk.
 * Registers OMP tools for spawning and managing Copilot sessions.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { getPluginSetting, isPluginSettingEnabled, t } from "@omp-provider-capabilities/harness";
import { CopilotAdapter, createCopilotAdapter } from "./copilot";

export { CopilotAdapter, createCopilotAdapter };

let adapter: CopilotAdapter | null = null;

export default function copilotExtension(pi: ExtensionAPI) {
  // Read once: a change takes effect the next time OMP starts.
  if (!isPluginSettingEnabled("copilot", "copilot.enabled", "harness")) return;

  pi.on("session_start", async (_event, _ctx: ExtensionContext) => {
    pi.logger.debug("GitHub Copilot harness extension loaded");
    // Nobody can answer a permission request here. Approving everything is the user's own
    // choice, so a project's files cannot turn it on.
    const approve = getPluginSetting("copilot", "copilot.permissions", "decline", { userOnly: true }) === "approve";
    adapter = createCopilotAdapter({ permissions: approve ? "approve" : "decline" });
  });

  pi.registerTool({
    name: "copilot_spawn",
    label: t("spawn", { name: "GitHub Copilot" }),
    description: "Start a Copilot session to execute a coding task.",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("The coding task or prompt"),
      workspacePath: pi.zod.string().optional().describe("Workspace directory"),
      model: pi.zod.string().min(1).optional().describe("Model for this session, using Copilot's ids. Leave out to use Copilot's default"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) {
        return { content: [{ type: "text", text: t("notReady", { name: "Copilot" }) }], isError: true };
      }
      const p = params as { task: string; workspacePath?: string; model?: string };
      try {
        const session = await adapter.start({ task: p.task, workspacePath: p.workspacePath, model: p.model });
        return { content: [{ type: "text", text: t("started", { name: "Copilot", id: session.id }) }], details: { sessionId: session.id } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: t("startFailed", { name: "Copilot", error: msg }) }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "copilot_status",
    label: t("status", { name: "GitHub Copilot" }),
    description: "Get the status of a Copilot session. Once it has ended, output holds the answer or error says what went wrong.",
    parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) return { content: [{ type: "text", text: t("notReady", { name: "Copilot" }) }], isError: true };
      const p = params as { sessionId: string };
      try {
        const status = await adapter.status({ id: p.sessionId, harnessId: "copilot", state: "created", createdAt: "", updatedAt: "" });
        return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }], details: { status } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: t("statusFailed", { error: msg }) }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "copilot_cancel",
    label: t("cancel", { name: "GitHub Copilot" }),
    description: "Cancel a running Copilot session.",
    parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) return { content: [{ type: "text", text: t("notReady", { name: "Copilot" }) }], isError: true };
      const p = params as { sessionId: string };
      try {
        await adapter.cancel({ id: p.sessionId, harnessId: "copilot", state: "running", createdAt: "", updatedAt: "" });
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
