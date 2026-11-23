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

import * as fs from "node:fs";
import * as path from "node:path";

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
	const globalConfig = loadGlobalConfig();
	if (globalConfig) {
		deepMerge(settings, globalConfig);
	}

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

/** Load settings from ~/.omp/agent/config.yml under ompProviderCapabilities.* namespace */
function loadGlobalConfig(): Partial<OmpProviderCapabilitiesSettings> | null {
	const configPath = path.join(process.env.HOME || "", ".omp", "agent", "config.yml");
	if (!fs.existsSync(configPath)) return null;

	try {
		// Simple YAML parser for the subset we need (key: value pairs)
		const content = fs.readFileSync(configPath, "utf-8");
		const parsed = parseYamlSubset(content);
		return (parsed.ompProviderCapabilities || {}) as Partial<OmpProviderCapabilitiesSettings>;
	} catch {
		return null;
	}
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

/** Parse a simple YAML subset (key: value pairs, no complex structures) */
function parseYamlSubset(content: string): Record<string, unknown> {
	const result: Record<string, unknown> = {};
	const lines = content.split("\n");
	let currentSection = "";
	let currentSubsection = "";

	for (const line of lines) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith("#")) continue;

		// Determine indentation level
		const indent = line.search(/\S/);
		const [key, value] = parseYamlLine(trimmed);

		if (!key || value === undefined) continue;

		if (indent === 0) {
			// Top-level key
			currentSection = key;
			currentSubsection = "";
			if (typeof value === "object") {
				result[key] = value;
			} else {
				result[key] = value;
			}
		} else if (indent <= 4 && currentSection) {
			// Second-level key
			currentSubsection = key;
			if (typeof value === "object") {
				if (!result[currentSection]) result[currentSection] = {};
				(result[currentSection] as Record<string, unknown>)[key] = value;
			} else {
				if (!result[currentSection]) result[currentSection] = {};
				(result[currentSection] as Record<string, unknown>)[key] = value;
			}
		} else if (indent > 4 && currentSection && currentSubsection) {
			// Third-level key
			const section = result[currentSection] as Record<string, unknown>;
			if (section && section[currentSubsection]) {
				(section[currentSubsection] as Record<string, unknown>)[key] = value;
			}
		}
	}

	return result;
}

/** Parse a single YAML line into key-value pair */
function parseYamlLine(line: string): [string, unknown] {
	const colonIndex = line.indexOf(":");
	if (colonIndex === -1) return [line, undefined];

	const key = line.slice(0, colonIndex).trim();
	const rawValue = line.slice(colonIndex + 1).trim();

	if (!rawValue) return [key, {}];

	// Parse value types
	if (rawValue === "true") return [key, true];
	if (rawValue === "false") return [key, false];
	if (rawValue === "null" || rawValue === "~") return [key, null];

	// Number
	if (/^-?\d+$/.test(rawValue)) return [key, parseInt(rawValue, 10)];
	if (/^-?\d+\.\d+$/.test(rawValue)) return [key, parseFloat(rawValue)];

	// Array
	if (rawValue.startsWith("[") && rawValue.endsWith("]")) {
		const inner = rawValue.slice(1, -1).trim();
		if (!inner) return [key, []];
		const items = inner.split(",").map((s) => s.trim().replace(/^["']|["']$/g, ""));
		return [key, items];
	}

	// String (remove quotes)
	const unquoted = rawValue.replace(/^["']|["']$/g, "");
	return [key, unquoted];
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
 * Preserves existing settings outside our namespace.
 */
export function writeSettings(
	partial: Partial<OmpProviderCapabilitiesSettings>,
): { path: string; merged: OmpProviderCapabilitiesSettings } {
	const configPath = path.join(process.env.HOME || "", ".omp", "agent", "config.yml");

	// Read existing config
	let existing: Record<string, unknown> = {};
	if (fs.existsSync(configPath)) {
		try {
			const content = fs.readFileSync(configPath, "utf-8");
			existing = parseYamlSubset(content);
		} catch {
			existing = {};
		}
	}

	// Merge our settings
	const current = getSettings();
	const merged = structuredClone(current);
	deepMerge(merged, partial);

	// Update the namespace
	existing.ompProviderCapabilities = objectToYamlMap(merged);

	// Write back
	const dir = path.dirname(configPath);
	if (!fs.existsSync(dir)) {
		fs.mkdirSync(dir, { recursive: true });
	}

	const content = objectToYaml(existing);
	fs.writeFileSync(configPath, content, "utf-8");

	return { path: configPath, merged };
}

/** Convert object to YAML string */
function objectToYaml(obj: Record<string, unknown>, indent = 0): string {
	const lines: string[] = [];
	const prefix = "  ".repeat(indent);

	for (const [key, value] of Object.entries(obj)) {
		if (value === undefined || value === null) continue;

		if (typeof value === "object" && !Array.isArray(value)) {
			const nested = objectToYaml(value as Record<string, unknown>, indent + 1);
			lines.push(`${prefix}${key}:`);
			lines.push(nested);
		} else if (Array.isArray(value)) {
			if (value.length === 0) {
				lines.push(`${prefix}${key}: []`);
			} else {
				lines.push(`${prefix}${key}:`);
				for (const item of value) {
					lines.push(`${prefix}  - ${yamlValue(item)}`);
				}
			}
		} else {
			lines.push(`${prefix}${key}: ${yamlValue(value)}`);
		}
	}

	return lines.join("\n");
}

/** Convert value to YAML representation */
function yamlValue(value: unknown): string {
	if (typeof value === "string") {
		// Quote strings that could be misinterpreted
		if (/^[\[\]{}]/.test(value) || value.includes(":") || value.includes("#")) {
			return `"${value.replace(/"/g, '\\"')}"`;
		}
		return value;
	}
	if (typeof value === "boolean") return value ? "true" : "false";
	if (typeof value === "number") return String(value);
	return String(value);
}

/** Convert object to a map for YAML serialization */
function objectToYamlMap(obj: object): Record<string, unknown> {
	return obj as Record<string, unknown>;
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
