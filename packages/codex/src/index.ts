/**
 * @omp-provider-capabilities/codex
 *
 * OpenAI Codex harness adapter using @openai/codex-sdk.
 * Registers OMP tools for spawning and managing Codex sessions.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { isPluginSettingEnabled, t } from "@omp-provider-capabilities/harness";
import { CodexAdapter, createCodexAdapter } from "./codex";

export { CodexAdapter, createCodexAdapter };

let adapter: CodexAdapter | null = null;

export default function codexExtension(pi: ExtensionAPI) {
	// Read once: a change takes effect the next time OMP starts.
	if (!isPluginSettingEnabled("codex", "codex.enabled", "harness")) return;

	pi.on("session_start", async (_event, _ctx: ExtensionContext) => {
		pi.logger.debug("OpenAI Codex harness extension loaded");
		adapter = createCodexAdapter();
		adapter.initialize(process.env.OPENAI_API_KEY || process.env.CODEX_API_KEY);
	});

	pi.registerTool({
		name: "codex_spawn",
		label: t("spawn", { name: "OpenAI Codex" }),
		description: "Start a Codex session (via @openai/codex-sdk) to execute a coding task.",
		parameters: pi.zod.object({
			task: pi.zod.string().describe("The coding task or prompt"),
			workspacePath: pi.zod.string().optional().describe("Workspace directory"),
			model: pi.zod.string().optional().describe("Codex model id"),
		}),
		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			if (!adapter) {
				return { content: [{ type: "text", text: t("notReady", { name: "Codex" }) }], isError: true };
			}
			const p = params as { task: string; workspacePath?: string; model?: string };
			try {
				const session = await adapter.start({
					task: p.task,
					workspacePath: p.workspacePath,
					model: p.model,
				});
				return {
					content: [{ type: "text", text: t("started", { name: "Codex", id: session.id }) }],
					details: { sessionId: session.id },
				};
			} catch (error) {
				const msg = error instanceof Error ? error.message : String(error);
				return { content: [{ type: "text", text: t("startFailed", { name: "Codex", error: msg }) }], isError: true };
			}
		},
	});

	pi.registerTool({
		name: "codex_status",
		label: t("status", { name: "OpenAI Codex" }),
		description: "Get the status of a Codex session. Once it has ended, output holds the answer or error says what went wrong.",
		parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			if (!adapter) return { content: [{ type: "text", text: t("notReady", { name: "Codex" }) }], isError: true };
			const p = params as { sessionId: string };
			try {
				const status = await adapter.status({
					id: p.sessionId,
					harnessId: "codex",
					state: "created",
					createdAt: "",
					updatedAt: "",
				});
				return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }], details: { status } };
			} catch (error) {
				const msg = error instanceof Error ? error.message : String(error);
				return { content: [{ type: "text", text: t("statusFailed", { error: msg }) }], isError: true };
			}
		},
	});

	pi.registerTool({
		name: "codex_cancel",
		label: t("cancel", { name: "OpenAI Codex" }),
		description: "Cancel a running Codex session.",
		parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			if (!adapter) return { content: [{ type: "text", text: t("notReady", { name: "Codex" }) }], isError: true };
			const p = params as { sessionId: string };
			try {
				await adapter.cancel({
					id: p.sessionId,
					harnessId: "codex",
					state: "running",
					createdAt: "",
					updatedAt: "",
				});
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
