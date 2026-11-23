/**
 * Auto-discovery settings registry for @omp-provider-capabilities packages.
 *
 * Scans installed packages for their `omp.settings` manifest and merges them
 * into a unified settings view. When a new package joins the namespace, it
 * automatically appears in the settings without modifying core.
 *
 * OMPv1's PluginManifest supports a `settings` field:
 *   package.json → omp.settings → Record<string, PluginSettingSchema>
 *
 * This registry:
 * 1. Discovers all installed @omp-provider-capabilities/* packages
 * 2. Reads each package's `omp.settings` from package.json
 * 3. Merges with global config (~/.omp/agent/config.yml)
 * 4. Exposes a unified view for the settings command and OMPv1 plugin UI
 */

import * as fs from "node:fs";
import * as path from "node:path";

// ═══════════════════════════════════════════════════════════════════════════
// Types matching OMPv1's PluginSettingSchema
// ═══════════════════════════════════════════════════════════════════════════

/** Setting schema matching OMPv1's PluginSettingSchema */
export type PluginSettingSchema = {
	description?: string;
	secret?: boolean;
	env?: string;
} & (
	| { type: "string"; default?: string }
	| { type: "number"; default?: number; min?: number; max?: number; step?: number }
	| { type: "boolean"; default?: boolean }
	| { type: "enum"; default?: string; values: string[] }
);

/** A single package's settings declaration from package.json */
export interface PackageSettingsDeclaration {
	/** Package name (e.g., "@omp-provider-capabilities/xai") */
	packageName: string;
	/** Short namespace key (e.g., "xai") */
	namespace: string;
	/** Settings schema from package.json → omp.settings */
	settings: Record<string, PluginSettingSchema>;
	/** Feature flags from package.json → omp.features */
	features?: Record<string, { description?: string; default?: boolean }>;
}

/** Current value for a setting */
export interface SettingValue {
	/** Full setting key (e.g., "xai.batch.enabled") */
	key: string;
	/** Current value from config or default */
	value: unknown;
	/** Whether the value was overridden by the user */
	overridden: boolean;
	/** Schema definition */
	schema: PluginSettingSchema;
	/** Which package owns this setting */
	package: string;
}

/** Discovered package with its settings */
export interface DiscoveredPackage {
	/** Package name */
	name: string;
	/** Short namespace */
	namespace: string;
	/** Package version */
	version: string;
	/** Package path */
	path: string;
	/** Settings schema */
	settings: Record<string, PluginSettingSchema>;
	/** Current values */
	values: Record<string, unknown>;
	/** Features */
	features?: Record<string, { description?: string; default?: boolean }>;
}

// ═══════════════════════════════════════════════════════════════════════════
// Discovery
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Discover all installed @omp-provider-capabilities/* packages and their settings.
 * Scans the standard OMP extension directories and node_modules.
 */
export function discoverPackages(): DiscoveredPackage[] {
	const packages: DiscoveredPackage[] = [];
	const seen = new Set<string>();

	// Directories to scan
	const scanDirs = getScanDirectories();

	for (const scanDir of scanDirs) {
		if (!fs.existsSync(scanDir)) continue;

		try {
			const entries = fs.readdirSync(scanDir, { withFileTypes: true });

			for (const entry of entries) {
				// Match @omp-provider-capabilities-* or @omp-provider-capabilities/*
				if (!entry.isDirectory()) continue;

				const name = entry.name;
				const pkgName = resolvePackageName(name, scanDir);

				if (!pkgName || seen.has(pkgName)) continue;

				const pkgPath = path.join(scanDir, name, "package.json");
				const resolved = tryLoadPackage(pkgPath, pkgName, path.join(scanDir, name));

				if (resolved) {
					seen.add(pkgName);
					packages.push(resolved);
				}
			}
		} catch {
			// Skip directories that can't be read
		}
	}

	// Also scan the current project's packages/ directory (for development)
	const projectPackagesDir = path.join(
		process.cwd(),
		"packages",
	);
	if (fs.existsSync(projectPackagesDir)) {
		try {
			const entries = fs.readdirSync(projectPackagesDir, { withFileTypes: true });
			for (const entry of entries) {
				if (!entry.isDirectory() || seen.has(entry.name)) continue;
				const pkgPath = path.join(projectPackagesDir, entry.name, "package.json");
				const resolved = tryLoadPackage(pkgPath, `@omp-provider-capabilities/${entry.name}`, path.join(projectPackagesDir, entry.name));
				if (resolved) {
					seen.add(resolved.name);
					packages.push(resolved);
				}
			}
		} catch {
			// Skip
		}
	}

	return packages.sort((a, b) => a.namespace.localeCompare(b.namespace));
}

