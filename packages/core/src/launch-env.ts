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

/** The profile in `omp --profile <name>`. */
function profileArgument(args: string[]): string | undefined {
	const index = args.findIndex((arg) => arg === "--profile" || arg.startsWith("--profile="));
	return index < 0 ? undefined : args[index] === "--profile" ? args[index + 1] : args[index].slice("--profile=".length);
}

/**
 * Whether something other than the user set one of these variables after the
 * process was started. `undefined` when that cannot be known.
 */
export function directoriesMovedSinceLaunch(): boolean | undefined {
	if (!launch) return undefined;
	const home = launch.HOME;
	if (!home) return NAMES.some((name) => loaded[name] !== undefined && loaded[name] !== launch[name]);
	const base = path.join(home, launch.PI_CONFIG_DIR || ".omp");
	// OMP sets these three itself when the user chooses a profile.
	const profile = (profileArgument(process.argv) ?? launch.OMP_PROFILE ?? launch.PI_PROFILE)?.trim();
	const byProfile: Environment = profile
		? { OMP_PROFILE: profile, PI_PROFILE: profile, PI_CODING_AGENT_DIR: path.join(base, "profiles", profile, "agent") }
		: {};
	// OMP also loads the `.env` files among the user's own files.
	const own = [home, base, path.join(base, "agent")].map((directory) => readDotenv(path.join(directory, ".env")));
	return NAMES.some((name) => {
		const value = loaded[name];
		return value !== undefined && ![launch, byProfile, ...own].some((source) => source[name] === value);
	});
}
