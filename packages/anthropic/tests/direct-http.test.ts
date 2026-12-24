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
	buildTools,
	defaultAdvisorModel,
	splitSystemMessages,
	validateFeatureCompatibility,
	type DirectHttpFeaturesConfig,
} from "../src/direct-http.js";
import { parseBatchResults } from "../src/batch-client.js";

const customTool = {
	name: "query_db",
	description: "Run a query",
	input_schema: { type: "object", properties: { sql: { type: "string" } } },
};

describe("Anthropic direct-http Advisor Tool", () => {
	test("buildAdvisorToolDefinition emits advisor_20260301 when enabled", () => {
		const def = buildAdvisorToolDefinition({
			enabled: true,
			betaHeader: "advisor-tool-2026-03-01",
			advisorModel: "claude-opus-5-6",
			maxUses: 3,
		});
		expect(def).toEqual({
			type: "advisor_20260301",
			name: "advisor",
			model: "claude-opus-5-6",
			max_uses: 3,
		});
	});

	test("buildAdvisorToolDefinition returns undefined when disabled", () => {
		expect(
			buildAdvisorToolDefinition({
				enabled: false,
				betaHeader: "advisor-tool-2026-03-01",
				advisorModel: "claude-opus-5-6",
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

	test("buildBetaHeader is empty for generally available features", () => {
		expect(
			buildBetaHeader({
				...DEFAULT_DIRECT_HTTP_CONFIG,
				toolSearch: { enabled: true },
				programmaticTools: { enabled: true },
			}),
		).toBeUndefined();
	});

	test("tool search defers caller tools but not the search tool", () => {
		expect(
			buildTools({ ...DEFAULT_DIRECT_HTTP_CONFIG, toolSearch: { enabled: true } }, [customTool]),
		).toEqual([
			{ type: "tool_search_tool_regex_20251119", name: "tool_search_tool_regex" },
			{ ...customTool, defer_loading: true },
		]);
	});

	test("programmatic calling adds code execution and restricts callers", () => {
		expect(
			buildTools({ ...DEFAULT_DIRECT_HTTP_CONFIG, programmaticTools: { enabled: true } }, [customTool]),
		).toEqual([
			{ type: "code_execution_20260120", name: "code_execution" },
			{ ...customTool, allowed_callers: ["code_execution_20260120"] },
		]);
	});

	test("default advisor is valid for the executor", () => {
		expect(defaultAdvisorModel("claude-sonnet-5-6")).toBe("claude-opus-5-6");
		expect(defaultAdvisorModel("claude-fable-5")).toBe("claude-opus-5-6");
		expect(defaultAdvisorModel("claude-fable-5-2")).toBe("claude-fable-5-2");
		expect(defaultAdvisorModel("claude-mythos-5-1")).toBe("claude-fable-5-2");
	});

	test("splitSystemMessages hoists system prompts", () => {
		expect(
			splitSystemMessages([
				{ role: "system", content: "Be brief." },
				{ role: "user", content: "hi" },
			]),
		).toEqual({ system: "Be brief.", messages: [{ role: "user", content: "hi" }] });
		expect(splitSystemMessages([{ role: "user", content: "hi" }])).toEqual({
			messages: [{ role: "user", content: "hi" }],
		});
	});

	test("parseBatchResults reads JSONL successes and errors", () => {
		const body = [
			{ custom_id: "a", result: { type: "succeeded", message: { usage: { input_tokens: 1, output_tokens: 2 } } } },
			{ custom_id: "b", result: { type: "errored", error: { error: { message: "bad" } } } },
			{ custom_id: "c", result: { type: "expired" } },
		]
			.map((line) => JSON.stringify(line))
			.join("\n");
		const results = parseBatchResults(`${body}\n`);
		expect(results.map((r) => [r.requestId, r.success, r.error])).toEqual([
			["a", true, undefined],
			["b", false, "bad"],
			["c", false, "Request expired"],
		]);
		expect(results[0].usage).toEqual({ inputTokens: 1, outputTokens: 2 });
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
			"claude-sonnet-5-6",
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
