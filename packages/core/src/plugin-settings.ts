/**
 * The settings a package declares under `omp.settings`, read from every place a
 * user can set them. OMP does not hand them to an extension, so read its files.
 */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { readConfigNamespace } from "./config-file.js";

const SCOPE = "@omp-provider-capabilities/";
const ENV_PREFIX = "OMP_PROVIDER_CAPABILITIES_";

export interface PluginSettingOptions {
	/** Project whose `.omp/plugin-overrides.json` applies. Defaults to the working directory. */
	cwd?: string;
	/**
	 * Only read what the user set for themselves. Use it for settings that grant
	 * access: a cloned repository can bring its own overrides file and `.env`.
	 */
	userOnly?: boolean;
}

/** OMP's plugin directory, resolved the way OMP does for profiles and XDG. */
export function pluginsDirectory(): string {
	const home = process.env.HOME || os.homedir();
	const base = path.join(home, process.env.PI_CONFIG_DIR || ".omp");
	const name = (process.env.OMP_PROFILE ?? process.env.PI_PROFILE)?.trim();
	const profile = name && name !== "default" ? path.join("profiles", name) : "";
	const root = path.join(base, profile);

	const agentDir = process.env.PI_CODING_AGENT_DIR;
	const usesDefaultAgentDir = profile !== "" || !agentDir || path.resolve(agentDir) === path.join(root, "agent");
	if (process.env.XDG_DATA_HOME && process.platform !== "win32" && usesDefaultAgentDir) {
		const xdg = path.join(process.env.XDG_DATA_HOME, "omp", profile);
		if (fs.existsSync(xdg)) return path.join(xdg, "plugins");
	}
	return path.join(root, "plugins");
}

function asObject(value: unknown): Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

/** A package's section in one of OMP's JSON files, or undefined when the file cannot be read. */
function readSection(file: string, namespace: string): Record<string, unknown> | undefined {
	try {
		const { settings } = asObject(JSON.parse(fs.readFileSync(file, "utf-8")));
		return asObject(asObject(settings)[SCOPE + namespace]);
	} catch {
		return undefined;
	}
}

const words = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/** `claudeCode.enabled` in the package `claude-code` can also be written as `enabled`. */
function spellings(namespace: string, key: string): string[] {
	const [first, ...rest] = key.split(".");
	return rest.length > 0 && words(first) === words(namespace) ? [key, rest.join(".")] : [key];
}

/** Read `a.b` written either as one key or as nested objects. */
function lookup(section: Record<string, unknown>, key: string): unknown {
	if (section[key] !== undefined) return section[key];
	return key.split(".").reduce<unknown>((value, part) => asObject(value)[part], section);
}

function environmentName(namespace: string, key: string): string {
	return ENV_PREFIX + `${namespace}.${key}`.replace(/[^A-Za-z0-9]/g, "_").toUpperCase();
}

/** Every value set for a setting, the one that wins first. */
function candidates(namespace: string, key: string, options: PluginSettingOptions): unknown[] {
	const keys = spellings(namespace, key);
	const sections: Record<string, unknown>[] = [];
	const values: unknown[] = [];
	if (!options.userOnly) {
		values.push(...keys.map((spelling) => process.env[environmentName(namespace, spelling)]));
		// Like OMP, use the first file that can be read.
		const cwd = options.cwd ?? process.cwd();
		for (const directory of [".omp", ".pi"]) {
			const section = readSection(path.join(cwd, directory, "plugin-overrides.json"), namespace);
			if (!section) continue;
			sections.push(section);
			break;
		}
	}
	sections.push(readSection(path.join(pluginsDirectory(), "omp-plugins.lock.json"), namespace) ?? {});
	sections.push(asObject(readConfigNamespace()[namespace]));
	for (const section of sections) values.push(...keys.map((spelling) => lookup(section, spelling)));
	return values;
}

function toBoolean(value: unknown): boolean | undefined {
	if (typeof value === "boolean") return value;
	const text = String(value ?? "").trim().toLowerCase();
	if (["true", "1", "on", "yes"].includes(text)) return true;
	if (["false", "0", "off", "no"].includes(text)) return false;
	return undefined;
}

/**
 * Read a setting of `@omp-provider-capabilities/<namespace>`. The first of these
 * that holds a value of the fallback's type wins:
 *
 * 1. `OMP_PROVIDER_CAPABILITIES_<PACKAGE>_<SETTING>`
 * 2. the project's `.omp/plugin-overrides.json`
 * 3. OMP's plugin settings (`omp plugin config set`, or the settings screen)
 * 4. `ompProviderCapabilities.<package>` in OMP's `config.yml`
 */
export function getPluginSetting<T extends boolean | string>(
	namespace: string,
	key: string,
	fallback: T,
	options: PluginSettingOptions = {},
): T extends boolean ? boolean : string {
	for (const value of candidates(namespace, key, options)) {
		const parsed = typeof fallback === "boolean" ? toBoolean(value) : typeof value === "string" && value.trim();
		if (parsed !== undefined && (typeof fallback === "boolean" || parsed)) return parsed as never;
	}
	return fallback as never;
}

/**
 * Whether an on/off setting is on. `group` is the switch for all packages of a
 * kind, `batch.enabled` or `harness.enabled`; turning it off wins.
 */
export function isPluginSettingEnabled(
	namespace: string,
	key: string,
	group?: "batch" | "harness",
	options: PluginSettingOptions = {},
): boolean {
	if (group) {
		const all = [process.env[environmentName(group, "enabled")], lookup(asObject(readConfigNamespace()[group]), "enabled")];
		if (all.map(toBoolean).find((value) => value !== undefined) === false) return false;
	}
	return getPluginSetting(namespace, key, true, options);
}
