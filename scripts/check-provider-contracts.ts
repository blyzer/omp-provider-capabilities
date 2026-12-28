/**
 * Compares what the packages assume about providers with public sources that need no key:
 * OMP's newest model catalog, OpenRouter's model list, and four API specifications.
 *
 *   bun scripts/check-provider-contracts.ts
 *
 * It only reports. "Changed" means that a provider and the packages differ. A source that
 * cannot be read, after three tries, is "not checked", which says nothing about the provider.
 * Both make the command fail, so that a source that moved does not go unnoticed.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BatchJobStatus, BatchStore, type BatchClient, type BatchLimits } from "../packages/core/src/index";
import { MistralBatchClient } from "../packages/mistral/src/batch-client";
import { OpenAIBatchClient } from "../packages/openai/src/batch-client";
import { OpenRouterBatchClient } from "../packages/openrouter/src/batch-client";
import { TogetherBatchClient } from "../packages/together/src/batch-client";

const ROOT = join(import.meta.dir, "..");
const MB = 1024 * 1024;

/** `undefined` for a source that could not be read. */
export interface Sources {
  /** Model ids by provider. */
  catalog?: Record<string, string[]>;
  /** OpenRouter's models. */
  models?: Array<{ id: string; expiration_date?: string | null }>;
  openrouter?: any;
  mistral?: any;
  together?: any;
  openai?: any;
}
export interface Finding {
  result: "ok" | "changed" | "not checked" | "no source";
  what: string;
}

/** Where each package's default model has to be listed. `null`: no source lists it. */
export const CATALOG: Record<string, string | null> = {
  anthropic: "anthropic",
  cloudflare: null,
  deepseek: "deepseek",
  google: "google",
  "google-adk": "google",
  kilo: "kilo",
  kimi: "moonshot",
  meta: "meta",
  mistral: "mistral",
  openai: "openai",
  openrouter: "openrouter",
  qwen: "alibaba-token-plan",
  together: "together",
  xai: "xai",
};

/** The default models, read from the source of the packages. */
export async function defaultModels(): Promise<Record<string, string[]>> {
  const found: Record<string, Set<string>> = {};
  for await (const file of new Bun.Glob("packages/*/src/**/*.ts").scan(ROOT)) {
    const name = file.split("/")[1];
    const code = await Bun.file(join(ROOT, file)).text();
    for (const [, model] of code.matchAll(/(?:defaultModel: |DEFAULT_MODEL = |config\.model \|\| )"([^"]+)"/g)) {
      (found[name] ??= new Set()).add(model);
    }
  }
  return Object.fromEntries(Object.entries(found).sort().map(([name, models]) => [name, [...models]]));
}

/** The operations that each batch client uses. The states come from the reply to `check`. */
const APIS = {
  openrouter: {
    make: (s: BatchStore) => new OpenRouterBatchClient("k", s),
    check: "/batches/{id}",
    others: ["post /batches", "get /batches/{id}/results", "post /batches/{id}/cancel"],
  },
  mistral: {
    make: (s: BatchStore) => new MistralBatchClient("k", s),
    check: "/v1/batch/jobs/{job_id}",
    others: ["post /v1/files", "post /v1/batch/jobs", "get /v1/files/{file_id}/content", "post /v1/batch/jobs/{job_id}/cancel"],
  },
  together: {
    make: (s: BatchStore) => new TogetherBatchClient("k", s),
    check: "/v1/batches/{id}",
    others: ["post /v1/files/upload", "post /v1/batches", "get /v1/files/{id}/content", "post /v1/batches/{id}/cancel"],
  },
  openai: {
    make: (s: BatchStore) => new OpenAIBatchClient("k", s),
    check: "/batches/{batch_id}",
    others: ["post /files", "post /batches", "get /files/{file_id}/content", "post /batches/{batch_id}/cancel"],
  },
};

/** Follow `$ref`. */
function resolve(spec: any, node: any): any {
  while (node?.$ref) node = node.$ref.slice(2).split("/").reduce((at: any, key: string) => at?.[key], spec);
  return node;
}

