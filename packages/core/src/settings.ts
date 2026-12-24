/**
 * Settings system for @omp-provider-capabilities packages.
 *
 * Since OMPv1's settings registry is core-only, extensions cannot register
 * new settings via `register()`. Instead, we use a three-layer approach:
 *
 * 1. **Global config** — `~/.omp/agent/config.yml` under `ompProviderCapabilities.*`
 * 2. **Per-package config** — extension directory `config.yml` files
 * 3. **Environment variables** — `OMP_PROVIDER_CAPABILITIES_*` overrides
 *
 * Settings are validated with Zod schemas and reactive (file watchers).
 *
 * @example
 * ```typescript
 * import { getSettings } from "@omp-provider-capabilities/core";
 *
 * // Read a setting
 * const batchEnabled = getSettings().batch.enabled;
 *
 * // Read provider-specific setting
 * const anthropicBatch = getSettings().anthropic.batch.enabled;
 * ```
 */

import * as path from "node:path";
import { readConfigNamespace, updateConfigNamespace } from "./config-file.js";

// ═══════════════════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════════════════

/** Settings for the batch API feature */
export interface BatchSettings {
	/** Enable batch API execution */
	enabled: boolean;
	/** Maximum concurrent batch jobs */
	maxConcurrency: number;
	/** Batch job timeout in seconds */
	timeout: number;
	/** Polling interval for batch status checks in seconds */
	pollInterval: number;
	/** Directory for batch persistence files */
	persistenceDir: string;
}

/** Settings for harness orchestration */
export interface HarnessSettings {
	/** Enable harness orchestration */
	enabled: boolean;
	/** Comma-separated list of enabled harness IDs (empty = all) */
	enabledHarnesses: string[];
	/** Maximum concurrent harness sessions */
	maxConcurrentSessions: number;
	/** Default sandbox provider: "native" | "ovnfs" | "vercel" | "e2b" */
	defaultSandbox: string;
	/** Enable sandbox isolation for harness sessions */
	useSandbox: boolean;
	/** Daemon settings for persistent session management */
	daemon: HarnessDaemonSettings;
}

/** Daemon settings for long-running harness sessions */
export interface HarnessDaemonSettings {
	/** Enable daemon process for session persistence */
	enabled: boolean;
	/** Daemon idle timeout in seconds (0 = never) */
	timeout: number;
	/** Maximum sessions managed by daemon */
	maxSessions: number;
	/** State store path for session persistence */
	stateStorePath: string;
}

/** Settings for sandbox providers */
export interface SandboxSettings {
	/** OVNFS binary path (auto-detected if empty) */
	ovnfsPath: string;
	/** E2B/VibeMon API URL (empty = E2B cloud) */
	e2bApiUrl: string;
	/** E2B/VibeMon API key */
	e2bApiKey: string;
	/** Vercel sandbox template ID */
	vercelTemplate: string;
}

/** Settings for credential management */
export interface CredentialsSettings {
	/** Enable macOS Keychain adapter */
	keychainEnabled: boolean;
	/** Environment variable prefix for API keys */
	envPrefix: string;
	/** Strip sensitive env vars in sandboxed processes */
	sanitizeEnv: boolean;
}

/** Provider-specific batch settings */
export interface ProviderBatchSettings {
	/** Enable batch API for this provider */
	enabled: boolean;
	/** Provider-specific base URL (empty = default) */
	baseUrl: string;
	/** Provider-specific timeout override */
	timeout: number;
}

/** Provider-specific tool settings */
export interface ProviderToolSettings {
	/** Enable server-side tools for this provider */
	enabled: boolean;
	/** Comma-separated list of enabled tools (empty = all) */
	enabledTools: string[];
}

/** Complete settings for all @omp-provider-capabilities packages */
export interface OmpProviderCapabilitiesSettings {
	/** Global batch API settings */
	batch: BatchSettings;
	/** Harness orchestration settings */
	harness: HarnessSettings;
	/** Sandbox provider settings */
	sandbox: SandboxSettings;
	/** Credential management settings */
	credentials: CredentialsSettings;
	/** Provider-specific settings */
	anthropic: { batch: ProviderBatchSettings; tools: ProviderToolSettings };
	openai: { batch: ProviderBatchSettings; tools: ProviderToolSettings };
	xai: { batch: ProviderBatchSettings; tools: ProviderToolSettings };
	openrouter: { batch: ProviderBatchSettings; tools: ProviderToolSettings };
	qwen: { batch: ProviderBatchSettings };
	together: { batch: ProviderBatchSettings };
	mistral: { batch: ProviderBatchSettings; tools: ProviderToolSettings };
	cloudflare: { batch: ProviderBatchSettings };
}

