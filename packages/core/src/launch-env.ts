/**
 * Tells what the user set in the environment from what a `.env` file added.
 * The runtime loads the `.env` files of the directory it is started in before
 * any code runs, and OMP can go on to work in another directory.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { parseEnv } from "node:util";

/** The variables that decide where OMP's files are. */
const NAMES = ["HOME", "PI_CONFIG_DIR", "PI_CODING_AGENT_DIR", "XDG_DATA_HOME", "OMP_PROFILE", "PI_PROFILE"] as const;

/** Left in the environment for `/restart`, which passes all of it on, and not always with a flag. */
const MOVED = "OMP_DIRECTORIES_MOVED_BY_DOTENV";

type Environment = Record<string, string | undefined>;

/** The environment this process was started with. Only Linux keeps it. */
function readLaunchEnvironment(): Environment | undefined {
	if (process.platform !== "linux") return undefined;
	try {
		const entries = fs.readFileSync("/proc/self/environ", "utf-8").split("\0").filter((entry) => entry.includes("="));
		return entries.length > 0 ? Object.fromEntries(entries.map((entry) => [entry.slice(0, entry.indexOf("=")), entry.slice(entry.indexOf("=") + 1)])) : undefined;
	} catch {
		return undefined;
	}
}

/** The files the runtime loads by itself. */
export const DOTENV_FILE = /^\.env(\.(development|production|test))?(\.local)?$/i;

const launch = readLaunchEnvironment();
/** `.env` files have been loaded by now. What changes later is the work of running code. */
const loaded: Environment = Object.fromEntries(NAMES.map((name) => [name, process.env[name]]));

function readDotenv(file: string): Environment {
	try {
		const values: Environment = parseEnv(fs.readFileSync(file, "utf-8"));
		// Like OMP, which reads `OMP_X` in a `.env` as `PI_X`.
		for (const [name, value] of Object.entries(values)) if (name.startsWith("OMP_")) values[`PI_${name.slice(4)}`] = value;
		return values;
	} catch {
		return {};
	}
}

/** Every profile the user can have chosen: `omp --profile <name>`, or in the environment. */
function chosenProfiles(choices: Environment[]): string[] {
	const end = process.argv.indexOf("--");
	const args = end < 0 ? process.argv : process.argv.slice(0, end);
	const named = args.flatMap((arg, i) => (arg === "--profile" ? [args[i + 1]] : arg.startsWith("--profile=") ? [arg.slice("--profile=".length)] : []));
	return [...named, ...choices.flatMap((choice) => [choice.OMP_PROFILE, choice.PI_PROFILE])].flatMap((name) => name?.trim() || []);
}

/** The user's home directory. `os.homedir()` would follow a HOME from a `.env`. */
function homeDirectory(started: Environment): string | undefined {
	if (started.HOME) return started.HOME;
	try {
		const users = fs.readFileSync("/etc/passwd", "utf-8").split("\n").map((line) => line.split(":"));
		return users.find((user) => user[2] === String(process.getuid?.()))?.[5] || undefined;
	} catch {
		return undefined;
	}
}

/** Replace `$NAME`, `${NAME}` and `${NAME:-default}`, as the runtime does with the `.env` files it loads itself. */
function expand(values: Environment, known: Environment): Environment {
	const once = (value: string) => value.replace(/\$(?:\{(\w+)(?::-([^}]*))?\}|(\w+))/g, (_, braced, otherwise, bare) => known[braced ?? bare] || (otherwise ?? ""));
	// A value can refer to another one that does the same. The limit is for values that refer to themselves.
	const fully = (value: string, rounds = 10): string => (rounds > 0 && value.includes("$") ? fully(once(value), rounds - 1) : value);
	return Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value && fully(value)]));
}

/** What `.env` files loaded together set, as OMP reads them and as the runtime does. */
function readBothWays(files: string[], started: Environment): Environment[] {
	const all = files.map(readDotenv);
	// `.env.local` wins over `.env`, and what was set before over both.
	const known = { ...Object.assign({}, ...all), ...started };
	return all.flatMap((values) => [values, expand(values, known)]);
}

/** What the `.env` files in the home directory set. The runtime loads all of them when OMP is started there. */
function readHomeDotenv(home: string, started: Environment): Environment[] {
	try {
		return readBothWays(fs.readdirSync(home).filter((name) => DOTENV_FILE.test(name)).sort().map((name) => path.join(home, name)), started);
	} catch {
		return [];
	}
}

/**
 * OMP was started by itself, for `/fork` or `/restart`. It passes its variables
 * on, so the environment at the start can hold what a `.env` had added before.
 */
export function startedByOmp(): boolean {
	return process.argv.some((arg) => /^--(fork|restore)(=|$)/.test(arg));
}

/**
 * Whether something other than the user set one of these variables after the
 * process was started. `undefined` when that cannot be known.
 */
export function directoriesMovedSinceLaunch(): boolean | undefined {
	if (!launch) return undefined;
	const started = launch;
	const home = homeDirectory(started);
	const sources: Environment[] = [started];
	if (home) {
		// The user can choose directories in the environment or in the home directory's `.env`.
		const choices = [started, ...readHomeDotenv(home, started)];
		const bases = [...new Set([".omp", ...choices.flatMap((choice) => choice.PI_CONFIG_DIR || [])])].map((name) => path.join(home, name));
		const profiles = bases.flatMap((base) => chosenProfiles(choices).map((name) => ({ name, directory: path.join(base, "profiles", name) })));
		// OMP sets these three itself when the user chooses a profile.
		for (const { name, directory } of profiles) sources.push({ OMP_PROFILE: name, PI_PROFILE: name, PI_CODING_AGENT_DIR: path.join(directory, "agent") });
		// OMP also loads the `.env` files among the user's own files.
		const own = [
			...bases.flatMap((base) => [base, path.join(base, "agent")]),
			...choices.flatMap((choice) => choice.PI_CODING_AGENT_DIR || []).filter((directory) => path.isAbsolute(directory)),
			...profiles.flatMap(({ directory }) => [directory, path.join(directory, "agent")]),
		];
		sources.push(...choices, ...own.flatMap((directory) => readBothWays([path.join(directory, ".env")], started)));
	}
	const moved = !!started[MOVED] || NAMES.some((name) => loaded[name] !== undefined && !sources.some((source) => source[name] === loaded[name]));
	if (moved) process.env[MOVED] = "1";
	return moved;
}