/** Get directories to scan for installed packages */
function getScanDirectories(): string[] {
	const dirs: string[] = [];
	const home = process.env.HOME || "";

	// User extensions directory
	const userExt = path.join(home, ".omp", "agent", "extensions");
	if (userExt) dirs.push(userExt);

	// Project extensions directory
	const projectExt = path.join(process.cwd(), ".omp", "extensions");
	if (projectExt) dirs.push(projectExt);

	// npm plugins directory
	const npmPlugins = path.join(home, ".omp", "plugins", "node_modules", "@omp-provider-capabilities");
	if (npmPlugins) dirs.push(npmPlugins);

	// npm plugins flat directory (for symlinked packages)
	const npmFlat = path.join(home, ".omp", "plugins", "node_modules");
	if (npmFlat) dirs.push(npmFlat);

	return dirs;
}

/** Resolve package name from directory name */
function resolvePackageName(dirName: string, scanDir: string): string | null {
	// Handle @omp-provider-capabilities-packageName format
	if (dirName.startsWith("@omp-provider-capabilities-")) {
		const shortName = dirName.slice("@omp-provider-capabilities-".length);
		return `@omp-provider-capabilities/${shortName}`;
	}

	// Handle @omp-provider-capabilities/packageName format
	if (dirName === "@omp-provider-capabilities") {
		// This is a scope directory, skip it — we scan subdirectories
		return null;
	}

	// Check if this directory has a package.json with the right name
	const pkgPath = path.join(scanDir, dirName, "package.json");
	if (fs.existsSync(pkgPath)) {
		try {
			const content = fs.readFileSync(pkgPath, "utf-8");
			const pkg = JSON.parse(content);
			if (pkg.name && pkg.name.startsWith("@omp-provider-capabilities/")) {
				return pkg.name;
			}
		} catch {
			// Ignore parse errors
		}
	}

	return null;
}

/** Try to load a package's settings from its package.json */
function tryLoadPackage(pkgPath: string, pkgName: string, pkgDir: string): DiscoveredPackage | null {
	if (!fs.existsSync(pkgPath)) return null;

	try {
		const content = fs.readFileSync(pkgPath, "utf-8");
		const pkg = JSON.parse(content);

		const omp = pkg.omp || {};
		const settings = omp.settings || {};
		const features = omp.features || {};

		// Extract namespace from package name
		const namespace = pkgName.replace("@omp-provider-capabilities/", "");

		// Load current values from global config
		const values = loadPackageValues(namespace, settings);

		return {
			name: pkgName,
			namespace,
			version: pkg.version || "0.0.0",
			path: pkgDir,
			settings,
			values,
			features: Object.keys(features).length > 0 ? features : undefined,
		};
	} catch {
		return null;
	}
}