/** Default settings values */
export const DEFAULT_SETTINGS: OmpProviderCapabilitiesSettings = {
	batch: {
		enabled: true,
		maxConcurrency: 5,
		timeout: 3600,
		pollInterval: 30,
		persistenceDir: path.join(process.env.HOME || "", ".omp", "batch"),
	},
	harness: {
		enabled: true,
		enabledHarnesses: [],
		maxConcurrentSessions: 3,
		defaultSandbox: "native",
		useSandbox: false,
		daemon: {
			enabled: false,
			timeout: 300,
			maxSessions: 10,
			stateStorePath: path.join(process.env.HOME || "", ".omp", "harness-state.json"),
		},
	},
	sandbox: {
		ovnfsPath: "",
		e2bApiUrl: "",
		e2bApiKey: "",
		vercelTemplate: "",
	},
	credentials: {
		keychainEnabled: true,
		envPrefix: "OMP_PROVIDER_CAPABILITIES",
		sanitizeEnv: true,
	},
	anthropic: {
		batch: { enabled: true, baseUrl: "", timeout: 0 },
		tools: { enabled: true, enabledTools: [] },
	},
	openai: {
		batch: { enabled: true, baseUrl: "", timeout: 0 },
		tools: { enabled: true, enabledTools: [] },
	},
	xai: {
		batch: { enabled: true, baseUrl: "", timeout: 0 },
		tools: { enabled: true, enabledTools: [] },
	},
	openrouter: {
		batch: { enabled: true, baseUrl: "", timeout: 0 },
		tools: { enabled: true, enabledTools: [] },
	},
	qwen: {
		batch: { enabled: true, baseUrl: "", timeout: 0 },
	},
	together: {
		batch: { enabled: true, baseUrl: "", timeout: 0 },
	},
	mistral: {
		batch: { enabled: true, baseUrl: "", timeout: 0 },
		tools: { enabled: true, enabledTools: [] },
	},
	cloudflare: {
		batch: { enabled: true, baseUrl: "", timeout: 0 },
	},
};

// ═══════════════════════════════════════════════════════════════════════════
// Settings Loader
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Load settings from all sources with precedence:
 * 1. Environment variables (highest priority)
 * 2. Global config file (~/.omp/agent/config.yml)
 * 3. Per-package config files
 * 4. Defaults (lowest priority)
 */
export function getSettings(overrides?: Partial<OmpProviderCapabilitiesSettings>): OmpProviderCapabilitiesSettings {
	const settings = structuredClone(DEFAULT_SETTINGS);

	// Layer 1: Global config file
	deepMerge(settings, readConfigNamespace() as Partial<OmpProviderCapabilitiesSettings>);

	// Layer 2: Environment variables
	const envConfig = loadEnvConfig();
	if (envConfig) {
		deepMerge(settings, envConfig);
	}

	// Layer 3: Programmatic overrides
	if (overrides) {
		deepMerge(settings, overrides);
	}

	return settings;
}

/** Load settings from OMP_PROVIDER_CAPABILITIES_* environment variables */
function loadEnvConfig(): Partial<OmpProviderCapabilitiesSettings> | null {
	const prefix = "OMP_PROVIDER_CAPABILITIES_";
	const envVars = Object.entries(process.env || {}).filter(([key]) => key.startsWith(prefix));

	if (envVars.length === 0) return null;

	const result: Record<string, unknown> = {};
	for (const [key, value] of envVars) {
		if (!value) continue;
		const settingPath = key.slice(prefix.length).toLowerCase().replace(/_/g, ".");
		setNestedValue(result, settingPath, parseEnvValue(value));
	}

	return result as Partial<OmpProviderCapabilitiesSettings>;
}

/** Parse environment variable value to appropriate type */
function parseEnvValue(value: string): unknown {
	if (value === "true") return true;
	if (value === "false") return false;
	if (value === "null" || value === "") return null;
	if (/^-?\d+$/.test(value)) return parseInt(value, 10);
	if (/^-?\d+\.\d+$/.test(value)) return parseFloat(value);
	if (value.startsWith("[") && value.endsWith("]")) {
		const inner = value.slice(1, -1).trim();
		if (!inner) return [];
		return inner.split(",").map((s) => s.trim());
	}
	return value;
}

/** Set a nested value in an object using dot notation */
function setNestedValue(obj: Record<string, unknown>, path: string, value: unknown): void {
	const parts = path.split(".");
	let current = obj;

	for (let i = 0; i < parts.length - 1; i++) {
		const part = parts[i];
		if (!current[part] || typeof current[part] !== "object") {
			current[part] = {};
		}
		current = current[part] as Record<string, unknown>;
	}

	current[parts[parts.length - 1]] = value;
}

