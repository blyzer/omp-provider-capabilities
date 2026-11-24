/**
 * @omp-provider-capabilities/antigravity
 *
 * Google Antigravity harness adapter using @google/adk.
 * Registers OMP tools for spawning and managing Antigravity sessions.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { AntigravityAdapter, createAntigravityAdapter } from "./antigravity";

export { AntigravityAdapter, createAntigravityAdapter };

let adapter: AntigravityAdapter | null = null;

export default function antigravityExtension(pi: ExtensionAPI) {
  pi.on("session_start", async (_event, _ctx: ExtensionContext) => {
    pi.logger.debug("Google Antigravity harness extension loaded");
    adapter = createAntigravityAdapter();
  });

  pi.registerTool({
    name: "antigravity_spawn",
    label: "Google Antigravity Spawn",
    description: "Start an Antigravity session to execute a coding task.",
    parameters: pi.zod.object({
      task: pi.zod.string().describe("The coding task or prompt"),
      workspacePath: pi.zod.string().optional().describe("Workspace directory"),
    }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) {
        return { content: [{ type: "text", text: "Antigravity adapter not initialized." }], isError: true };
      }
      const p = params as { task: string; workspacePath?: string };
      try {
        const session = await adapter.start({ task: p.task, workspacePath: p.workspacePath });
        return { content: [{ type: "text", text: `Antigravity session started: ${session.id}` }], details: { sessionId: session.id } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `Failed to start Antigravity: ${msg}` }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "antigravity_status",
    label: "Google Antigravity Status",
    description: "Get the status of an Antigravity session.",
    parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) return { content: [{ type: "text", text: "Antigravity adapter not initialized." }], isError: true };
      const p = params as { sessionId: string };
      try {
        const status = await adapter.status({ id: p.sessionId, harnessId: "antigravity", state: "created", createdAt: "", updatedAt: "" });
        return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }], details: { status } };
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `Status failed: ${msg}` }], isError: true };
      }
    },
  });

  pi.registerTool({
    name: "antigravity_cancel",
    label: "Google Antigravity Cancel",
    description: "Cancel a running Antigravity session.",
    parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
    async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
      if (!adapter) return { content: [{ type: "text", text: "Antigravity adapter not initialized." }], isError: true };
      const p = params as { sessionId: string };
      try {
        await adapter.cancel({ id: p.sessionId, harnessId: "antigravity", state: "running", createdAt: "", updatedAt: "" });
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
