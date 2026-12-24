/**
 * Direct HTTP scripting for Anthropic provider-native server features.
 *
 * These run on Anthropic’s infrastructure. Only the Advisor Tool still needs a
 * beta header; Tool Search and Programmatic Tool Calling are generally available. They are not OMPv1 product duplicates:
 *
 * - Advisor Tool (`advisor_20260301`) — maker server tool (executor↔advisor)
 * - Tool Search — server-side tool discovery
 * - Programmatic Tool Calling — Claude calls your tools from code execution
 *
 * Distinct from OMPv1 Advisor/Watchdog (`packages/coding-agent/src/advisor/`),
 * which is a session-level review agent, not the Anthropic Messages Advisor Tool.
 */

export interface DirectHttpConfig {
	/** Base URL for Anthropic API */
	baseUrl: string;
	/** API key source — resolved at call time, never stored */
	apiKeySource: "environment" | "omp";
	/** Environment variable name if using environment source */
	envVar?: string;
}

export interface AdvisorToolConfig {
	/** Enable Anthropic Advisor Tool (maker server tool) */
	enabled: boolean;
	/** Beta header value */
	betaHeader: string;
	/** Advisor model id (consulted mid-turn) */
	advisorModel: string;
	/** Max advisor uses per turn */
	maxUses?: number;
}

export interface ToolSearchConfig {
	/** Enable Tool Search */
	enabled: boolean;
}

export interface ProgrammaticToolConfig {
	/** Enable Programmatic Tool Calling */
	enabled: boolean;
}

export interface DirectHttpFeaturesConfig {
	advisor: AdvisorToolConfig;
	toolSearch: ToolSearchConfig;
	programmaticTools: ProgrammaticToolConfig;
}

/** Custom (client) tool definition passed through to the Messages API. */
export interface AnthropicCustomTool {
	name: string;
	description?: string;
	input_schema: Record<string, unknown>;
}

/** Message content: plain text, or content blocks such as `tool_use`/`tool_result`. */
export type AnthropicMessageContent = string | Array<Record<string, unknown>>;

export interface AnthropicMessage {
	role: string;
	content: AnthropicMessageContent;
}

/** Code execution version that supports programmatic tool calling. */
const CODE_EXECUTION_TYPE = "code_execution_20260120";

/**
 * Thinking is always on for current Claude models and counts against
 * max_tokens, so small caps cut the answer off.
 */
export const DEFAULT_MAX_TOKENS = 16000;

/** Default configuration for direct HTTP features (maker-documented betas). */
export const DEFAULT_DIRECT_HTTP_CONFIG: DirectHttpFeaturesConfig = {
	advisor: {
		enabled: false,
		betaHeader: "advisor-tool-2026-03-01",
		advisorModel: "claude-opus-5-6",
	},
	toolSearch: {
		enabled: false,
	},
	programmaticTools: {
		enabled: false,
	},
};

/**
 * Default advisor for an executor. The advisor must be at least as capable as
 * the executor: Fable/Mythos 5.1 and 5.2 reject Opus advisors.
 */
export function defaultAdvisorModel(executor: string): string {
	return /(fable|mythos)-5-[12]\b/.test(executor)
		? "claude-fable-5-2"
		: DEFAULT_DIRECT_HTTP_CONFIG.advisor.advisorModel;
}

/**
 * Move system messages to the top-level `system` field. The Messages API does
 * not accept `role: "system"` as the first entry of `messages`.
 */
export function splitSystemMessages(messages: AnthropicMessage[]): {
	system?: string;
	messages: AnthropicMessage[];
} {
	const system = messages
		.filter((m) => m.role === "system")
		.map((m) =>
			typeof m.content === "string" ? m.content : m.content.map((block) => String(block.text ?? "")).join("\n"),
		);
	return {
		...(system.length > 0 && { system: system.join("\n\n") }),
		messages: messages.filter((m) => m.role !== "system"),
	};
}

/**
 * Resolve the API key from the configured source.
 * Never caches or logs the actual key.
 */
export function resolveApiKey(config: DirectHttpConfig): string | null {
	if (config.apiKeySource === "environment" && config.envVar) {
		return process.env[config.envVar] || null;
	}
	return null;
}

/**
 * Build the anthropic-beta header value from enabled features.
 * Only the Advisor Tool is still in beta.
 */
export function buildBetaHeader(config: DirectHttpFeaturesConfig): string | undefined {
	return config.advisor.enabled ? config.advisor.betaHeader : undefined;
}