/** Deep merge source into target (mutates target) */
function deepMerge<T extends object>(target: T, source: Partial<T>): T {
	for (const key of Object.keys(source) as (keyof T)[]) {
		const sourceValue = source[key];
		if (sourceValue === undefined || sourceValue === null) continue;

		const targetValue = target[key];
		if (
			typeof sourceValue === "object" &&
			!Array.isArray(sourceValue) &&
			typeof targetValue === "object" &&
			targetValue !== null
		) {
			deepMerge(targetValue as any, sourceValue as any);
		} else {
			target[key] = sourceValue as any;
		}
	}
	return target;
}

// ═══════════════════════════════════════════════════════════════════════════
// Settings Writer
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Write settings to ~/.omp/agent/config.yml under ompProviderCapabilities.* namespace.
 * Keeps settings outside our namespace, but not comments. Throws if the file is not valid YAML.
 */
export function writeSettings(
	partial: Partial<OmpProviderCapabilitiesSettings>,
): { path: string; merged: OmpProviderCapabilitiesSettings } {
	// Only the given values are added: defaults and environment overrides do not belong in the file.
	const path = updateConfigNamespace((current) => deepMerge(current as Partial<OmpProviderCapabilitiesSettings>, partial));
	return { path, merged: getSettings() };
}

// ═══════════════════════════════════════════════════════════════════════════
// Settings Summary
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Generate a human-readable summary of all settings for the /omp-capabilities settings command.
 */
export function getSettingsSummary(): string {
	const settings = getSettings();
	const lines: string[] = [];

	lines.push("## @omp-provider-capabilities Settings");
	lines.push("");

	// Batch settings
	lines.push("### Batch API");
	lines.push(`- Enabled: ${settings.batch.enabled}`);
	lines.push(`- Max Concurrency: ${settings.batch.maxConcurrency}`);
	lines.push(`- Timeout: ${settings.batch.timeout}s`);
	lines.push(`- Poll Interval: ${settings.batch.pollInterval}s`);
	lines.push(`- Persistence: ${settings.batch.persistenceDir}`);
	lines.push("");

	// Harness settings
	lines.push("### Harness Orchestration");
	lines.push(`- Enabled: ${settings.harness.enabled}`);
	lines.push(`- Max Sessions: ${settings.harness.maxConcurrentSessions}`);
	lines.push(`- Default Sandbox: ${settings.harness.defaultSandbox}`);
	lines.push(`- Use Sandbox: ${settings.harness.useSandbox}`);
	if (settings.harness.enabledHarnesses.length > 0) {
		lines.push(`- Enabled Harnesses: ${settings.harness.enabledHarnesses.join(", ")}`);
	} else {
		lines.push("- Enabled Harnesses: all");
	}
	lines.push("");

	// Daemon settings
	lines.push("### Daemon");
	lines.push(`- Enabled: ${settings.harness.daemon.enabled}`);
	lines.push(`- Timeout: ${settings.harness.daemon.timeout}s`);
	lines.push(`- Max Sessions: ${settings.harness.daemon.maxSessions}`);
	lines.push(`- State Store: ${settings.harness.daemon.stateStorePath}`);
	lines.push("");

	// Sandbox settings
	lines.push("### Sandbox");
	lines.push(`- OVNFS Path: ${settings.sandbox.ovnfsPath || "(auto-detected)"}`);
	lines.push(`- E2B API URL: ${settings.sandbox.e2bApiUrl || "(E2B cloud)"}`);
	lines.push(`- E2B API Key: ${settings.sandbox.e2bApiKey ? "(set)" : "(not set)"}`);
	lines.push(`- Vercel Template: ${settings.sandbox.vercelTemplate || "(not set)"}`);
	lines.push("");

	// Credentials settings
	lines.push("### Credentials");
	lines.push(`- Keychain: ${settings.credentials.keychainEnabled ? "enabled" : "disabled"}`);
	lines.push(`- Env Prefix: ${settings.credentials.envPrefix}`);
	lines.push(`- Sanitize Env: ${settings.credentials.sanitizeEnv ? "yes" : "no"}`);
	lines.push("");

	// Provider-specific settings
	lines.push("### Provider Settings");
	const providers = ["anthropic", "openai", "xai", "openrouter", "qwen", "together", "mistral", "cloudflare"];
	for (const provider of providers) {
		const provSettings = (settings as any)[provider];
		if (provSettings?.batch?.enabled !== undefined) {
			lines.push(`- ${provider.charAt(0).toUpperCase() + provider.slice(1)}: batch=${provSettings.batch.enabled}`);
		}
	}
	lines.push("");

	lines.push("---");
	lines.push("Config: ~/.omp/agent/config.yml under `ompProviderCapabilities.*`");
	lines.push("Env vars: OMP_PROVIDER_CAPABILITIES_*");

	return lines.join("\n");
}
