/**
 * @omp-provider-capabilities/google-adk
 *
 * Google Agent Development Kit harness using @google/adk.
 * Registers OMP tools for spawning and managing ADK sessions.
 * Antigravity CLI remains OMPv1-native — do not use this package for Antigravity.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { GoogleAdkAdapter, createGoogleAdkAdapter } from "./google-adk";

export { GoogleAdkAdapter, createGoogleAdkAdapter };

let adapter: GoogleAdkAdapter | null = null;

export default function googleAdkExtension(pi: ExtensionAPI) {
	pi.on("session_start", async (_event, _ctx: ExtensionContext) => {
		pi.logger.debug("Google ADK harness extension loaded");
		adapter = createGoogleAdkAdapter();
		const key = process.env.GOOGLE_GENAI_API_KEY || process.env.GEMINI_API_KEY;
		adapter.initialize(key);
	});

	pi.registerTool({
		name: "google_adk_spawn",
		label: "Google ADK Spawn",
		description:
			"Start a Google ADK (Agent Development Kit) session to execute a coding task. Not Antigravity — use OMPv1 native Antigravity for that.",
		parameters: pi.zod.object({
			task: pi.zod.string().describe("The coding task or prompt"),
			workspacePath: pi.zod.string().optional().describe("Workspace directory"),
			model: pi.zod.string().optional().describe("Gemini model id"),
		}),
		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			if (!adapter) {
				return { content: [{ type: "text", text: "Google ADK adapter not initialized." }], isError: true };
			}
			const p = params as { task: string; workspacePath?: string; model?: string };
			try {
				const session = await adapter.start({
					task: p.task,
					workspacePath: p.workspacePath,
					model: p.model,
				});
				return {
					content: [{ type: "text", text: `Google ADK session started: ${session.id}` }],
					details: { sessionId: session.id },
				};
			} catch (error) {
				const msg = error instanceof Error ? error.message : String(error);
				return { content: [{ type: "text", text: `Failed to start Google ADK: ${msg}` }], isError: true };
			}
		},
	});

	pi.registerTool({
		name: "google_adk_status",
		label: "Google ADK Status",
		description: "Get the status of a Google ADK session.",
		parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			if (!adapter) {
				return { content: [{ type: "text", text: "Google ADK adapter not initialized." }], isError: true };
			}
			const p = params as { sessionId: string };
			try {
				const status = await adapter.status({
					id: p.sessionId,
					harnessId: "google-adk",
					state: "created",
					createdAt: "",
					updatedAt: "",
				});
				return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }], details: { status } };
			} catch (error) {
				const msg = error instanceof Error ? error.message : String(error);
				return { content: [{ type: "text", text: `Status failed: ${msg}` }], isError: true };
			}
		},
	});

	pi.registerTool({
		name: "google_adk_cancel",
		label: "Google ADK Cancel",
		description: "Cancel a running Google ADK session.",
		parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			if (!adapter) {
				return { content: [{ type: "text", text: "Google ADK adapter not initialized." }], isError: true };
			}
			const p = params as { sessionId: string };
			try {
				await adapter.cancel({
					id: p.sessionId,
					harnessId: "google-adk",
					state: "running",
					createdAt: "",
					updatedAt: "",
				});
				return { content: [{ type: "text", text: `Session ${p.sessionId} cancelled` }] };
			} catch (error) {
				const msg = error instanceof Error ? error.message : String(error);
				return { content: [{ type: "text", text: `Cancel failed: ${msg}` }], isError: true };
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
