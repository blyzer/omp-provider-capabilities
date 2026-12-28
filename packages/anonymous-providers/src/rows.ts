/**
 * Anonymous provider rows. The verification notes are in the repository's docs/research.
 *
 * Every row is registered through OMPv1's `registerProvider` by the table
 * registrar in core. Nothing here is a proxy or a second credential store: the
 * keys are public placeholders, never a secret.
 */
import type { ProviderModelConfig } from "@oh-my-pi/pi-coding-agent";
import type { ProviderRow } from "@omp-provider-capabilities/core";

export { parseExistingProviders } from "./existing";

/** A row plus the key its opt-in setting lives under: `anonymous.<settingKey>.enabled`. */
export type AnonymousRow = ProviderRow & { settingKey: string };

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null;

const ZERO_COST = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };

/** The model's modalities when it takes text, perhaps with images, and gives only text out. Else undefined. */
function textModalities(entry: Json): ("text" | "image")[] | undefined {
	const arch = entry.architecture;
	if (!isObject(arch)) return undefined;
	const out = arch.output_modalities;
	if (!Array.isArray(out) || out.length !== 1 || out[0] !== "text") return undefined;
	const input = Array.isArray(arch.input_modalities) ? arch.input_modalities : ["text"];
	if (!input.includes("text")) return undefined;
	return input.includes("image") ? ["text", "image"] : ["text"];
}

const isLimit = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) > 0;

/** Limits from an OpenRouter-style listing entry. Missing or impossible limits are not repaired. */
function limits(entry: Json): { contextWindow: number; maxTokens: number } | undefined {
	const top = isObject(entry.top_provider) ? entry.top_provider : {};
	const contextWindow = typeof entry.context_length === "number" ? entry.context_length : top.context_length;
	const maxTokens = top.max_completion_tokens;
	if (!isLimit(contextWindow) || !isLimit(maxTokens) || maxTokens > contextWindow) return undefined;
	return { contextWindow, maxTokens };
}

function advertisesReasoning(entry: Json): boolean {
	const params = entry.supported_parameters;
	return Array.isArray(params) && (params.includes("reasoning") || params.includes("include_reasoning"));
}

function textModel(entry: unknown, label: (entry: Json) => string): ProviderModelConfig | undefined {
	if (!isObject(entry) || typeof entry.id !== "string" || !entry.id) return undefined;
	const input = textModalities(entry);
	const bounds = limits(entry);
	if (!input || !bounds) return undefined;
	const name = typeof entry.name === "string" && entry.name ? entry.name : entry.id;
	return {
		id: entry.id,
		name: `${name} (${label(entry)})`,
		reasoning: advertisesReasoning(entry),
		input,
		cost: ZERO_COST,
		...bounds,
	};
}

/**
 * Kilo Gateway free models. Verified 2026-11-28: they answer with no credential or
 * `Bearer anonymous`, and paid ids return 401, so nothing falls back to paid.
 * The free roster rotates within hours, so it is discovered live and filtered on the
 * listing's own `isFree`, never on price and never assumed.
 */
export const KILO_ROW: AnonymousRow = {
	id: "kilo-anon",
	settingKey: "kilo",
	displayName: "Kilo free models (anonymous)",
	baseUrl: "https://api.kilo.ai/api/gateway",
	api: "openai-completions",
	apiKey: "anonymous",
	weakerPrivacy: true,
	optIn: {
		notice:
			"Kilo free models (anonymous): Kilo logs requests and may use them to train models (its model list flags " +
			"mayTrainOnYourPrompts), and anonymous use is rate-limited per IP address. Nothing paid " +
			"is ever used: paid models require signing in. Do not send confidential code. Turn it off with " +
			"anonymous.kilo.enabled=false.",
	},
	discovery: {
		path: "/models",
		sendAuthorization: true,
		select(entry) {
			if (!isObject(entry) || entry.isFree !== true) return undefined;
			return textModel(entry, (e) => (e.mayTrainOnYourPrompts === true ? "free, may train on prompts" : "free"));
		},
	},
};

/** OMP's own prompt and tools need about this much room, so smaller models cannot answer. */
const MIN_CONTEXT = 16_000;

/**
 * AI Horde, OpenAI-compatible interface. Verified 2026-11-28 with the documented public
 * sentinel `0000000000` (a wrong key returns 401). Prompts go to volunteer workers.
 * Only text-output models are kept: the host's catalogue also lists image checkpoints.
 */
export const AIHORDE_ROW: AnonymousRow = {
	id: "aihorde-anon",
	settingKey: "aihorde",
	displayName: "AI Horde (anonymous)",
	baseUrl: "https://oai.aihorde.net/v1",
	api: "openai-completions",
	apiKey: "0000000000",
	weakerPrivacy: true,
	optIn: {
		notice:
			"AI Horde (anonymous): your prompts are processed by volunteer community workers and, per AI Horde's " +
			"privacy document, prompts and your IP address are collected. Anonymous requests have the lowest priority " +
			"and may wait in a queue. Do not send confidential code. Turn it off with anonymous.aihorde.enabled=false.",
	},
	discovery: {
		path: "/models",
		sendAuthorization: true,
		select(entry) {
			const model = textModel(entry, () => "community worker");
			return model && (model.contextWindow ?? 0) >= MIN_CONTEXT ? model : undefined;
		},
	},
};

/**
 * LLM7. Two `turbo` models answered anonymously on 2026-11-28, but no official text on the
 * anonymous tier's policy, privacy or third-party-client terms could be retrieved. Blocked
 * until that is read; it lists no model meanwhile.
 */
export const LLM7_ROW: AnonymousRow = {
	id: "llm7-anon",
	settingKey: "llm7",
	displayName: "LLM7 (anonymous)",
	baseUrl: "https://api.llm7.io/v1",
	api: "openai-completions",
	apiKey: "unused",
	weakerPrivacy: true,
	blocked: "anonymous-tier policy, privacy and third-party-client terms are unverified",
	optIn: {
		notice:
			"LLM7 (anonymous): its anonymous tier is IP rate-limited and its privacy and third-party-client terms " +
			"have not been verified. Turn it off with anonymous.llm7.enabled=false.",
	},
	discovery: { path: "/models", select: () => undefined },
};

export const ANONYMOUS_ROWS: readonly AnonymousRow[] = [KILO_ROW, AIHORDE_ROW, LLM7_ROW];

/** The opt-in: only an explicit boolean `true` at `anonymous.<settingKey>.enabled` turns a row on. */
export function isRowEnabled(settings: unknown, settingKey: string): boolean {
	if (!isObject(settings) || !isObject(settings.anonymous)) return false;
	const entry = settings.anonymous[settingKey];
	return isObject(entry) && entry.enabled === true;
}
