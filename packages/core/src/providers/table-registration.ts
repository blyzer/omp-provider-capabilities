/**
 * Table-driven provider registration (backlog B-10).
 *
 * One factory registers N providers through OMPv1's own `registerProvider`,
 * from data rows. It adds no provider runtime, credential store or proxy.
 */
import type { ProviderConfig, ProviderModelConfig } from "@oh-my-pi/pi-coding-agent";

export type { ProviderConfig, ProviderModelConfig };

/** How a row's models are discovered from a documented listing endpoint. */
export interface RowDiscovery {
	/** Appended to `baseUrl`, for example `/models`. */
	path: string;
	/** Abort the request after this many milliseconds. Defaults to 10000. */
	timeoutMs?: number;
	/** Send `Authorization: Bearer <apiKey>` with the listing request. */
	sendAuthorization?: boolean;
	/** Map one listing entry to a model, or drop it by returning `undefined`. */
	select(entry: unknown): ProviderModelConfig | undefined;
}

export interface ProviderRow {
	/** Name the provider is registered under. Must not collide with a built-in or user provider. */
	id: string;
	displayName: string;
	baseUrl: string;
	api: string;
	/** A documented public sentinel credential or an environment variable name. Never a secret. */
	apiKey: string;
	/** Prompts leave to volunteer infrastructure or may be used for training. Requires `optIn`. */
	weakerPrivacy?: boolean;
	/** The explicit opt-in. The provider is registered only while the host reports it enabled. */
	optIn?: { notice: string };
	/** A reason this row must not be registered yet, for example an unverified policy. */
	blocked?: string;
	/** Static models. When `discovery` is also set they are fallbacks beside the live list. */
	models?: ProviderModelConfig[];
	discovery?: RowDiscovery;
}

export interface ExistingProvider {
	name: string;
	baseUrl?: string;
	api?: string;
}

export interface RegistrarHost {
	/** Whether the user enabled this row. Consulted on every sync. */
	isEnabled(row: ProviderRow): boolean;
	/** Providers that exist now, whoever registered them. Only names, base URLs and `api`. */
	existing(): readonly ExistingProvider[];
	fetch: typeof fetch;
	/** Show a visible message to the user. */
	notify(message: string): void;
}

export type RowOutcome =
	| { id: string; status: "registered" }
	| { id: string; status: "unchanged" }
	| { id: string; status: "unregistered" }
	| { id: string; status: "disabled" }
	| { id: string; status: "blocked"; reason: string }
	| { id: string; status: "invalid"; reason: string }
	| { id: string; status: "collision"; with: string }
	| { id: string; status: "duplicate"; of: string };

export interface TableRegistrar {
	sync(): RowOutcome[];
	dispose(): void;
}

const DEFAULT_DISCOVERY_TIMEOUT_MS = 10_000;
const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

/**
 * Normalized connection key: scheme and host in lower case, no default port,
 * no query or fragment, no trailing slash. Two providers with the same key and
 * the same `api` reach the same upstream.
 */
export function connectionKey(baseUrl: string | undefined, api: string | undefined): string | undefined {
	if (!baseUrl) return undefined;
	let url: URL;
	try {
		url = new URL(baseUrl);
	} catch {
		return undefined;
	}
	const path = url.pathname.replace(/\/+$/, "");
	return `${api ?? ""}|${url.protocol}//${url.host.toLowerCase()}${path}`;
}

