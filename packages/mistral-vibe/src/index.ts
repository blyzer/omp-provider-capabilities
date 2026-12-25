/**
 * @omp-provider-capabilities/mistral-vibe
 *
 * Mistral Vibe harness via maker `vibe-acp` (ACP stdio).
 * Separate from `@omp-provider-capabilities/mistral` (batch / Agents API).
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { isPluginSettingEnabled } from "@omp-provider-capabilities/harness";
import { MistralVibeAdapter, createMistralVibeAdapter } from "./mistral-vibe.js";

export { MistralVibeAdapter, createMistralVibeAdapter };

let adapter: MistralVibeAdapter | null = null;

export default function mistralVibeExtension(pi: ExtensionAPI) {
	// Read once: a change takes effect the next time OMP starts.
	if (!isPluginSettingEnabled("mistral-vibe", "mistral-vibe.enabled", "harness")) return;

	pi.on("session_start", async (_event, _ctx: ExtensionContext) => {
		pi.logger.debug("Mistral Vibe ACP harness extension loaded");
		// These tools cannot answer a permission request or send a follow-up.
		adapter = createMistralVibeAdapter({ unattended: true });
	});

	pi.registerTool({
		name: "mistral_vibe_spawn",
		label: "Mistral Vibe Spawn",
		description:
			"Start a Mistral Vibe session via vibe-acp (maker ACP agent). Requires the Vibe CLI installed and authenticated.",
		parameters: pi.zod.object({
			task: pi.zod.string().describe("The coding task or prompt"),
			workspacePath: pi.zod.string().optional().describe("Workspace directory"),
		}),
		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			if (!adapter) {
				return {
					content: [{ type: "text", text: "Mistral Vibe adapter not initialized." }],
					isError: true,
				};
			}
			const p = params as { task: string; workspacePath?: string };
			try {
				const session = await adapter.start({
					task: p.task,
					workspacePath: p.workspacePath,
				});
				return {
					content: [{ type: "text", text: `Mistral Vibe session started: ${session.id}` }],
					details: { sessionId: session.id },
				};
			} catch (error) {
				const msg = error instanceof Error ? error.message : String(error);
				return {
					content: [{ type: "text", text: `Failed to start Mistral Vibe: ${msg}` }],
					isError: true,
				};
			}
		},
	});

	pi.registerTool({
		name: "mistral_vibe_status",
		label: "Mistral Vibe Status",
		description: "Get the status of a Mistral Vibe session. Once it has ended, output holds the answer or error says what went wrong.",
		parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			if (!adapter) {
				return {
					content: [{ type: "text", text: "Mistral Vibe adapter not initialized." }],
					isError: true,
				};
			}
			const p = params as { sessionId: string };
			try {
				const status = await adapter.status({
					id: p.sessionId,
					harnessId: "mistral-vibe",
					state: "created",
					createdAt: "",
					updatedAt: "",
				});
				return {
					content: [{ type: "text", text: JSON.stringify(status, null, 2) }],
					details: { status },
				};
			} catch (error) {
				const msg = error instanceof Error ? error.message : String(error);
				return { content: [{ type: "text", text: `Status failed: ${msg}` }], isError: true };
			}
		},
	});

	pi.registerTool({
		name: "mistral_vibe_cancel",
		label: "Mistral Vibe Cancel",
		description: "Cancel a running Mistral Vibe session.",
		parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			if (!adapter) {
				return {
					content: [{ type: "text", text: "Mistral Vibe adapter not initialized." }],
					isError: true,
				};
			}
			const p = params as { sessionId: string };
			try {
				await adapter.cancel({
					id: p.sessionId,
					harnessId: "mistral-vibe",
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
