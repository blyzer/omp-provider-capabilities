/**
 * @omp-provider-capabilities/muse-code-harness
 *
 * Meta Muse Code harness adapter using @muse-code/sdk (MSP).
 * Registers OMP tools for spawning and managing Muse Code sessions.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { getPluginSetting, isPluginSettingEnabled, t } from "@omp-provider-capabilities/harness";
import { MuseCodeAdapter, createMuseCodeAdapter } from "./muse-code";

export { MuseCodeAdapter, createMuseCodeAdapter };

let adapter: MuseCodeAdapter | null = null;

export default function museCodeHarnessExtension(pi: ExtensionAPI) {
  // Read once: a change takes effect the next time OMP starts.
  if (!isPluginSettingEnabled("muse-code-harness", "museCodeHarness.enabled", "harness")) return;

  pi.on("session_start", async (_event, _ctx: ExtensionContext) => {
    pi.logger.debug("Meta Muse Code harness extension loaded");
    // Nobody can answer a permission request here. Approving everything is the user's own
    // choice, so a project's files cannot turn it on.
    const approve = getPluginSetting("muse-code-harness", "museCodeHarness.permissions", "decline", { userOnly: true }) === "approve";
    adapter = createMuseCodeAdapter({ permissions: approve ? "approve" : "decline" });
  });

  pi.registerTool({
    name: "muse_code_spawn",
    label: t("spawn", { name: "Meta Muse Code" }),
    description: "Start a Muse Code session to execute a coding task.",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("The coding task or prompt"),
      workspacePath: pi.zod.string().optional().describe("Workspace directory"),
      model: pi.zod.string().min(1).optional().describe("Model for this session, using Muse Code's ids. Leave out to use Muse Code's default"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) {
        return { content: [{ type: "text", text: t("notReady", { name: "Muse Code" }) }], isError: true };
      }
      const p = params as { task: string; workspacePath?: string; model?: string };
      try {
        const session = await adapter.start({ task: p.task, workspacePath: p.workspacePath, model: p.model });
        return { content: [{ type: "text", text: t("started", { name: "Muse Code", id: session.id }) }], details: { sessionId: session.id } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: t("startFailed", { name: "Muse Code", error: msg }) }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "muse_code_status",
    label: t("status", { name: "Meta Muse Code" }),
    description: "Get the status of a Muse Code session. Once it has ended, output holds the answer or error says what went wrong.",
    parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) return { content: [{ type: "text", text: t("notReady", { name: "Muse Code" }) }], isError: true };
      const p = params as { sessionId: string };
      try {
        const status = await adapter.status({ id: p.sessionId, harnessId: "muse-code", state: "created", createdAt: "", updatedAt: "" });
        return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }], details: { status } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: t("statusFailed", { error: msg }) }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "muse_code_cancel",
    label: t("cancel", { name: "Meta Muse Code" }),
    description: "Cancel a running Muse Code session.",
    parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) return { content: [{ type: "text", text: t("notReady", { name: "Muse Code" }) }], isError: true };
      const p = params as { sessionId: string };
      try {
        await adapter.cancel({ id: p.sessionId, harnessId: "muse-code", state: "running", createdAt: "", updatedAt: "" });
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
