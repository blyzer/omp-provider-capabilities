/**
 * @deprecated Migration shim only.
 * Prefer OMPv1 native Antigravity, or `@omp-provider-capabilities/google-adk` for ADK.
 */
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import { AntigravityAdapter, createAntigravityAdapter } from "./antigravity";

export { AntigravityAdapter, createAntigravityAdapter };

export default function antigravityExtension(pi: ExtensionAPI) {
	pi.on("session_start", async (_event, _ctx: ExtensionContext) => {
		pi.logger.warn(
			"@omp-provider-capabilities/antigravity is deprecated. " +
				"Antigravity CLI is OMPv1-native; for Google ADK install " +
				"@omp-provider-capabilities/google-adk.",
		);
	});
}
