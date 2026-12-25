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
function chosenProfiles(started: Environment): string[] {
	const end = process.argv.indexOf("--");
	const args = end < 0 ? process.argv : process.argv.slice(0, end);
	const named = args.flatMap((arg, i) => (arg === "--profile" ? [args[i + 1]] : arg.startsWith("--profile=") ? [arg.slice("--profile=".length)] : []));
	return [...named, started.OMP_PROFILE, started.PI_PROFILE].flatMap((name) => name?.trim() || []);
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

/** Replace `$NAME` and `${NAME}`, as the runtime does with the `.env` files it loads itself. */
function expand(values: Environment, started: Environment): Environment {
	const replace = (value: string) => value.replace(/\$(?:\{(\w+)\}|(\w+))/g, (_, braced, bare) => started[braced ?? bare] ?? values[braced ?? bare] ?? "");
	return Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value && replace(value)]));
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
	const base = home && path.join(home, started.PI_CONFIG_DIR || ".omp");
	const sources: Environment[] = [started];
	if (home && base) {
		const profiles = chosenProfiles(started).map((name) => ({ name, directory: path.join(base, "profiles", name) }));
		// OMP sets these three itself when the user chooses a profile.
		for (const { name, directory } of profiles) sources.push({ OMP_PROFILE: name, PI_PROFILE: name, PI_CODING_AGENT_DIR: path.join(directory, "agent") });
		// OMP also loads the `.env` files among the user's own files.
		const own = [home, base, started.PI_CODING_AGENT_DIR || path.join(base, "agent"), ...profiles.flatMap(({ directory }) => [directory, path.join(directory, "agent")])];
		for (const directory of own) {
			const values = readDotenv(path.join(directory, ".env"));
			sources.push(values, expand(values, started));
		}
	}
	const moved = !!started[MOVED] || NAMES.some((name) => loaded[name] !== undefined && !sources.some((source) => source[name] === loaded[name]));
	if (moved) process.env[MOVED] = "1";
	return moved;
}
