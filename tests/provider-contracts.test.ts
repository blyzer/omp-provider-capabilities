/** The weekly check of `scripts/check-provider-contracts.ts`, with made-up sources and no network. */
import { describe, expect, test } from "bun:test";
import { asSpecification, CATALOG, check, defaultModels, exitCode, type Sources } from "../scripts/check-provider-contracts";

const DEFAULTS = await defaultModels();
const BATCH = ["validating", "failed", "in_progress", "finalizing", "completed", "expired", "cancelling", "cancelled"];
/** A specification with one status check, whose states are behind two references, and other operations. */
function spec(check: string, states: string[], others: string[], text = ""): any {
  const paths: any = {
    [check]: { get: { responses: { "200": { content: { "application/json": { schema: { $ref: "#/components/schemas/Batch" } } } } } } },
  };
  for (const [method, path] of others.map((o) => o.split(" "))) (paths[path] ??= {})[method] = { summary: text };
  return {
    paths,
    components: { schemas: { Batch: { properties: { status: { $ref: "#/components/schemas/Status" } } }, Status: { enum: [...states] } } },
  };
}
/** Sources that agree with the packages. */
const agreeing = (): Required<Sources> => ({
  catalog: Object.fromEntries(
    Object.entries(DEFAULTS).filter(([name]) => CATALOG[name]).map(([name, models]) => [CATALOG[name], models]),
  ) as Record<string, string[]>,
  models: DEFAULTS.openrouter.map((id) => ({ id, expiration_date: null as string | null })),
  openrouter: spec("/batches/{id}", BATCH, ["post /batches", "get /batches/{id}/results", "post /batches/{id}/cancel"], "Batch input exceeds the 200 MB payload limit."),
  mistral: spec("/v1/batch/jobs/{job_id}", ["QUEUED", "RUNNING", "SUCCESS", "FAILED", "TIMEOUT_EXCEEDED", "CANCELLATION_REQUESTED", "CANCELLED"], ["post /v1/files", "post /v1/batch/jobs", "get /v1/files/{file_id}/content", "post /v1/batch/jobs/{job_id}/cancel"]),
  together: spec("/v1/batches/{id}", ["VALIDATING", "IN_PROGRESS", "COMPLETED", "FAILED", "EXPIRED", "CANCELLED"], ["post /v1/files/upload", "post /v1/batches", "get /v1/files/{id}/content", "post /v1/batches/{id}/cancel"]),
  openai: spec("/batches/{batch_id}", BATCH, ["post /files", "post /batches", "get /files/{file_id}/content", "post /batches/{batch_id}/cancel"], "The file can contain up to 50,000 requests, and can be up to 200 MB in size."),
});
const changed = async (sources: Sources) =>
  (await check(sources)).filter((f) => f.result === "changed").map((f) => f.what);

describe("the weekly provider check", () => {
  test("finds a default model in every package that has one", () => {
    expect(Object.keys(DEFAULTS)).toEqual([
      "anthropic", "cloudflare", "deepseek", "google", "google-adk", "kilo", "kimi", "meta", "mistral", "openai",
      "openrouter", "qwen", "together", "xai",
    ]);
  });

  test("reports nothing when the sources agree", async () => {
    const findings = await check(agreeing());
    expect(findings.filter((f) => f.result === "changed")).toEqual([]);
    expect(exitCode(findings)).toBe(0);
  });

  const drifts: Array<[string, (s: Required<Sources>) => void, string]> = [
    ["a model that is gone", (s) => { s.catalog.xai = []; }, `xai: default model ${DEFAULTS.xai[0]} is not in OMP's catalog`],
    ["a provider that is gone", (s) => { delete s.catalog.meta; }, `meta: default model ${DEFAULTS.meta[0]} is not in`],
    ["a model gone from OpenRouter", (s) => { s.models = []; }, "is not in OpenRouter's list"],
    ["a model with an end date", (s) => { s.models[0].expiration_date = "2027-01-28"; }, "ends on 2027-01-28"],
    ["a new batch state", (s) => { s.mistral.components.schemas.Status.enum.push("PAUSED"); }, "mistral: our client does not know the batch states PAUSED"],
    ["a new state in a new schema", (s) => {
      s.openrouter.components.schemas.V2 = { properties: { status: { enum: [...BATCH, "paused"] } } };
      s.openrouter.paths["/batches/{id}"].get.responses["200"].content["application/json"].schema.$ref = "#/components/schemas/V2";
    }, "openrouter: our client does not know the batch states paused"],
    ["states that moved", (s) => { s.openai.components = {}; }, "openai: the batch states are no longer where"],
    ["a status check that is gone", (s) => { s.together.paths["/v1/batches/{id}"] = {}; }, "together: gone from the specification: get /v1/batches/{id}"],
    ["an upload that moved", (s) => { delete s.together.paths["/v1/files/upload"]; }, "together: gone from the specification: post /v1/files/upload"],
    ["results that moved", (s) => { delete s.openrouter.paths["/batches/{id}/results"]; }, "openrouter: gone from the specification: get /batches/{id}/results"],
    ["a lower limit", (s) => { s.openai = JSON.parse(JSON.stringify(s.openai).replaceAll("50,000", "40,000")); }, "openai: maxRequests is 40000 in the specification and 50000"],
    ["a limit worded otherwise", (s) => { s.openrouter = JSON.parse(JSON.stringify(s.openrouter).replaceAll("payload limit", "limit")); }, "openrouter: maxBytes is no longer worded"],
  ];
  test.each(drifts)("reports %s, and only that", async (_name, change, message) => {
    const sources = agreeing();
    change(sources);
    const found = await changed(sources);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain(message);
    expect(exitCode(await check(sources))).toBe(1);
  });

  test("a source that cannot be read is not checked: no finding, but the run fails", async () => {
    for (const name of Object.keys(agreeing()) as Array<keyof Sources>) {
      const sources: Sources = agreeing();
      delete sources[name];
      const findings = await check(sources);
      expect(findings.filter((f) => f.result === "changed")).toEqual([]);
      expect(findings.some((f) => f.result === "not checked")).toBe(true);
      expect(exitCode(findings)).toBe(1);
    }
  });

  test("a page that is not a specification is refused", () => {
    for (const text of ["Service unavailable", "<html>moved</html>", '{"error":{"message":"rate limited"}}', "paths:", ""]) {
      expect(() => asSpecification(Bun.YAML.parse(text))).toThrow("not a specification");
    }
    expect(asSpecification({ paths: {} })).toEqual({ paths: {} });
  });
});
