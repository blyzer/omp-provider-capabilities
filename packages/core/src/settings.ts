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

import { readConfigNamespace, updateConfigNamespace } from "./config-file.js";
import { toBoolean } from "./plugin-settings.js";

// ═══════════════════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════════════════

/** The switch for the batch tools of every provider */
export interface BatchSettings {
	enabled: boolean;
}

/** The switch for the tools of every harness package */
export interface HarnessSettings {
	enabled: boolean;
}

/** The switch for one provider's batch tools */
export interface ProviderBatchSettings {
	enabled: boolean;
}

/** The switch for one provider's server-side tools */
export interface ProviderToolSettings {
	enabled: boolean;
}

/**
 * The switches in `config.yml` that several packages share. The settings of
 * each package are in its manifest: see `getAllSettings()`.
 */
export interface OmpProviderCapabilitiesSettings {
	batch: BatchSettings;
	harness: HarnessSettings;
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
	batch: { enabled: true },
	harness: { enabled: true },
	anthropic: { batch: { enabled: true }, tools: { enabled: true } },
	openai: { batch: { enabled: true }, tools: { enabled: true } },
	xai: { batch: { enabled: true }, tools: { enabled: true } },
	openrouter: { batch: { enabled: true }, tools: { enabled: true } },
	qwen: { batch: { enabled: true } },
	together: { batch: { enabled: true } },
	mistral: { batch: { enabled: true }, tools: { enabled: true } },
	cloudflare: { batch: { enabled: true } },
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

	lines.push(`- Batch tools: ${toBoolean(settings.batch.enabled) === false ? "off" : "on"}`);
	lines.push(`- Harness tools: ${toBoolean(settings.harness.enabled) === false ? "off" : "on"}`);
	lines.push("");

	// Provider-specific settings
	lines.push("### Provider Settings");
	const providers = ["anthropic", "openai", "xai", "openrouter", "qwen", "together", "mistral", "cloudflare"];
	for (const provider of providers) {
		const provSettings = (settings as any)[provider];
		if (provSettings?.batch?.enabled !== undefined) {
			lines.push(`- ${provider.charAt(0).toUpperCase() + provider.slice(1)}: batch=${toBoolean(provSettings.batch.enabled) === false ? "off" : "on"}`);
		}
	}
	lines.push("");

	lines.push("---");
	lines.push("Config: ~/.omp/agent/config.yml under `ompProviderCapabilities.*`");
	lines.push("Env vars: OMP_PROVIDER_CAPABILITIES_*");

	return lines.join("\n");
}
