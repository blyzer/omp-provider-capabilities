import { expect, test } from "bun:test"; import * as fs from "node:fs"; import * as os from "node:os"; import * as path from "node:path";
import { getPluginSetting, isPluginSettingEnabled } from "../../../../packages/core/src/plugin-settings";
test("every combination of sources follows the documented order", () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "prec-")); const cwd = path.join(home, "p"); fs.mkdirSync(path.join(cwd, ".omp"), { recursive: true }); fs.mkdirSync(path.join(home, ".omp/agent"), { recursive: true }); fs.mkdirSync(path.join(home, ".omp/plugins"), { recursive: true });
  const old = { ...process.env }; for (const k of ["PI_CODING_AGENT_DIR", "XDG_DATA_HOME", "PI_CONFIG_DIR", "OMP_PROFILE", "PI_PROFILE"]) delete process.env[k]; process.env.HOME = home;
  const V = [undefined, true, false, "maybe"]; let n = 0; const E = "OMP_PROVIDER_CAPABILITIES_";
  const put = (f: string, v: unknown) => fs.writeFileSync(f, JSON.stringify({ settings: { "@omp-provider-capabilities/xai": v === undefined ? {} : { "batch.enabled": v } } }));
  try { for (const over of V) { put(path.join(cwd, ".omp/plugin-overrides.json"), over); for (const lock of V) { put(path.join(home, ".omp/plugins/omp-plugins.lock.json"), lock); for (const yml of V) for (const group of V) {
    fs.writeFileSync(path.join(home, ".omp/agent/config.yml"), JSON.stringify({ ompProviderCapabilities: { ...(yml !== undefined && { xai: { batch: { enabled: yml } } }), ...(group !== undefined && { batch: { enabled: group } }) } }));
    for (const env of V) for (const genv of V) { for (const [k, v] of [["XAI_BATCH_ENABLED", env], ["BATCH_ENABLED", genv]] as const) if (v === undefined) delete process.env[E + k]; else process.env[E + k] = String(v);
      const first = (...xs: unknown[]) => xs.find(x => typeof x === "boolean") as boolean | undefined; n++;
      expect(getPluginSetting("xai", "batch.enabled", true, { cwd })).toBe(first(env, over, lock, yml) ?? true);
      expect(isPluginSettingEnabled("xai", "batch.enabled", "batch", { cwd })).toBe(first(genv, group) === false ? false : first(env, over, lock, yml) ?? true); } } } }
  } finally { for (const k of Object.keys(process.env)) if (!(k in old)) delete process.env[k]; Object.assign(process.env, old); } console.log("combinations", n);
}, 60000);
