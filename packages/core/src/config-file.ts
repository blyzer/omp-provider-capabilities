/**
 * OMP's own `config.yml`, where this project keeps its settings under
 * `ompProviderCapabilities`. The rest of the file belongs to OMP and the user.
 */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

type Yaml = { parse(text: string): unknown; stringify(value: unknown, replacer: null, space: number): string };

/** OMP's agent directory. OMP sets PI_CODING_AGENT_DIR when a profile or a custom directory is in use. */
export function agentDirectory(): string {
	return (
		process.env.PI_CODING_AGENT_DIR ||
		path.join(process.env.HOME || os.homedir(), process.env.PI_CONFIG_DIR || ".omp", "agent")
	);
}

/** The file OMP reads for `config` or `models`: the `.yml` one, or `.yaml` when only that exists. */
export function agentFile(name: "config" | "models"): string {
	const [yml, yaml] = ["yml", "yaml"].map((extension) => path.join(agentDirectory(), `${name}.${extension}`));
	return !fs.existsSync(yml) && fs.existsSync(yaml) ? yaml : yml;
}

function yaml(): Yaml {
	const parser = (globalThis as { Bun?: { YAML?: Yaml } }).Bun?.YAML;
	if (!parser) throw new Error("Reading config.yml needs Bun, which OMP runs on");
	return parser;
}

function load(): Record<string, unknown> {
	const file = agentFile("config");
	if (!fs.existsSync(file)) return {};
	const parsed = yaml().parse(fs.readFileSync(file, "utf-8")) ?? {};
	if (typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(`${file} is not a YAML mapping`);
	return parsed as Record<string, unknown>;
}

/** This project's settings, or an empty object when the file is missing or unreadable. */
export function readConfigNamespace(): Record<string, unknown> {
	try {
		const namespace = load().ompProviderCapabilities;
		return typeof namespace === "object" && namespace !== null ? (namespace as Record<string, unknown>) : {};
	} catch {
		return {};
	}
}

/** A copy in which YAML aliases are separate objects, so changing one leaves the others alone. */
function withoutAliases(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(withoutAliases);
	if (typeof value !== "object" || value === null) return value;
	return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withoutAliases(item)]));
}

/** The file to write: where a symlink points, even if nothing is there yet. */
function linkTarget(file: string): string {
	for (let hops = 0; hops < 40 && fs.lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink(); hops++) {
		file = path.resolve(path.dirname(file), fs.readlinkSync(file));
	}
	return file;
}

/**
 * Replace this project's settings and keep every other key. Comments in the
 * file are lost. Throws, and writes nothing, when the file cannot be parsed.
 */
export function updateConfigNamespace(update: (current: Record<string, unknown>) => object): string {
	const config = load();
	const current = withoutAliases(config.ompProviderCapabilities);
	config.ompProviderCapabilities = update(
		typeof current === "object" && current !== null ? (current as Record<string, unknown>) : {},
	);
	const file = agentFile("config");
	// Replace the file in one step, so a crash cannot leave half of it. Keep a symlink and the mode.
	const target = linkTarget(file);
	fs.mkdirSync(path.dirname(target), { recursive: true });
	const mode = fs.statSync(target, { throwIfNoEntry: false })?.mode ?? 0o600;
	const temporary = `${target}.${process.pid}.tmp`;
	fs.writeFileSync(temporary, `${yaml().stringify(config, null, 2)}\n`, { mode: 0o600 });
	fs.chmodSync(temporary, mode & 0o777);
	fs.renameSync(temporary, target);
	return file;
}