/** Anthropic Advisor Tool definition (Messages API server tool). */
export function buildAdvisorToolDefinition(config: AdvisorToolConfig) {
	if (!config.enabled) return undefined;

	const tool: Record<string, unknown> = {
		type: "advisor_20260301",
		name: "advisor",
		model: config.advisorModel,
	};
	if (config.maxUses !== undefined) {
		tool.max_uses = config.maxUses;
	}
	return tool;
}

/**
 * Build the Tool Search tool definition.
 * Prefer the dated regex variant; callers may swap via config later.
 */
export function buildToolSearchDefinition(config: ToolSearchConfig) {
	if (!config.enabled) return undefined;

	return {
		type: "tool_search_tool_regex_20251119" as const,
		name: "tool_search_tool_regex",
	};
}

/**
 * Build the full `tools` array: enabled server tools plus the caller's tools.
 *
 * Caller tools are deferred for Tool Search (the search tool itself stays
 * loaded) and restricted to code execution for Programmatic Tool Calling.
 */
export function buildTools(
	config: DirectHttpFeaturesConfig,
	customTools: AnthropicCustomTool[] = [],
): Array<Record<string, unknown>> {
	const tools: Array<Record<string, unknown>> = [];
	const advisor = buildAdvisorToolDefinition(config.advisor);
	if (advisor) tools.push(advisor);
	const toolSearch = buildToolSearchDefinition(config.toolSearch);
	if (toolSearch) tools.push(toolSearch);
	if (config.programmaticTools.enabled) {
		tools.push({ type: CODE_EXECUTION_TYPE, name: "code_execution" });
	}
	for (const tool of customTools) {
		tools.push({
			...tool,
			...(config.toolSearch.enabled && { defer_loading: true }),
			...(config.programmaticTools.enabled && { allowed_callers: [CODE_EXECUTION_TYPE] }),
		});
	}
	return tools;
}

/**
 * Validate that the configured models are compatible with the requested features.
 * Soft guidance only — Anthropic’s catalog moves; do not hard-fail unknown ids.
 */
export function validateFeatureCompatibility(
	config: DirectHttpFeaturesConfig,
	_model: string,
): string[] {
	const warnings: string[] = [];

	if (config.advisor.enabled && !config.advisor.advisorModel) {
		warnings.push("Advisor Tool requires an advisor model id.");
	}

	return warnings;
}

/**
 * Direct HTTP client for Anthropic server features that need beta headers
 * or server-side tools outside OMP’s chat request pipeline.
 */
export class AnthropicDirectHttpClient {
	private config: DirectHttpConfig;
	private features: DirectHttpFeaturesConfig;

	constructor(config: DirectHttpConfig, features: DirectHttpFeaturesConfig) {
		this.config = config;
		this.features = features;
	}

	/**
	 * Make a direct message request with the configured server features enabled.
	 * This bypasses OMP's request pipeline and calls Anthropic directly.
	 */
	async sendMessage(
		messages: AnthropicMessage[],
		model: string,
		maxTokens: number,
		options: { tools?: AnthropicCustomTool[]; effort?: string; container?: string } = {},
	): Promise<unknown> {
		const apiKey = this.getApiKey();
		if (!apiKey) {
			throw new Error(
				"No API key available for direct HTTP call. Set ANTHROPIC_API_KEY or configure OMP credentials.",
			);
		}

		const betaHeader = buildBetaHeader(this.features);
		const headers: Record<string, string> = {
			"Content-Type": "application/json",
			"x-api-key": apiKey,
			"anthropic-version": "2023-06-01",
		};

		if (betaHeader) {
			headers["anthropic-beta"] = betaHeader;
		}

		const tools = buildTools(this.features, options.tools);

		const body: Record<string, unknown> = {
			model,
			...splitSystemMessages(messages),
			max_tokens: maxTokens,
		};
		if (options.effort) {
			body.output_config = { effort: options.effort };
		}
		if (options.container) {
			body.container = options.container;
		}
		if (tools.length > 0) {
			body.tools = tools;
		}

		const response = await fetch(`${this.config.baseUrl}/v1/messages`, {
			method: "POST",
			headers,
			body: JSON.stringify(body),
		});

		if (!response.ok) {
			const errorText = await response.text();
			throw new Error(`Anthropic direct HTTP failed: ${response.status} ${errorText}`);
		}

		return response.json();
	}

	private getApiKey(): string | null {
		if (this.config.apiKeySource === "environment" && this.config.envVar) {
			return process.env[this.config.envVar] || null;
		}
		return process.env.ANTHROPIC_API_KEY || null;
	}
}
