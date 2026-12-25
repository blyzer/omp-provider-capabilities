/**
 * @omp-provider-capabilities/kiro-harness
 *
 * Kiro harness adapter using shared ACP client.
 * Registers OMP tools for spawning and managing Kiro sessions.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { isPluginSettingEnabled } from "@omp-provider-capabilities/harness";
import { KiroAdapter, createKiroAdapter } from "./kiro";

export { KiroAdapter, createKiroAdapter };

let adapter: KiroAdapter | null = null;

export default function kiroHarnessExtension(pi: ExtensionAPI) {
  // Read once: a change takes effect the next time OMP starts.
  if (!isPluginSettingEnabled("kiro-harness", "kiro-harness.enabled", "harness")) return;

  pi.on("session_start", async (_event, _ctx: ExtensionContext) => {
    pi.logger.debug("Kiro harness extension loaded");
    // These tools cannot answer a permission request or send a follow-up.
    adapter = createKiroAdapter({ unattended: true });
  });

  pi.registerTool({
    name: "kiro_spawn",
    label: "Kiro Spawn",
    description: "Start a Kiro session to execute a coding task.",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("The coding task or prompt"),
      workspacePath: pi.zod.string().optional().describe("Workspace directory"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) {
        return { content: [{ type: "text", text: "Kiro adapter not initialized." }], isError: true };
      }
      const p = params as { task: string; workspacePath?: string };
      try {
        const session = await adapter.start({ task: p.task, workspacePath: p.workspacePath });
        return { content: [{ type: "text", text: `Kiro session started: ${session.id}` }], details: { sessionId: session.id } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `Failed to start Kiro: ${msg}` }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "kiro_status",
    label: "Kiro Status",
    description: "Get the status of a Kiro session. Once it has ended, output holds the answer or error says what went wrong.",
    parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) return { content: [{ type: "text", text: "Kiro adapter not initialized." }], isError: true };
      const p = params as { sessionId: string };
      try {
        const status = await adapter.status({ id: p.sessionId, harnessId: "kiro", state: "created", createdAt: "", updatedAt: "" });
        return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }], details: { status } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `Status failed: ${msg}` }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "kiro_cancel",
    label: "Kiro Cancel",
    description: "Cancel a running Kiro session.",
    parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) return { content: [{ type: "text", text: "Kiro adapter not initialized." }], isError: true };
      const p = params as { sessionId: string };
      try {
        await adapter.cancel({ id: p.sessionId, harnessId: "kiro", state: "running", createdAt: "", updatedAt: "" });
        return { content: [{ type: "text", text: `Session ${p.sessionId} cancelled` }] };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `Cancel failed: ${msg}` }], isError: true };
      }
    },
  });

  pi.on("session_shutdown", async () => {
    if (adapter) { await adapter.dispose(); adapter = null; }
  });
}
