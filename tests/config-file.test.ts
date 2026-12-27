/** Settings are read from, and written to, a real config.yml. */
import { afterEach, beforeEach, expect, test } from "bun:test";
import { existsSync, lstatSync, mkdtempSync, readFileSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import anonymousProviders from "../packages/anonymous-providers/src/index";
import { agentFile, getSettings, getSettingsSummary, setSettingValue, writeSettings } from "../packages/core/src/index";

// These tests expect the English texts.
delete process.env.OMP_PROVIDER_CAPABILITIES_UI_LANGUAGE;
const saved = process.env.PI_CODING_AGENT_DIR;
let file: string;
beforeEach(() => {
  process.env.PI_CODING_AGENT_DIR = mkdtempSync(join(tmpdir(), "omp-config-"));
  file = join(process.env.PI_CODING_AGENT_DIR, "config.yml");
});
afterEach(() => {
  if (saved === undefined) delete process.env.PI_CODING_AGENT_DIR;
  else process.env.PI_CODING_AGENT_DIR = saved;
});

const enable = (...names: string[]) =>
  writeFileSync(
    file,
    `ompProviderCapabilities:\n  anonymous:\n${names.map((n) => `    ${n}:\n      enabled: true\n`).join("")}`,
  );

/** Load the extension as OMP does, and record what it registers. */
function load() {
  const registered: string[] = [];
  const handlers: Record<string, any> = {};
  anonymousProviders({
    registerProvider: (name: string) => registered.push(name),
    unregisterProvider: () => {
      throw new Error("must not unregister");
    },
    on: (name: string, handler: any) => (handlers[name] = handler),
    logger: { debug() {} },
  } as any);
  return { registered, handlers };
}

test("nested settings of any depth are read", () => {
  writeFileSync(file, "ompProviderCapabilities:\n    batch:\n        maxConcurrency: 7\n    anonymous: { kilo: { enabled: true } }\n");
  const settings = getSettings() as any;
  expect(settings.batch.maxConcurrency).toBe(7);
  expect(settings.anonymous.kilo.enabled).toBe(true);
});

test("the summary reads switches as the packages do", () => {
  writeFileSync(file, "ompProviderCapabilities:\n  batch: { enabled: off }\n  harness: { enabled: 'no' }\n");
  expect(getSettingsSummary()).toContain("- Batch tools: off\n- Harness tools: off");
});

test("writing settings keeps the user's other keys", () => {
  writeFileSync(file, "extensions:\n  - /a\nmodelRoles:\n  default:\n    nested:\n      deep: 1\n");
  setSettingValue("ui", "language", "es");
  writeSettings({ batch: { maxConcurrency: 3 } } as any);
  const text = readFileSync(file, "utf-8");
  expect(Bun.YAML.parse(text)).toMatchObject({
    extensions: ["/a"],
    modelRoles: { default: { nested: { deep: 1 } } },
    ompProviderCapabilities: { ui: { language: "es" }, batch: { maxConcurrency: 3 } },
  });
});

test("a config that cannot be parsed is left alone", () => {
  writeFileSync(file, "a: [1\nb: }");
  expect(() => setSettingValue("ui", "language", "es")).toThrow();
  expect(readFileSync(file, "utf-8")).toBe("a: [1\nb: }");
});

test("anonymous providers are off by default", () => {
  expect(load().registered).toEqual([]);
});

test("anonymous providers register while loading, only when enabled", () => {
  enable("kilo");
  expect(load().registered).toEqual(["kilo-anon"]);
});

test("a provider already in models.yml is not registered again", () => {
  enable("kilo");
  writeFileSync(join(process.env.PI_CODING_AGENT_DIR!, "models.yml"), "providers:\n  kilo-anon:\n    baseUrl: https://example.com\n");
  expect(load().registered).toEqual([]);
});

test("the privacy notices come as one warning, once per process", async () => {
  enable("kilo", "aihorde");
  const seen: unknown[][] = [];
  const ctx = { hasUI: true, ui: { notify: (...args: unknown[]) => seen.push(args) } };
  await load().handlers.session_start({}, ctx);
  await load().handlers.session_start({}, ctx);
  expect(seen).toHaveLength(1);
  expect(seen[0][0]).toContain("train");
  expect(seen[0][0]).toContain("volunteer");
  expect(seen[0][1]).toBe("warning");
});

test("config.yaml is used when there is no config.yml", () => {
  const yaml = join(process.env.PI_CODING_AGENT_DIR!, "config.yaml");
  writeFileSync(yaml, "modelRoles:\n  default: a\nompProviderCapabilities:\n  anonymous:\n    kilo:\n      enabled: true\n");
  expect(load().registered).toEqual(["kilo-anon"]);
  setSettingValue("ui", "language", "es");
  expect(existsSync(file)).toBe(false);
  expect(Bun.YAML.parse(readFileSync(yaml, "utf-8"))).toMatchObject({ modelRoles: { default: "a" } });
});

test("a provider in models.yaml is not registered again", () => {
  enable("kilo");
  writeFileSync(join(process.env.PI_CODING_AGENT_DIR!, "models.yaml"), "providers:\n  kilo-anon:\n    baseUrl: https://example.com\n");
  expect(load().registered).toEqual([]);
});

test("PI_CONFIG_DIR moves the directory", () => {
  const { HOME, PI_CODING_AGENT_DIR } = process.env;
  try {
    process.env.HOME = PI_CODING_AGENT_DIR;
    process.env.PI_CONFIG_DIR = ".foo";
    delete process.env.PI_CODING_AGENT_DIR;
    expect(agentFile("config")).toBe(join(process.env.HOME!, ".foo/agent/config.yml"));
  } finally {
    process.env.HOME = HOME;
    process.env.PI_CODING_AGENT_DIR = PI_CODING_AGENT_DIR;
    delete process.env.PI_CONFIG_DIR;
  }
});

test("environment overrides are not saved, and a symlink and its mode are kept", () => {
  const real = join(process.env.PI_CODING_AGENT_DIR!, "real.yml");
  writeFileSync(real, "a: 1\n", { mode: 0o640 });
  symlinkSync(real, file);
  process.env.OMP_PROVIDER_CAPABILITIES_ANONYMOUS_KILO_ENABLED = "true";
  try {
    writeSettings({ batch: { maxConcurrency: 3 } } as any);
  } finally {
    delete process.env.OMP_PROVIDER_CAPABILITIES_ANONYMOUS_KILO_ENABLED;
  }
  expect(Bun.YAML.parse(readFileSync(real, "utf-8"))).toEqual({ a: 1, ompProviderCapabilities: { batch: { maxConcurrency: 3 } } });
  expect(lstatSync(file).isSymbolicLink()).toBe(true);
  expect(statSync(real).mode & 0o777).toBe(0o640);
});

test("changing a setting does not change its YAML aliases", () => {
  writeFileSync(file, "ompProviderCapabilities:\n  batch: &b\n    maxConcurrency: 1\n  copy: *b\nother: *b\n");
  writeSettings({ batch: { maxConcurrency: 3 } } as any);
  expect(Bun.YAML.parse(readFileSync(file, "utf-8"))).toEqual({
    ompProviderCapabilities: { batch: { maxConcurrency: 3 }, copy: { maxConcurrency: 1 } },
    other: { maxConcurrency: 1 },
  });
});

test("a symlink to a missing file is written through", () => {
  const real = join(process.env.PI_CODING_AGENT_DIR!, "sub", "real.yml");
  symlinkSync(real, file);
  setSettingValue("ui", "language", "es");
  expect(lstatSync(file).isSymbolicLink()).toBe(true);
  expect(existsSync(real)).toBe(true);
});
