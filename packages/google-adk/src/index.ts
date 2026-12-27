/**
 * @omp-provider-capabilities/google-adk
 *
 * Google Agent Development Kit harness using @google/adk.
 * Registers OMP tools to ask a Gemini model through ADK and read its answer.
 * Antigravity CLI remains OMPv1-native — do not use this package for Antigravity.
 */
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { isPluginSettingEnabled, type MessageKey, t } from "@omp-provider-capabilities/harness";
import { createGoogleAdkAdapter, GoogleAdkAdapter } from "./google-adk";

export { createGoogleAdkAdapter, GoogleAdkAdapter };
export type { GoogleAdkStatus } from "./google-adk";

export default function googleAdkExtension(pi: ExtensionAPI) {
	if (!isPluginSettingEnabled("google-adk", "googleAdk.enabled", "harness")) return;
	let adapter: GoogleAdkAdapter | undefined;

	pi.on("session_start", async () => {
		await adapter?.dispose();
		adapter = createGoogleAdkAdapter();
		adapter.initialize();
	});

	pi.on("session_shutdown", async () => {
		await adapter?.dispose();
		adapter = undefined;
	});

	/** Run a tool body, and turn a failure into a tool error. */
	const withAdapter = async (failure: MessageKey, body: (adapter: GoogleAdkAdapter) => Promise<{ text: string; details?: object }>) => {
		try {
			if (!adapter) throw new Error("no OMP session is active");
			const { text, details } = await body(adapter);
			return { content: [{ type: "text" as const, text }], details };
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			return { content: [{ type: "text" as const, text: t(failure, { name: "Google ADK", error: reason }) }], isError: true };
		}
	};

	pi.registerTool({
		name: "google_adk_spawn",
		label: t("spawn", { name: "Google ADK" }),
		description:
			"Ask a Gemini model through the Google Agent Development Kit, in the background. The agent only sees the task text: " +
			"it cannot read files, change code or run commands. Read the answer with google_adk_status.",
		parameters: pi.zod.object({
			task: pi.zod.string().describe("The question or task, with everything the model needs to know"),
			model: pi.zod.string().optional().describe("Gemini model id"),
		}),
		async execute(_toolCallId, params) {
			return withAdapter("startFailed", async (active) => {
				const session = await active.start(params as { task: string; model?: string });
				return { text: t("started", { name: "Google ADK", id: session.id }), details: { sessionId: session.id } };
			});
		},
	});

	pi.registerTool({
		name: "google_adk_status",
		label: t("status", { name: "Google ADK" }),
		description: "Get the state of a Google ADK session, and its answer or error once it has ended.",
		parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
		async execute(_toolCallId, params) {
			return withAdapter("statusFailed", async (active) => {
				const status = await active.status({ id: (params as { sessionId: string }).sessionId });
				return { text: JSON.stringify(status, null, 2), details: { status } };
			});
		},
	});

	pi.registerTool({
		name: "google_adk_cancel",
		label: t("cancel", { name: "Google ADK" }),
		description: "Cancel a running Google ADK session.",
		parameters: pi.zod.object({ sessionId: pi.zod.string().describe("Session ID") }),
		async execute(_toolCallId, params) {
			return withAdapter("cancelFailed", async (active) => {
				const { sessionId } = params as { sessionId: string };
				await active.cancel({ id: sessionId });
				return { text: t("cancelled", { id: sessionId }) };
			});
		},
	});
}
