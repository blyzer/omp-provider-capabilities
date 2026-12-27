/**
 * The language of what these packages show to people: tool names, short status
 * messages and notices. The model also reads the status messages, as tool
 * results. Tool descriptions, batch results and other errors stay in English.
 */
import { readConfigNamespace } from "./config-file.js";
import { MESSAGES, type MessageKey } from "./messages.js";

export type { MessageKey } from "./messages.js";

/** `pt_BR.UTF-8` and `pt-BR` are both `pt-br`. */
const normalize = (tag: string) => tag.trim().toLowerCase().replace(/[.@].*$/, "").replace(/_/g, "-");

/** The language of the terminal. Bun only knows the system's own setting on Windows. */
function systemLanguage(): string {
	const { LC_ALL, LC_MESSAGES, LANG } = process.env;
	return LC_ALL || LC_MESSAGES || LANG || Intl.DateTimeFormat().resolvedOptions().locale;
}

/**
 * The language set in `ompProviderCapabilities.ui.language` or in
 * `OMP_PROVIDER_CAPABILITIES_UI_LANGUAGE`, as a lowercase tag such as `pt-br`.
 * `auto` stands for the terminal's. English when nothing is set.
 */
export function getUiLanguage(): string {
	const ui = readConfigNamespace().ui as { language?: unknown } | undefined;
	const chosen = process.env.OMP_PROVIDER_CAPABILITIES_UI_LANGUAGE || ui?.language;
	if (typeof chosen !== "string" || !chosen.trim()) return "en";
	return normalize(normalize(chosen) === "auto" ? systemLanguage() : chosen);
}

/** The entry for the user's language: `es-do` uses `es` without one of its own. Undefined when there is neither. */
export function pickLanguage<T>(entries: Record<string, T>, language = getUiLanguage()): T | undefined {
	const tag = [language, language.split("-")[0]].find((candidate) => Object.hasOwn(entries, candidate));
	return tag === undefined ? undefined : entries[tag];
}

/** A message in the user's language, or in English when it is not translated. */
export function t(key: MessageKey, values: Record<string, string> = {}): string {
	const text = pickLanguage(MESSAGES)?.[key] ?? MESSAGES.en[key];
	return text.replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder);
}