/** The batch states in the reply to a status check. */
function statesIn(spec: any, path: string): unknown {
  const reply = resolve(spec, spec.paths[path]?.get?.responses?.["200"]);
  const batch = resolve(spec, reply?.content?.["application/json"]?.schema);
  return resolve(spec, batch?.properties?.status)?.enum;
}

/** The limits that a specification states in words. */
const LIMITS: Array<{ name: "openai" | "openrouter"; limit: keyof BatchLimits; unit: number; words: RegExp }> = [
  { name: "openai", limit: "maxRequests", unit: 1, words: /can contain up to ([\d,]+) requests/ },
  { name: "openai", limit: "maxBytes", unit: MB, words: /requests, and can be up to ([\d,]+) MB in size/ },
  { name: "openrouter", limit: "maxBytes", unit: MB, words: /exceeds the ([\d,]+) MB payload limit/ },
];

/** Which of `states` the client cannot read. */
async function unknownStates(client: BatchClient, store: BatchStore, provider: string, states: string[]): Promise<string[]> {
  const unknown: string[] = [];
  const real = globalThis.fetch;
  try {
    for (const status of states) {
      globalThis.fetch = (async () => Response.json({ id: "b", status })) as unknown as typeof fetch;
      const { id } = store.createJob({
        provider, status: BatchJobStatus.SUBMITTED, requests: [], results: [], maxRetries: 1, inputHash: "", providerBatchId: "b",
      });
      await client.status(id).catch(() => unknown.push(status));
    }
  } finally {
    globalThis.fetch = real;
  }
  return unknown;
}