function isLoopback(host: string): boolean {
	return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

function validate(row: ProviderRow): string | undefined {
	if (!ID_PATTERN.test(row.id)) return `id "${row.id}" must be lower-case letters, digits and hyphens`;
	let url: URL;
	try {
		url = new URL(row.baseUrl);
	} catch {
		return `baseUrl "${row.baseUrl}" is not a URL`;
	}
	if (url.protocol !== "https:" && !(url.protocol === "http:" && isLoopback(url.hostname))) {
		return `baseUrl must use https (got ${url.protocol})`;
	}
	if (row.weakerPrivacy && !row.optIn) {
		return "a weaker-privacy row needs an explicit opt-in";
	}
	if (!row.apiKey) return "apiKey must name a documented public sentinel or an environment variable";
	if (!row.models?.length && !row.discovery) return "a row needs static models or a discovery endpoint";
	return undefined;
}

async function discover(row: ProviderRow, apiKey: string | undefined, fetchImpl: typeof fetch) {
	const discovery = row.discovery!;
	const url = row.baseUrl.replace(/\/+$/, "") + discovery.path;
	const headers = new Headers({ accept: "application/json" });
	if (discovery.sendAuthorization && apiKey) headers.set("authorization", `Bearer ${apiKey}`);
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), discovery.timeoutMs ?? DEFAULT_DISCOVERY_TIMEOUT_MS);
	try {
		const response = await fetchImpl(url, { headers, signal: controller.signal });
		if (!response.ok) throw new Error(`${row.id}: model listing answered HTTP ${response.status}`);
		let body: unknown;
		try {
			body = await response.json();
		} catch {
			throw new Error(`${row.id}: model listing is not JSON`);
		}
		const entries = (body as { data?: unknown })?.data;
		if (!Array.isArray(entries)) throw new Error(`${row.id}: model listing has no "data" array`);
		return entries.map((entry) => discovery.select(entry)).filter((m): m is ProviderModelConfig => m !== undefined);
	} finally {
		clearTimeout(timer);
	}
}

function toConfig(row: ProviderRow, fetchImpl: typeof fetch): ProviderConfig {
	const config: ProviderConfig = { baseUrl: row.baseUrl, api: row.api, apiKey: row.apiKey };
	if (row.models?.length) config.models = row.models;
	if (row.discovery) {
		// No static models unless the row asks for them: a live list is authoritative,
		// and a stale static fallback would bring back ids the provider has dropped.
		config.fetchDynamicModels = (apiKey) => discover(row, apiKey, fetchImpl);
	}
	return config;
}

export function createTableRegistrar(
	pi: { registerProvider(name: string, config: ProviderConfig): void; unregisterProvider(name: string): void },
	rows: readonly ProviderRow[],
	host: RegistrarHost,
): TableRegistrar {
	/** Providers this registrar registered, so it never touches any other. */
	const owned = new Map<string, string>();
	const noticed = new Set<string>();

	const unregister = (id: string): boolean => {
		if (!owned.has(id)) return false;
		pi.unregisterProvider(id);
		owned.delete(id);
		return true;
	};

	return {
		sync() {
			const existing = host.existing();
			return rows.map((row): RowOutcome => {
				const id = row.id;
				const problem = validate(row);
				if (problem) {
					unregister(id);
					return { id, status: "invalid", reason: problem };
				}
				if (row.blocked) {
					unregister(id);
					return { id, status: "blocked", reason: row.blocked };
				}
				if (!host.isEnabled(row)) {
					return { id, status: unregister(id) ? "unregistered" : "disabled" };
				}
				const key = connectionKey(row.baseUrl, row.api);
				if (!owned.has(id)) {
					const clash = existing.find((p) => p.name === id);
					if (clash) return { id, status: "collision", with: clash.name };
					const same = existing.find((p) => key !== undefined && connectionKey(p.baseUrl, p.api) === key);
					if (same) return { id, status: "duplicate", of: same.name };
				}
				if (owned.get(id) === key) return { id, status: "unchanged" };
				pi.registerProvider(id, toConfig(row, host.fetch));
				owned.set(id, key ?? "");
				if (row.optIn && !noticed.has(id)) {
					noticed.add(id);
					host.notify(row.optIn.notice);
				}
				return { id, status: "registered" };
			});
		},
		dispose() {
			for (const id of [...owned.keys()]) unregister(id);
		},
	};
}
