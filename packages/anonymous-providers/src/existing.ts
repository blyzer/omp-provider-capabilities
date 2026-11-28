/**
 * The names, base URLs and `api` of the providers in a `models.yml`, so the registrar can
 * avoid a name collision or a second registration of the same connection. It reads
 * nothing else: no key, no header and no credential field leaves this function.
 */
import type { ExistingProvider } from "@omp-provider-capabilities/core";

type Yaml = { parse(text: string): unknown };

export function parseExistingProviders(text: string): ExistingProvider[] {
	const yaml = (globalThis as { Bun?: { YAML?: Yaml } }).Bun?.YAML;
	if (!yaml || !text.trim()) return [];
	let parsed: unknown;
	try {
		parsed = yaml.parse(text);
	} catch {
		return [];
	}
	const providers = (parsed as { providers?: unknown } | null)?.providers;
	if (typeof providers !== "object" || providers === null) return [];
	return Object.entries(providers as Record<string, unknown>).map(([name, value]) => {
		const config = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
		return {
			name,
			baseUrl: typeof config.baseUrl === "string" ? config.baseUrl : undefined,
			api: typeof config.api === "string" ? config.api : undefined,
		};
	});
}
