/**
 * @omp-provider-capabilities/opencode-harness
 *
 * OpenCode harness adapter using @opencode/sdk.
 * Registers OMP tools for spawning and managing OpenCode sessions.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { isPluginSettingEnabled } from "@omp-provider-capabilities/harness";
import { OpenCodeAdapter, createOpenCodeAdapter } from "./opencode";

export { OpenCodeAdapter, createOpenCodeAdapter };

let adapter: OpenCodeAdapter | null = null;

export default function opencodeHarnessExtension(pi: ExtensionAPI) {
  // Read once: a change takes effect the next time OMP starts.
  if (!isPluginSettingEnabled("opencode-harness", "opencodeHarness.enabled", "harness")) return;

  pi.on("session_start", async (_event, _ctx: ExtensionContext) => {
    pi.logger.debug("OpenCode harness extension loaded");
    // Nobody can answer a permission request here. What the agent may do is set in OpenCode.
    adapter = createOpenCodeAdapter({ permissions: "decline" });
  });

  pi.registerTool({
    name: "opencode_spawn",
    label: "OpenCode Spawn",
    description: "Start an OpenCode session to execute a coding task.",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("The coding task or prompt"),
      workspacePath: pi.zod.string().optional().describe("Workspace directory"),
      model: pi.zod.string().optional().describe("Model as provider/model, using OpenCode's ids. Leave out to use the one in OpenCode's own settings"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) {
        return { content: [{ type: "text", text: "OpenCode adapter not initialized." }], isError: true };
      }
      const p = params as { task: string; workspacePath?: string; model?: string };
      try {
        const session = await adapter.start({ task: p.task, workspacePath: p.workspacePath, model: p.model });
        return { content: [{ type: "text", text: `OpenCode session started: ${session.id}` }], details: { sessionId: session.id } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `Failed to start OpenCode: ${msg}` }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "opencode_status",
    label: "OpenCode Status",
    description: "Get the status of a OpenCode session. Once it has ended, output holds the answer or error says what went wrong. declinedPermissions lists what the agent was not allowed to do.",
    parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) return { content: [{ type: "text", text: "OpenCode adapter not initialized." }], isError: true };
      const p = params as { sessionId: string };
      try {
        const status = await adapter.status({ id: p.sessionId, harnessId: "opencode", state: "created", createdAt: "", updatedAt: "" });
        return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }], details: { status } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `Status failed: ${msg}` }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "opencode_cancel",
    label: "OpenCode Cancel",
    description: "Cancel a running OpenCode session.",
    parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) return { content: [{ type: "text", text: "OpenCode adapter not initialized." }], isError: true };
      const p = params as { sessionId: string };
      try {
        await adapter.cancel({ id: p.sessionId, harnessId: "opencode", state: "running", createdAt: "", updatedAt: "" });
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
