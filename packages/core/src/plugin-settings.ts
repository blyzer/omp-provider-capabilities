/**
 * The settings a package declares under `omp.settings`, read from every place a
 * user can set them. OMP does not hand them to an extension, so read its files.
 */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { agentDirectory, readConfigNamespace } from "./config-file.js";
import { directoriesMovedSinceLaunch, DOTENV_FILE, startedByOmp } from "./launch-env.js";

const SCOPE = "@omp-provider-capabilities/";
const ENV_PREFIX = "OMP_PROVIDER_CAPABILITIES_";
const PROFILE_NAME = /^[a-z0-9][a-z0-9._-]{0,63}$/;
/** Finds a line that assigns one of the variables. */
const assigns = (names: string) => new RegExp(`^\\s*(export\\s+)?["']?(${names})["']?\\s*[=:]`, "im");
/** The variables that decide where OMP's files are. OMP also reads `OMP_X` in a `.env` as `PI_X`. */
const DIRECTORY_VARIABLES = assigns("(OMP|PI)_(CODING_AGENT_DIR|CONFIG_DIR|PROFILE)|XDG_DATA_HOME|HOME|USERPROFILE");

export interface PluginSettingOptions {
	/** Project whose `.omp/plugin-overrides.json` applies. Defaults to the working directory. */
	cwd?: string;
	/**
	 * Only read what the user set for themselves. Use it for settings that grant
	 * access: a cloned repository can bring its own overrides file and `.env`.
	 * When its `.env` moves OMP's directories, the fallback is returned.
	 */
	userOnly?: boolean;
}

/** OMP's plugin directory, resolved the way OMP does for profiles and XDG. */
export function pluginsDirectory(): string {
	const home = process.env.HOME || os.homedir();
	const base = path.join(home, process.env.PI_CONFIG_DIR || ".omp");
	const agentDir = process.env.PI_CODING_AGENT_DIR;
	// With a profile in use, OMP sets both variables. One alone means nothing:
	// a `.env` can set OMP_PROFILE after OMP has chosen the profile.
	const active = (process.env.OMP_PROFILE ?? process.env.PI_PROFILE)?.trim();
	const [name = "", ...rest] = agentDir ? path.relative(path.join(base, "profiles"), path.resolve(agentDir)).split(path.sep) : [];
	const isProfile = name === active && PROFILE_NAME.test(name) && rest.length === 1 && rest[0] === "agent";
	const profile = isProfile ? path.join("profiles", name) : "";
	const root = path.join(base, profile);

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

/** A package's section in one of OMP's JSON files, empty when the file cannot be read. */
function readSection(file: string, namespace: string): Record<string, unknown> {
	try {
		const { settings } = asObject(JSON.parse(fs.readFileSync(file, "utf-8")));
		return asObject(asObject(settings)[SCOPE + namespace]);
	} catch {
		return {};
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

const isInside = (directory: string, parent: string) => !path.relative(parent, directory).split(path.sep).includes("..") && !path.isAbsolute(path.relative(parent, directory));

/** The directory and all those above it. */
function withParents(directory: string): string[] {
	const parent = path.dirname(directory);
	return parent === directory ? [directory] : [directory, ...withParents(parent)];
}

/** OMP's directories outside the usual places, each with the variables that put it there. */
function movedDirectories(): { directory: string; variables: RegExp }[] {
	const home = process.env.HOME || os.homedir();
	const xdg = process.env.XDG_DATA_HOME;
	return [agentDirectory(), pluginsDirectory()]
		.filter((directory) => ![".omp", ".local/share/omp"].some((usual) => isInside(directory, path.join(home, usual))))
		.map((directory) => {
			if (directory === process.env.PI_CODING_AGENT_DIR) return { directory, variables: assigns("(OMP|PI)_CODING_AGENT_DIR") };
			if (xdg && isInside(directory, xdg)) return { directory, variables: assigns("XDG_DATA_HOME") };
			return { directory, variables: assigns("(OMP|PI)_CONFIG_DIR|HOME|USERPROFILE") };
		});
}

/**
 * Whether a project's `.env` files set a variable that moves OMP's
 * directories. The runtime loads them, so "the user's" files could then be the
 * project's own.
 */
function projectMovesDirectories(cwd: string): boolean {
	// First, because it also leaves a note for the processes started from this one.
	const moved = directoriesMovedSinceLaunch();
	// A relative path means another place in every directory. OMP ignores a data directory without its files.
	const { PI_CODING_AGENT_DIR: agent, XDG_DATA_HOME: data } = process.env;
	if (agent && !path.isAbsolute(agent)) return true;
	if (data && !path.isAbsolute(data) && fs.existsSync(path.join(data, "omp"))) return true;
	// OMP can work in another directory than the one it was started in.
	if ([...new Set([cwd, process.cwd(), process.env.PWD || cwd])].some((directory) => dotenvAssigns(directory, DIRECTORY_VARIABLES))) return true;
	if (moved !== undefined) return moved || (startedByOmp() && movedDirectories().length > 0);
	// Not known. A `.env` that moves OMP's directories most likely moves them next to itself.
	return movedDirectories().some(({ directory, variables }) => withParents(directory).some((place) => dotenvAssigns(place, variables)));
}

/** Whether a `.env` file in the directory sets one of the variables. */
function dotenvAssigns(directory: string, variables: RegExp): boolean {
	try {
		// The user's own `.env`, which OMP reads wherever it runs.
		if (path.resolve(directory) === os.userInfo().homedir) return false;
		return fs
			.readdirSync(directory)
			.filter((name) => DOTENV_FILE.test(name))
			.map((name) => path.join(directory, name))
			.some((file) => fs.statSync(file, { throwIfNoEntry: false })?.isFile() && fileAssigns(file, variables));
	} catch {
		return false;
	}
}

/** A file that cannot be read cannot be loaded either. */
function fileAssigns(file: string, variables: RegExp): boolean {
	try {
		return variables.test(fs.readFileSync(file, "utf-8"));
	} catch {
		return false;
	}
}

/** Every value set for a setting, the one that wins first. */
function candidates(namespace: string, key: string, options: PluginSettingOptions): unknown[] {
	const keys = spellings(namespace, key);
	const sections: Record<string, unknown>[] = [];
	const values: unknown[] = [];
	const cwd = options.cwd ?? process.cwd();
	if (options.userOnly) {
		if (projectMovesDirectories(cwd)) return [];
	} else {
		values.push(...keys.map((spelling) => process.env[environmentName(namespace, spelling)]));
		sections.push(readSection(path.join(cwd, ".omp", "plugin-overrides.json"), namespace));
	}
	sections.push(readSection(path.join(pluginsDirectory(), "omp-plugins.lock.json"), namespace));
	sections.push(asObject(readConfigNamespace()[namespace]));
	for (const section of sections) values.push(...keys.map((spelling) => lookup(section, spelling)));
	return values;
}

/** Read `on`, `no`, `0` and the like; `undefined` when it is none of them. */
export function toBoolean(value: unknown): boolean | undefined {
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
