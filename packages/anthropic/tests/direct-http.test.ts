/**
 * Unit tests for Anthropic direct-HTTP maker server tools.
 * No live API calls — payload / beta header construction only.
 */

import { describe, expect, test } from "bun:test";
import {
	DEFAULT_DIRECT_HTTP_CONFIG,
	buildAdvisorToolDefinition,
	buildBetaHeader,
	buildToolSearchDefinition,
	validateFeatureCompatibility,
	type DirectHttpFeaturesConfig,
} from "../src/direct-http.js";

describe("Anthropic direct-http Advisor Tool", () => {
	test("buildAdvisorToolDefinition emits advisor_20260301 when enabled", () => {
		const def = buildAdvisorToolDefinition({
			enabled: true,
			betaHeader: "advisor-tool-2026-03-01",
			advisorModel: "claude-opus-4-20250514",
			maxUses: 3,
		});
		expect(def).toEqual({
			type: "advisor_20260301",
			name: "advisor",
			model: "claude-opus-4-20250514",
			max_uses: 3,
		});
	});

	test("buildAdvisorToolDefinition returns undefined when disabled", () => {
		expect(
			buildAdvisorToolDefinition({
				enabled: false,
				betaHeader: "advisor-tool-2026-03-01",
				advisorModel: "claude-opus-4-20250514",
			}),
		).toBeUndefined();
	});

	test("buildBetaHeader includes advisor beta when enabled", () => {
		const config: DirectHttpFeaturesConfig = {
			...DEFAULT_DIRECT_HTTP_CONFIG,
			advisor: { ...DEFAULT_DIRECT_HTTP_CONFIG.advisor, enabled: true },
		};
		expect(buildBetaHeader(config)).toBe("advisor-tool-2026-03-01");
	});

	test("buildBetaHeader joins multiple enabled betas", () => {
		const config: DirectHttpFeaturesConfig = {
			advisor: { ...DEFAULT_DIRECT_HTTP_CONFIG.advisor, enabled: true },
			toolSearch: { ...DEFAULT_DIRECT_HTTP_CONFIG.toolSearch, enabled: true },
			programmaticTools: { ...DEFAULT_DIRECT_HTTP_CONFIG.programmaticTools, enabled: true },
		};
		expect(buildBetaHeader(config)).toBe(
			"advisor-tool-2026-03-01,tool-search-tool-2025-11-19,programmatic-tool-use-2025-04-09",
		);
	});

	test("buildToolSearchDefinition emits regex tool search type", () => {
		expect(
			buildToolSearchDefinition({
				enabled: true,
				betaHeader: "tool-search-tool-2025-11-19",
			}),
		).toEqual({
			type: "tool_search_tool_regex_20251119",
			name: "tool_search_tool_regex",
		});
	});

	test("validateFeatureCompatibility warns without advisor model", () => {
		const warnings = validateFeatureCompatibility(
			{
				...DEFAULT_DIRECT_HTTP_CONFIG,
				advisor: {
					enabled: true,
					betaHeader: "advisor-tool-2026-03-01",
					advisorModel: "",
				},
			},
			"claude-sonnet-4-20250514",
		);
		expect(warnings.some((w) => w.includes("Advisor Tool"))).toBe(true);
	});

	test("defaults keep maker features disabled", () => {
		expect(DEFAULT_DIRECT_HTTP_CONFIG.advisor.enabled).toBe(false);
		expect(DEFAULT_DIRECT_HTTP_CONFIG.toolSearch.enabled).toBe(false);
		expect(DEFAULT_DIRECT_HTTP_CONFIG.programmaticTools.enabled).toBe(false);
		expect(DEFAULT_DIRECT_HTTP_CONFIG.advisor.betaHeader).toBe("advisor-tool-2026-03-01");
	});
});
