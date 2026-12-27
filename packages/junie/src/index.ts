/**
 * JetBrains Junie provider capabilities.
 *
 * Junie is a BYOK (Bring Your Own Key) coding agent by JetBrains.
 * It doesn't have its own batch API or server-side tools, but provides:
 *
 * - **Mellum models**: Open-source models (Mellum1 4B, Mellum2 12B MoE)
 *   that can be self-hosted via Ollama, vLLM, or Hugging Face.
 * - **MCP integration**: Full MCP client support for external tools.
 * - **IDE debugger tools**: Debugger MCP toolset for agentic debugging.
 * - **ACP protocol**: Co-lead maintainer of Agent Client Protocol.
 * - **BYOK support**: Works with Anthropic, OpenAI, Google, xAI, OpenRouter,
 *   GitHub Copilot, or custom endpoints (LiteLLM, Ollama, LM Studio).
 *
 * This package provides the capability metadata and integration points
 * for Junie-specific features within the OMP provider capabilities ecosystem.
 */
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { t } from "@omp-provider-capabilities/core";

/**
 * OMPv1 extension entry — registers lifecycle hooks and exposes Junie
 * capability metadata via `junie_capabilities`.
 */
export default function junieExtension(pi: ExtensionAPI) {
	pi.on("session_start", async () => {
		pi.logger.debug("Junie provider extension loaded");
	});

	pi.registerTool({
		name: "junie_capabilities",
		label: t("capabilities", { name: "Junie" }),
		description: "Return Junie provider capability metadata (BYOK, Mellum, MCP, ACP).",
		parameters: pi.zod.object({}),
		async execute() {
			const caps = getJunieCapabilities();
			return {
				content: [{ type: "text", text: JSON.stringify(caps, null, 2) }],
				details: { capabilities: caps },
			};
		},
	});

	pi.on("session_shutdown", async () => {
		// no-op
	});
}

/**
 * Junie provider identifier.
 */
export const JUNIE_PROVIDER_ID = "junie" as const;

/**
 * Mellum model identifiers available through Junie.
 */
export const MELLUM_MODELS = [
	"mellum-4b-base",
	"mellum-4b-dpo-all",
	"mellum2-12b",
	"mellum2.1-12b-thinking",
] as const;

/**
 * Junie-specific capabilities.
 */
export interface JunieCapabilities {
	/** Whether batch API is available. */
	batchApi: boolean;
	/** Whether server-side tools are available. */
	serverSideTools: boolean;
	/** Whether prompt caching is available. */
	promptCaching: boolean;
	/** Whether context compaction is available. */
	contextCompaction: boolean;
	/** Whether agent SDK is available. */
	agentSdk: boolean;
	/** Whether MCP server integration is available. */
	mcpIntegration: boolean;
	/** Whether IDE debugger tools are available. */
	debuggerTools: boolean;
	/** Whether ACP protocol is supported. */
	acpSupport: boolean;
	/** Whether BYOK (Bring Your Own Key) is supported. */
	byokSupport: boolean;
	/** List of BYOK providers supported. */
	byokProviders: string[];
	/** Whether Mellum models can be self-hosted. */
	mellumSelfHosted: boolean;
}

/**
 * Returns the capabilities of the Junie provider.
 */
export function getJunieCapabilities(): JunieCapabilities {
	return {
		// Standard provider capabilities
		batchApi: false,
		serverSideTools: false,
		promptCaching: false,
		contextCompaction: false,
		agentSdk: false,

		// Junie-specific capabilities
		mcpIntegration: true,
		debuggerTools: true,
		acpSupport: true,
		byokSupport: true,
		byokProviders: [
			"anthropic",
			"openai",
			"google",
			"xai",
			"openrouter",
			"github-copilot",
			"liteLLM",
			"ollama",
			"lm-studio",
		],
		mellumSelfHosted: true,
	};
}

/**
 * Check if a model is a Mellum model.
 */
export function isMellumModel(modelId: string): boolean {
	return modelId.toLowerCase().includes("mellum");
}

/**
 * Get the recommended self-hosting configuration for a Mellum model.
 */
export function getMellumHostingConfig(
	modelId: string,
): {
	ollamaCommand?: string;
	vllmCommand?: string;
	huggingFaceRepo?: string;
	contextWindow: number;
	vramRequired: string;
} | null {
	const lower = modelId.toLowerCase();

	if (lower.includes("mellum2")) {
		return {
			ollamaCommand: "ollama run hf.co/JetBrains/Mellum2.1-12B-A2.5B-Thinking-GGUF:Q4_K_M",
			vllmCommand: "vllm serve JetBrains/Mellum2-12B --tensor-parallel-size 1",
			huggingFaceRepo: "JetBrains/Mellum2-12B",
			contextWindow: 131072,
			vramRequired: "24GB",
		};
	}

	if (lower.includes("mellum-4b")) {
		return {
			ollamaCommand: "ollama pull JetBrains/Mellum-4b-base",
			vllmCommand: "vllm serve JetBrains/Mellum-4b-dpo-all",
			huggingFaceRepo: "JetBrains/Mellum-4b-dpo-all",
			contextWindow: 8192,
			vramRequired: "8GB",
		};
	}

	return null;
}

/**
 * Junie authentication methods.
 */
export type JunieAuthMethod =
	| "jetbrains-account"
	| "junie-api-key"
	| "byok";

/**
 * Get the authentication URL for Junie CLI.
 */
export function getJunieAuthUrl(method: JunieAuthMethod): string {
	switch (method) {
		case "jetbrains-account":
			return "https://account.jetbrains.com";
		case "junie-api-key":
			return "https://junie.jetbrains.com/cli";
		case "byok":
			return ""; // BYOK uses provider-specific auth
	}
}

/**
 * Environment variables used by Junie.
 */
export const JUNIE_ENV_VARS = {
	/** API key for usage-based billing. */
	apiKey: "JUNIE_API_KEY",
	/** Custom cache directory. */
	cacheDir: "JUNIE_CACHE_DIR",
	/** Model to use. */
	model: "JUNIE_MODEL",
	/** Effort level. */
	effort: "JUNIE_EFFORT",
	/** Trust project without prompting. */
	trustProject: "JUNIE_TRUST_PROJECT",
	/** Log prompt usage. */
	logPromptUsage: "JUNIE_LOG_PROMPT_USAGE",
} as const;
export { JunieAgentSDK } from './agent-sdk';