/** Load current values for a package's settings from config */
function loadPackageValues(namespace: string, settings: Record<string, PluginSettingSchema>): Record<string, unknown> {
	const values: Record<string, unknown> = {};

	// Defaults from schema
	for (const [key, schema] of Object.entries(settings)) {
		values[key] = schema.default;
	}

	// Override from global config
	const configPath = path.join(process.env.HOME || "", ".omp", "agent", "config.yml");
	if (fs.existsSync(configPath)) {
		try {
			const content = fs.readFileSync(configPath, "utf-8");
			const parsed = parseYamlSubset(content);
			const ompProviderCapabilities = parsed.ompProviderCapabilities as Record<string, unknown> | undefined;
			const providerSettings = ompProviderCapabilities?.[namespace] as Record<string, unknown> | undefined;

			if (providerSettings) {
				for (const [key, value] of Object.entries(providerSettings)) {
					if (settings[key]) {
						values[key] = value;
					}
				}
			}
		} catch {
			// Ignore parse errors
		}
	}

	// Override from env vars
	for (const [key, schema] of Object.entries(settings)) {
		if (schema.env) {
			const envValue = process.env[schema.env];
			if (envValue !== undefined) {
				values[key] = parseEnvValueByType(envValue, schema.type);
			}
		}
	}

	return values;
}

/** Simple YAML parser for config.yml */
function parseYamlSubset(content: string): Record<string, unknown> {
	const result: Record<string, unknown> = {};
	const lines = content.split("\n");
	let currentSection = "";
	let currentSubsection = "";
	let currentSubsubsection = "";

	for (const line of lines) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith("#")) continue;

		const indent = line.search(/\S/);
		const colonIndex = trimmed.indexOf(":");
		if (colonIndex === -1) continue;

		const key = trimmed.slice(0, colonIndex).trim();
		const rawValue = trimmed.slice(colonIndex + 1).trim();

		if (indent === 0) {
			currentSection = key;
			currentSubsection = "";
			currentSubsubsection = "";
			if (!rawValue) {
				result[key] = {};
			} else {
				result[key] = parseYamlValue(rawValue);
			}
		} else if (indent <= 4 && currentSection) {
			currentSubsection = key;
			currentSubsubsection = "";
			const section = result[currentSection] as Record<string, unknown>;
			if (section && typeof section === "object") {
				if (!rawValue) {
					section[key] = {};
				} else {
					section[key] = parseYamlValue(rawValue);
				}
			}
		} else if (indent > 4 && indent <= 8 && currentSection && currentSubsection) {
			currentSubsubsection = key;
			const section = result[currentSection] as Record<string, unknown>;
			const sub = section?.[currentSubsection] as Record<string, unknown> | undefined;
			if (sub && typeof sub === "object") {
				if (!rawValue) {
					sub[key] = {};
				} else {
					sub[key] = parseYamlValue(rawValue);
				}
			}
		} else if (indent > 8 && currentSection && currentSubsection && currentSubsubsection) {
			const section = result[currentSection] as Record<string, unknown>;
			const sub = section?.[currentSubsection] as Record<string, unknown> | undefined;
			const subsub = sub?.[currentSubsubsection] as Record<string, unknown> | undefined;
			if (subsub && typeof subsub === "object") {
				subsub[key] = parseYamlValue(rawValue);
			}
		}
	}

	return result;
}

