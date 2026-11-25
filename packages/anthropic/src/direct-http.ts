/**
 * Direct HTTP scripting for Anthropic provider-native server features.
 *
 * These run on Anthropic’s infrastructure (or need beta headers OMP’s chat
 * pipeline cannot yet mutate). They are not OMPv1 product duplicates:
 *
 * - Advisor Tool (`advisor_20260301`) — maker server tool (executor↔advisor)
 * - Tool Search — server-side tool discovery
 * - Programmatic Tool Calling — provider-defined tool execution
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
	/** Beta header value */
	betaHeader: string;
}

export interface ProgrammaticToolConfig {
	/** Enable Programmatic Tool Calling */
	enabled: boolean;
	/** Beta header value */
	betaHeader: string;
}

export interface DirectHttpFeaturesConfig {
	advisor: AdvisorToolConfig;
	toolSearch: ToolSearchConfig;
	programmaticTools: ProgrammaticToolConfig;
}

/** Default configuration for direct HTTP features (maker-documented betas). */
export const DEFAULT_DIRECT_HTTP_CONFIG: DirectHttpFeaturesConfig = {
	advisor: {
		enabled: false,
		betaHeader: "advisor-tool-2026-03-01",
		advisorModel: "claude-opus-4-20250514",
	},
	toolSearch: {
		enabled: false,
		betaHeader: "tool-search-tool-2025-11-19",
	},
	programmaticTools: {
		enabled: false,
		betaHeader: "programmatic-tool-use-2025-04-09",
	},
};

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
 * Build the Anthropic-beta header value from enabled features.
 * Multiple features can be comma-separated in the beta header.
 */
export function buildBetaHeader(config: DirectHttpFeaturesConfig): string | undefined {
	const headers: string[] = [];

	if (config.advisor.enabled) {
		headers.push(config.advisor.betaHeader);
	}
	if (config.toolSearch.enabled) {
		headers.push(config.toolSearch.betaHeader);
	}
	if (config.programmaticTools.enabled) {
		headers.push(config.programmaticTools.betaHeader);
	}

	return headers.length > 0 ? headers.join(",") : undefined;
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
	 * Make a direct message request with beta features enabled.
	 * This bypasses OMP's request pipeline and calls Anthropic directly.
	 */
	async sendMessage(
		messages: Array<{ role: string; content: string }>,
		model: string,
		maxTokens: number,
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

		const tools: unknown[] = [];
		const advisor = buildAdvisorToolDefinition(this.features.advisor);
		if (advisor) tools.push(advisor);
		const toolSearch = buildToolSearchDefinition(this.features.toolSearch);
		if (toolSearch) tools.push(toolSearch);

		const body: Record<string, unknown> = {
			model,
			messages,
			max_tokens: maxTokens,
		};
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
