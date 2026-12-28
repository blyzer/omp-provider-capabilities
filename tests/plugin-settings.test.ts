/** The settings in each package's manifest do what they say, wherever the user sets them. */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { z } from "zod";
import { getAllSettings } from "../packages/core/src/settings-registry";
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

	test("every combination of places follows that order", () => {
		const VALUES = [undefined, true, false, "maybe"]; // The last makes no sense and is passed over.
		const first = (...values: unknown[]) => values.find((value) => typeof value === "boolean");
		const variable = (name: string, value: unknown) => {
			if (value === undefined) delete process.env[name];
			else process.env[name] = String(value);
		};
		const set = (value: unknown) => (value === undefined ? {} : { "batch.enabled": value });
		let combinations = 0;
		for (const inProject of VALUES) {
			override("xai", set(inProject));
			for (const inPlugins of VALUES) {
				user("xai", set(inPlugins));
				for (const inConfig of VALUES) for (const allInConfig of VALUES) {
					const all = allInConfig === undefined ? {} : { batch: { enabled: allInConfig } };
					config(JSON.stringify({ ompProviderCapabilities: { xai: set(inConfig), ...all } }));
					for (const inEnv of VALUES) for (const allInEnv of VALUES) {
						variable("OMP_PROVIDER_CAPABILITIES_XAI_BATCH_ENABLED", inEnv);
						variable("OMP_PROVIDER_CAPABILITIES_BATCH_ENABLED", allInEnv);
						const own = first(inEnv, inProject, inPlugins, inConfig) ?? true;
						const all = first(allInEnv, allInConfig) ?? true;
						const actual = [read("xai", "batch.enabled"), isPluginSettingEnabled("xai", "batch.enabled", "batch", { cwd: project })];
						if (actual[0] !== own || actual[1] !== (all && own)) {
							throw new Error(JSON.stringify({ inEnv, inProject, inPlugins, inConfig, allInEnv, allInConfig, actual }));
						}
						combinations++;
					}
				}
			}
		}
		expect(combinations).toBe(4 ** 6);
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
		// OMP does this when it starts with a profile.
		process.env.OMP_PROFILE = "work";
		process.env.PI_CODING_AGENT_DIR = join(home, ".omp/profiles/work/agent");
		expect(pluginsDirectory()).toBe(join(home, ".omp/profiles/work/plugins"));
		mkdirSync(join(home, "data/omp/profiles/work"), { recursive: true });
		expect(pluginsDirectory()).toBe(join(home, "data/omp/profiles/work/plugins"));
	});

	test("a profile that OMP is not using, or that is no profile name, is not followed", () => {
		process.env.OMP_PROFILE = "work";
		expect(pluginsDirectory()).toBe(join(home, ".omp/plugins"));
		process.env.OMP_PROFILE = "../../elsewhere";
		expect(pluginsDirectory()).toBe(join(home, ".omp/plugins"));
		delete process.env.OMP_PROFILE;
		process.env.PI_CODING_AGENT_DIR = join(home, ".omp/profiles/work/agent");
		expect(pluginsDirectory()).toBe(join(home, ".omp/plugins"));
		process.env.PI_CODING_AGENT_DIR = join(home, "custom/agent");
		expect(pluginsDirectory()).toBe(join(home, ".omp/plugins"));
	});

	test("only .omp holds a project's overrides, as in OMP", () => {
		override("xai", { "batch.enabled": false }, ".pi");
		expect(read("xai", "batch.enabled")).toBe(true);
	});

	describe("a project whose .env moves OMP's directories cannot grant itself access", () => {
		const permission = () => getPluginSetting("copilot", "copilot.permissions", "decline", { cwd: project, userOnly: true });
		const approve = "ompProviderCapabilities:\n  copilot:\n    permissions: approve\n";

		test.each([
			[".env", "PI_CODING_AGENT_DIR=./agent"],
			[".env.local", "export OMP_CODING_AGENT_DIR = './agent'"],
			[".env.development", "PI_CONFIG_DIR=x"],
			[".env.production.local", "XDG_DATA_HOME=./data"],
			[".env", "A=1\nOMP_PROFILE=../../x"],
			[".env", "HOME=."],
			[".env", "A=1\r\"PI_CONFIG_DIR\": x"],
		])("%s: %s", (file, line) => {
			config(approve);
			expect(permission()).toBe("approve");
			write(join(project, file), line);
			expect(permission()).toBe("decline");
		});

		test("the files it points to are not read", () => {
			write(join(project, "agent/config.yml"), approve);
			write(join(project, ".env"), "PI_CODING_AGENT_DIR=./agent");
			process.env.PI_CODING_AGENT_DIR = join(project, "agent");
			expect(permission()).toBe("decline");
		});

		test("other .env files make no difference", () => {
			config(approve);
			write(join(project, ".env"), "# HOME=/home/app\nCALLBACK=https://x.io/?home=1\nJAVA_HOME=/opt/java\nHOMEPAGE=x\n");
			write(join(project, ".env.example"), "XDG_DATA_HOME=/data\n");
			expect(permission()).toBe("approve");
		});
	});

	test("the settings listing shows the values the packages use", () => {
		const installed = join(home, ".omp/plugins/node_modules/@omp-provider-capabilities");
		for (const pkg of ["copilot", "core", "xai"]) write(join(installed, pkg, "package.json"), readFileSync(join(root, pkg, "package.json"), "utf-8"));
		config("ompProviderCapabilities:\n  batch:\n    enabled: false\n");
		override("copilot", { "copilot.permissions": "approve" });
		const cwd = process.cwd();
		process.chdir(project);
		try {
			const values = Object.fromEntries(getAllSettings().map((setting) => [setting.key, setting.value]));
			expect(values).toMatchObject({ "copilot.copilot.permissions": "decline", "xai.batch.enabled": false, "xai.tools.enabled": true });
		} finally {
			process.chdir(cwd);
		}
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

test("harness.enabled turns off every harness package", async () => {
	process.env.OMP_PROVIDER_CAPABILITIES_HARNESS_ENABLED = "false";
	const harnesses = readdirSync(root).filter((pkg) =>
		Object.keys(JSON.parse(readFileSync(join(root, pkg, "package.json"), "utf-8")).dependencies ?? {}).includes(SCOPE + "harness"),
	);
	expect(harnesses.length).toBe(12);
	for (const pkg of harnesses) expect([pkg, await tools(pkg)]).toEqual([pkg, []]);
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