function parseYamlValue(rawValue: string): unknown {
	if (!rawValue) return {};
	if (rawValue === "true") return true;
	if (rawValue === "false") return false;
	if (rawValue === "null" || rawValue === "~") return null;
	if (/^-?\d+$/.test(rawValue)) return parseInt(rawValue, 10);
	if (/^-?\d+\.\d+$/.test(rawValue)) return parseFloat(rawValue);
	if (rawValue.startsWith("[") && rawValue.endsWith("]")) {
		const inner = rawValue.slice(1, -1).trim();
		if (!inner) return [];
		return inner.split(",").map((s) => s.trim().replace(/^["']|["']$/g, ""));
	}
	return rawValue.replace(/^["']|["']$/g, "");
}

function parseEnvValueByType(value: string, type: string): unknown {
	switch (type) {
		case "boolean":
			return value === "true" || value === "1";
		case "number":
			return Number(value);
		default:
			return value;
	}
}

// ═══════════════════════════════════════════════════════════════════════════
// Unified Settings View
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get all settings across all discovered packages as a flat list.
 */
export function getAllSettings(): SettingValue[] {
	const packages = discoverPackages();
	const result: SettingValue[] = [];

	for (const pkg of packages) {
		for (const [key, schema] of Object.entries(pkg.settings)) {
			const value = pkg.values[key] ?? schema.default;
			const overridden = pkg.values[key] !== schema.default;

			result.push({
				key: `${pkg.namespace}.${key}`,
				value,
				overridden,
				schema,
				package: pkg.namespace,
			});
		}
	}

	return result;
}

/**
 * Get settings for a specific package.
 */
export function getPackageSettings(namespace: string): SettingValue[] | null {
	const packages = discoverPackages();
	const pkg = packages.find((p) => p.namespace === namespace);

	if (!pkg) return null;

	const result: SettingValue[] = [];
	for (const [key, schema] of Object.entries(pkg.settings)) {
		const value = pkg.values[key] ?? schema.default;
		const overridden = pkg.values[key] !== schema.default;

		result.push({
			key: `${pkg.namespace}.${key}`,
			value,
			overridden,
			schema,
			package: pkg.namespace,
		});
	}

	return result;
}

/**
 * Generate a unified settings summary for all discovered packages.
 */
export function getUnifiedSettingsSummary(): string {
	const packages = discoverPackages();
	const lines: string[] = [];

	lines.push("## @omp-provider-capabilities Settings");
	lines.push("");
	lines.push(`Discovered ${packages.length} package(s):\n`);

	// UI settings (always first)
	lines.push("### UI");
	lines.push(`- Language: ${getUiLanguage()}`);
	lines.push("");

	for (const pkg of packages) {
		lines.push(`### ${pkg.namespace} (v${pkg.version})`);

		if (Object.keys(pkg.settings).length === 0) {
			lines.push("- No configurable settings");
		} else {
			for (const [key, schema] of Object.entries(pkg.settings)) {
				const value = pkg.values[key] ?? schema.default;
				const display = schema.secret && value !== schema.default ? "••••••" : String(value);
				const status = pkg.values[key] !== schema.default ? " (custom)" : "";
				const desc = schema.description ? ` — ${schema.description}` : "";
				lines.push(`- ${key}: ${display}${status}${desc}`);
			}
		}

		// Features
		if (pkg.features && Object.keys(pkg.features).length > 0) {
			lines.push("");
			lines.push("Features:");
			for (const [featName, featDef] of Object.entries(pkg.features)) {
				const desc = featDef.description ? ` — ${featDef.description}` : "";
				lines.push(`- ${featName}: ${featDef.default ? "enabled" : "disabled"}${desc}`);
			}
		}

		lines.push("");
	}

	lines.push("---");
	lines.push("Config: ~/.omp/agent/config.yml under `ompProviderCapabilities.*`");
	lines.push("Env vars: OMP_PROVIDER_CAPABILITIES_*");
	lines.push("");
	lines.push("Tip: Use OMP's plugin settings UI (⌘,) to edit settings interactively.");

	return lines.join("\n");
}

/**
 * Get the current UI language setting.
 */
export function getUiLanguage(): string {
	const configPath = path.join(process.env.HOME || "", ".omp", "agent", "config.yml");
	if (fs.existsSync(configPath)) {
		try {
			const content = fs.readFileSync(configPath, "utf-8");
			const parsed = parseYamlSubset(content);
			const ompProviderCapabilities = parsed.ompProviderCapabilities as Record<string, unknown> | undefined;
			const ui = ompProviderCapabilities?.["ui"] as Record<string, unknown> | undefined;
			return (ui?.["language"] as string) || "en";
		} catch {
			return "en";
		}
	}
	return "en";
}

/**
 * Set a setting value and write to config.
 */
export function setSettingValue(namespace: string, key: string, value: unknown): boolean {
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

	// Navigate to the right namespace
	const ompProviderCapabilities = (existing.ompProviderCapabilities || {}) as Record<string, unknown>;
	if (!ompProviderCapabilities[namespace]) {
		ompProviderCapabilities[namespace] = {};
	}
	(ompProviderCapabilities[namespace] as Record<string, unknown>)[key] = value;
	existing.ompProviderCapabilities = ompProviderCapabilities;

	// Write back
	const dir = path.dirname(configPath);
	if (!fs.existsSync(dir)) {
		fs.mkdirSync(dir, { recursive: true });
	}

	const yamlContent = objectToYaml(existing);
	fs.writeFileSync(configPath, yamlContent, "utf-8");
	return true;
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

function yamlValue(value: unknown): string {
	if (typeof value === "string") {
		if (/^[\[\]{}]/.test(value) || value.includes(":") || value.includes("#")) {
			return `"${value.replace(/"/g, '\\"')}"`;
		}
		return value;
	}
	if (typeof value === "boolean") return value ? "true" : "false";
	if (typeof value === "number") return String(value);
	return String(value);
}

// ═══════════════════════════════════════════════════════════════════════════
// Built-in Settings Schema (for packages without omp.settings in package.json)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Built-in settings schemas for backward compatibility.
 * These are used when a package doesn't have `omp.settings` in package.json yet.
 */
export const BUILTIN_SETTINGS: Record<string, Record<string, PluginSettingSchema>> = {
	core: {
		"ui.language": {
			type: "enum",
			values: ["en", "es", "zh", "pt"],
			default: "en",
			description: "UI language for settings output",
		},
	},
	harness: {
		"daemon.enabled": {
			type: "boolean",
			default: false,
			description: "Enable daemon process for session persistence",
		},
		"daemon.timeout": {
			type: "number",
			default: 300,
			min: 0,
			description: "Daemon idle timeout in seconds (0 = never)",
		},
		"daemon.maxSessions": {
			type: "number",
			default: 10,
			min: 1,
			max: 100,
			description: "Maximum sessions managed by daemon",
		},
		"sandbox.provider": {
			type: "enum",
			values: ["native", "ovnfs", "vercel", "e2b"],
			default: "native",
			description: "Default sandbox provider",
		},
		"sandbox.useSandbox": {
			type: "boolean",
			default: false,
			description: "Enable sandbox isolation for harness sessions",
		},
	},
	anthropic: {
		"batch.enabled": {
			type: "boolean",
			default: true,
			description: "Enable Anthropic batch API",
		},
		"tools.enabled": {
			type: "boolean",
			default: true,
			description: "Enable Anthropic server-side tools",
		},
	},
	openai: {
		"batch.enabled": {
			type: "boolean",
			default: true,
			description: "Enable OpenAI batch API",
		},
		"tools.enabled": {
			type: "boolean",
			default: true,
			description: "Enable OpenAI server-side tools",
		},
	},
	xai: {
		"batch.enabled": {
			type: "boolean",
			default: true,
			description: "Enable xAI batch API",
		},
		"tools.enabled": {
			type: "boolean",
			default: true,
			description: "Enable xAI agentic tools",
		},
	},
	openrouter: {
		"batch.enabled": {
			type: "boolean",
			default: true,
			description: "Enable OpenRouter batch API",
		},
		"tools.enabled": {
			type: "boolean",
			default: true,
			description: "Enable OpenRouter server tools",
		},
	},
	qwen: {
		"batch.enabled": {
			type: "boolean",
			default: true,
			description: "Enable Qwen batch API",
		},
	},
	together: {
		"batch.enabled": {
			type: "boolean",
			default: true,
			description: "Enable Together AI batch API",
		},
	},
	mistral: {
		"batch.enabled": {
			type: "boolean",
			default: true,
			description: "Enable Mistral batch API",
		},
		"tools.enabled": {
			type: "boolean",
			default: true,
			description: "Enable Mistral Agents API",
		},
	},
	cloudflare: {
		"batch.enabled": {
			type: "boolean",
			default: true,
			description: "Enable Cloudflare async batch",
		},
	},
	keychain: {
		"enabled": {
			type: "boolean",
			default: true,
			description: "Enable macOS Keychain adapter",
		},
	},
};
