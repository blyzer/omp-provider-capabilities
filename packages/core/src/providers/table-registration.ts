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

export function createTableRegistrar(
	_pi: { registerProvider(name: string, config: ProviderConfig): void; unregisterProvider(name: string): void },
	_rows: readonly ProviderRow[],
	_host: RegistrarHost,
): TableRegistrar {
	throw new Error("not implemented");
}
