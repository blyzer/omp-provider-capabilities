/** What the packages show to people, in the language they chose. */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TRANSLATED_NOTICES } from "../packages/anonymous-providers/src/notices";
import { AIHORDE_ROW, KILO_ROW } from "../packages/anonymous-providers/src/rows";
import copilotExtension from "../packages/copilot/src/index";
import { getUiLanguage, pickLanguage, t } from "../packages/core/src/locale";
import { MESSAGES } from "../packages/core/src/messages";

const VARIABLES = ["PI_CODING_AGENT_DIR", "OMP_PROVIDER_CAPABILITIES_UI_LANGUAGE", "LC_ALL", "LC_MESSAGES", "LANG"];
const before = Object.fromEntries(VARIABLES.map((name) => [name, process.env[name]]));
let directory = "";

const configure = (language: string) =>
	writeFileSync(join(directory, "config.yml"), `ompProviderCapabilities:\n  ui:\n    language: ${language}\n`);

beforeEach(() => {
	directory = mkdtempSync(join(tmpdir(), "locale-"));
	mkdirSync(directory, { recursive: true });
	for (const name of VARIABLES) delete process.env[name];
	process.env.PI_CODING_AGENT_DIR = directory;
});

afterEach(() => {
	rmSync(directory, { recursive: true, force: true });
	for (const name of VARIABLES) {
		if (before[name] === undefined) delete process.env[name];
		else process.env[name] = before[name];
	}
});

describe("the chosen language", () => {
	test("is English unless set, whatever the system uses", () => {
		process.env.LANG = "de_DE.UTF-8";
		expect(getUiLanguage()).toBe("en");
		expect(t("spawn", { name: "Kiro" })).toBe("Kiro Spawn");
	});

	test("comes from config.yml, and the environment wins", () => {
		configure("ja");
		expect(getUiLanguage()).toBe("ja");
		process.env.OMP_PROVIDER_CAPABILITIES_UI_LANGUAGE = "pt_BR";
		expect(getUiLanguage()).toBe("pt-br");
	});

	test("auto follows the system", () => {
		configure("auto");
		process.env.LANG = "tr_TR.UTF-8";
		expect(getUiLanguage()).toBe("tr-tr");
		expect(t("status", { name: "Kiro" })).toBe("Kiro: Durum");
		process.env.LC_ALL = "ko_KR@variant";
		expect(getUiLanguage()).toBe("ko-kr");
		process.env.LC_ALL = "C.UTF-8";
		expect(t("spawn", { name: "Kiro" })).toBe("Kiro Spawn");
	});

	test("falls back to the main language, then to English", () => {
		expect(pickLanguage({ es: 1 }, "es-do")).toBe(1);
		expect(pickLanguage({ es: 1 }, "constructor")).toBeUndefined();
		for (const language of ["xx", "constructor", "[1]", "12"]) {
			configure(language);
			expect(t("spawn", { name: "Kiro" })).toBe("Kiro Spawn");
		}
	});
});

test("values are inserted as they are", () => {
	expect(t("startFailed", { name: "{error}", error: "$& {name}" })).toBe("Failed to start {error}: $& {name}");
});

const placeholders = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(String).sort();

for (const [language, messages] of Object.entries(MESSAGES)) {
	test(`${language} has every message with its placeholders`, () => {
		expect(Object.keys(messages)).toEqual(Object.keys(MESSAGES.en));
		for (const [key, english] of Object.entries(MESSAGES.en)) {
			expect(placeholders(messages[key as keyof typeof messages])).toEqual(placeholders(english));
		}
	});
}

test("each documented language has messages and notices", () => {
	const documented = readdirSync(join(import.meta.dir, "../docs/i18n"), { withFileTypes: true }).filter((entry) => entry.isDirectory());
	for (const { name } of documented) {
		expect(pickLanguage(MESSAGES, name)).toBeDefined();
		for (const row of [KILO_ROW, AIHORDE_ROW]) {
			const notice = pickLanguage(TRANSLATED_NOTICES[row.id], name);
			expect(notice).toContain(`anonymous.${row.settingKey}.enabled=false`);
		}
	}
});

test("a package registers its tools with translated names, and the model reads the same as before", () => {
	const register = () => {
		const tools: { name: string; label: string; description: string }[] = [];
		const schema: unknown = new Proxy(() => schema, { get: () => schema, apply: () => schema });
		copilotExtension({ on() {}, zod: schema, registerTool: (tool: (typeof tools)[number]) => tools.push(tool) } as never);
		return tools;
	};
	const english = register();
	configure("de");
	const german = register();
	expect(english[0].label).toBe("GitHub Copilot Spawn");
	expect(german[0].label).toBe("GitHub Copilot: Starten");
	const forModel = (tools: typeof english) => tools.map(({ name, description }) => [name, description]);
	expect(forModel(german)).toEqual(forModel(english));
});

test("no package keeps a tool name of its own", () => {
	const packages = join(import.meta.dir, "../packages");
	for (const name of readdirSync(packages)) {
		let source = "";
		try {
			source = readFileSync(join(packages, name, "src/index.ts"), "utf-8");
		} catch {
			continue;
		}
		for (const tool of source.split("registerTool({").slice(1)) {
			expect(`${name}: ${tool.match(/label: ?(.*)/)?.[1]}`).toMatch(/: t\(/);
		}
	}
});