export async function check(sources: Sources): Promise<Finding[]> {
  const findings: Finding[] = [];
  const report = (result: Finding["result"], what: string) => findings.push({ result, what });

  for (const [name, models] of Object.entries(await defaultModels())) {
    for (const model of models) {
      const provider = CATALOG[name];
      const what = `${name}: default model ${model}`;
      if (provider === undefined) report("changed", `${what}: this package is missing in CATALOG of this script`);
      else if (provider === null) report("no source", `${what} cannot be compared`);
      else if (!sources.catalog) report("not checked", `${what}: OMP's catalog could not be read`);
      else if (sources.catalog[provider]?.includes(model)) report("ok", `${what} is in OMP's catalog`);
      else report("changed", `${what} is not in OMP's catalog under ${provider}`);

      if (name !== "openrouter") continue;
      const listed = sources.models?.find(({ id }) => id === model);
      if (!sources.models) report("not checked", `${what}: OpenRouter's list could not be read`);
      else if (!listed) report("changed", `${what} is not in OpenRouter's list`);
      else if (listed.expiration_date) report("changed", `${what} ends on ${listed.expiration_date}`);
      else report("ok", `${what} is in OpenRouter's list`);
    }
  }

  const dir = mkdtempSync(join(tmpdir(), "contracts-"));
  try {
    const store = new BatchStore(join(dir, "store.json"));
    for (const [name, { make, check: path, others }] of Object.entries(APIS)) {
      const spec = sources[name as keyof typeof APIS];
      if (!spec) {
        report("not checked", `${name}: the specification could not be read`);
        continue;
      }
      const operations = [`get ${path}`, ...others];
      const gone = operations.filter((operation) => {
        const [method, at] = operation.split(" ");
        return !spec.paths[at]?.[method];
      });
      if (gone.length === 0) report("ok", `${name}: all ${operations.length} operations exist`);
      else report("changed", `${name}: gone from the specification: ${gone.join(", ")}`);
      if (gone.includes(`get ${path}`)) continue;

      const listed = statesIn(spec, path);
      if (!Array.isArray(listed) || listed.length === 0) {
        report("changed", `${name}: the batch states are no longer where this script looks`);
        continue;
      }
      const unknown = await unknownStates(make(store), store, name, listed);
      if (unknown.length === 0) report("ok", `${name}: all ${listed.length} batch states are known`);
      else report("changed", `${name}: our client does not know the batch states ${unknown.join(", ")}`);
    }

    for (const { name, limit, unit, words } of LIMITS) {
      if (!sources[name]) continue; // Reported above.
      const ours = (APIS[name].make(store) as unknown as { limits: BatchLimits }).limits[limit];
      const stated = JSON.stringify(sources[name]).match(words)?.[1];
      const theirs = stated && Number(stated.replaceAll(",", "")) * unit;
      if (!theirs) report("changed", `${name}: ${limit} is no longer worded as this script expects`);
      else if (theirs === ours) report("ok", `${name}: ${limit} is still ${ours}`);
      else report("changed", `${name}: ${limit} is ${theirs} in the specification and ${ours} in our client`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  return findings;
}

/** 0 when everything that has a source was compared and nothing changed. */
export const exitCode = (findings: Finding[]): number =>
  findings.some(({ result }) => result === "changed" || result === "not checked") ? 1 : 0;

/** Refuse a page that is not a specification, such as a notice in plain text. */
export function asSpecification(value: any): any {
  if (typeof value?.paths !== "object" || value.paths === null) throw new Error("the answer is not a specification");
  return value;
}

async function newestCatalog(): Promise<Record<string, string[]>> {
  const dir = mkdtempSync(join(tmpdir(), "catalog-"));
  try {
    await Bun.write(join(dir, "package.json"), "{}");
    // Three tries of this have to fit into the 5 minutes of the workflow.
    const install = Bun.spawn(["bun", "add", "--ignore-scripts", "@oh-my-pi/pi-catalog@latest"], {
      cwd: dir, stdout: "ignore", stderr: "ignore", timeout: 45_000,
    });
    if ((await install.exited) !== 0) throw new Error("the catalog could not be installed from npm");
    const { getBundledProviders, getBundledModels } = await import(join(dir, "node_modules/@oh-my-pi/pi-catalog/src/models.ts"));
    const ids = (provider: string) => getBundledModels(provider).map((m: { id: string }) => m.id);
    const catalog = Object.fromEntries(getBundledProviders().map((p: string) => [p, ids(p)]));
    if (Object.keys(catalog).length === 0) throw new Error("the catalog is empty");
    return catalog;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function download(url: string): Promise<string> {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

async function openRouterModels(): Promise<any[]> {
  const { data } = JSON.parse(await download("https://openrouter.ai/api/v1/models"));
  if (!Array.isArray(data) || data.length === 0) throw new Error("the answer is not a list of models");
  return data;
}

async function retry<T>(read: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await read();
    } catch (error) {
      if (attempt === 3) throw error;
      await Bun.sleep(attempt * 5_000);
    }
  }
}

if (import.meta.main) {
  const yaml = (url: string) => async () => asSpecification(Bun.YAML.parse(await download(url)));
  const readers: Record<keyof Sources, () => Promise<any>> = {
    catalog: newestCatalog,
    models: openRouterModels,
    openrouter: async () => asSpecification(JSON.parse(await download("https://openrouter.ai/openapi.json"))),
    mistral: yaml("https://docs.mistral.ai/openapi.yaml"),
    together: yaml("https://docs.together.ai/openapi.yaml"),
    openai: yaml("https://raw.githubusercontent.com/openai/openai-openapi/master/openapi.yaml"),
  };
  const sources: Sources = {};
  await Promise.all(Object.entries(readers).map(async ([name, read]) => {
    try {
      sources[name as keyof Sources] = await retry(read);
    } catch (error) {
      console.log(`Could not read ${name}: ${error instanceof Error ? error.message : error}`);
    }
  }));
  const findings = await check(sources);
  // On GitHub, these lines also appear on the page of the run.
  const mark = { ok: "ok", "no source": "no source", changed: "::error::changed", "not checked": "::error::not checked" };
  for (const { result, what } of findings) {
    console.log(`${process.env.GITHUB_ACTIONS ? mark[result] : result}: ${what}`);
  }
  process.exit(exitCode(findings));
}
