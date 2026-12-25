/** The settings in each package's manifest do what they say, wherever the user sets them. */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { z } from "zod";
import { getPluginSetting, isPluginSettingEnabled, pluginsDirectory } from "../packages/core/src/plugin-settings";

const root = join(import.meta.dir, "../packages");
const SCOPE = "@omp-provider-capabilities/";
const saved = { ...process.env };
let home: string;
let project: string;

const write = (file: string, content: unknown) => {
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, typeof content === "string" ? content : JSON.stringify(content));
};
const user = (pkg: string, values: object) =>
	write(join(home, ".omp/plugins/omp-plugins.lock.json"), { plugins: {}, settings: { [SCOPE + pkg]: values } });
const override = (pkg: string, values: object, dir = ".omp") =>
	write(join(project, dir, "plugin-overrides.json"), { settings: { [SCOPE + pkg]: values } });
const config = (yaml: string) => write(join(home, ".omp/agent/config.yml"), yaml);

beforeEach(() => {
	home = mkdtempSync(join(tmpdir(), "omp-home-"));
	project = mkdtempSync(join(tmpdir(), "omp-project-"));
	for (const name of Object.keys(process.env)) if (/^(OMP_|PI_|XDG_)/.test(name)) delete process.env[name];
	process.env.HOME = home;
});
afterEach(() => {
	for (const name of Object.keys(process.env)) if (!(name in saved)) delete process.env[name];
	Object.assign(process.env, saved);
	for (const dir of [home, project]) rmSync(dir, { recursive: true, force: true });
});

const read = (pkg: string, key: string, userOnly = false) => getPluginSetting(pkg, key, true, { cwd: project, userOnly });

describe("where a setting is read from", () => {
	test("environment, then project, then OMP's plugin settings, then config.yml", () => {
		expect(read("xai", "batch.enabled")).toBe(true);
		config("ompProviderCapabilities:\n  xai:\n    batch:\n      enabled: false\n");
		expect(read("xai", "batch.enabled")).toBe(false);
		user("xai", { "batch.enabled": true });
		expect(read("xai", "batch.enabled")).toBe(true);
		override("xai", { "batch.enabled": false });
		expect(read("xai", "batch.enabled")).toBe(false);
		process.env.OMP_PROVIDER_CAPABILITIES_XAI_BATCH_ENABLED = "true";
		expect(read("xai", "batch.enabled")).toBe(true);
	});

	test("the package's name does not have to be repeated", () => {
		config("ompProviderCapabilities:\n  claude-code:\n    enabled: false\n  codex:\n    codex.enabled: false\n");
		expect(read("claude-code", "claudeCode.enabled")).toBe(false);
		expect(read("codex", "codex.enabled")).toBe(false);
		process.env.OMP_PROVIDER_CAPABILITIES_KILO_CODE_ENABLED = "0";
		expect(read("kilo-code", "kilo-code.enabled")).toBe(false);
	});

	test("userOnly leaves out the project and the environment", () => {
		override("xai", { "batch.enabled": false });
		process.env.OMP_PROVIDER_CAPABILITIES_XAI_BATCH_ENABLED = "false";
		expect(read("xai", "batch.enabled", true)).toBe(true);
	});

	test("a value that makes no sense, or a broken file, is passed over", () => {
		write(join(home, ".omp/plugins/omp-plugins.lock.json"), "{ not json");
		write(join(project, ".omp/plugin-overrides.json"), "[]");
		config("ompProviderCapabilities:\n  xai:\n    batch.enabled: false\n");
		process.env.OMP_PROVIDER_CAPABILITIES_XAI_BATCH_ENABLED = "maybe";
		expect(read("xai", "batch.enabled")).toBe(false);
	});

	test("the switches for all packages of a kind", () => {
		config("ompProviderCapabilities:\n  batch:\n    enabled: false\n");
		user("xai", { "batch.enabled": true });
		expect(isPluginSettingEnabled("xai", "batch.enabled", "batch")).toBe(false);
		expect(isPluginSettingEnabled("xai", "tools.enabled")).toBe(true);
		process.env.OMP_PROVIDER_CAPABILITIES_BATCH_ENABLED = "true";
		expect(isPluginSettingEnabled("xai", "batch.enabled", "batch")).toBe(true);
		process.env.OMP_PROVIDER_CAPABILITIES_HARNESS_ENABLED = "false";
		expect(isPluginSettingEnabled("codex", "codex.enabled", "harness")).toBe(false);
	});

	test("the plugin directory follows OMP's profiles and XDG", () => {
		expect(pluginsDirectory()).toBe(join(home, ".omp/plugins"));
		process.env.XDG_DATA_HOME = join(home, "data");
		expect(pluginsDirectory()).toBe(join(home, ".omp/plugins"));
		mkdirSync(join(home, "data/omp"), { recursive: true });
		expect(pluginsDirectory()).toBe(join(home, "data/omp/plugins"));
		process.env.OMP_PROFILE = "work";
		expect(pluginsDirectory()).toBe(join(home, ".omp/profiles/work/plugins"));
		mkdirSync(join(home, "data/omp/profiles/work"), { recursive: true });
		expect(pluginsDirectory()).toBe(join(home, "data/omp/profiles/work/plugins"));
	});
});

/** The tools an extension registers with the settings as they are now. */
async function tools(pkg: string): Promise<string[]> {
	const names: string[] = [];
	const pi: any = {
		zod: z,
		logger: { debug() {}, info() {}, warn() {}, error() {} },
		on() {},
		registerTool: (tool: any) => names.push(tool.name),
	};
	await (await import(join(root, pkg, "src/index.ts"))).default(pi);
	return names;
}

const switches = readdirSync(root).flatMap((pkg) => {
	const manifest = JSON.parse(readFileSync(join(root, pkg, "package.json"), "utf-8"));
	return Object.keys(manifest.omp?.settings ?? {})
		.filter((key) => key.endsWith(".enabled"))
		.map((key) => [pkg, key] as const);
});

describe("turning a declared setting off removes its tools", () => {
	test("there are settings to check", () => expect(switches.length).toBeGreaterThan(20));

	test.each(switches)("%s: %s", async (pkg, key) => {
		const isBatch = (name: string) => name.includes("_batch_");
		const all = await tools(pkg);
		const affected = all.filter((name) => (key === "batch.enabled" ? isBatch(name) : key === "tools.enabled" ? !isBatch(name) : true));
		expect(affected.length).toBeGreaterThan(0);
		user(pkg, { [key]: false });
		expect(await tools(pkg)).toEqual(all.filter((name) => !affected.includes(name)));
	});
});
