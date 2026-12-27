import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";
import * as fs from "node:fs"; import * as os from "node:os"; import * as path from "node:path";
import { BatchEligibility, BatchJobStatus, BatchStore, CapabilityRegistry, ProviderId, VALID_TRANSITIONS, canTransition } from "../../../../packages/core/src/index";
import { connectionKey } from "../../../../packages/core/src/providers/table-registration";
import { parseResultLine } from "../../../../packages/core/src/batch/client";
import { toBoolean } from "../../../../packages/core/src/plugin-settings";
import { AIHORDE_ROW, KILO_ROW } from "../../../../packages/anonymous-providers/src/rows";
import { CloudflareBatchClient } from "../../../../packages/cloudflare/src/batch-client";
const N = { numRuns: Number(process.env.RUNS ?? 1000), seed: 20261227 };
const reg = new CapabilityRegistry(); const all = reg.getAllProviders();
const provider = fc.constantFrom(...Object.values(ProviderId));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "exp-"));

describe("registry", () => {
  test("P1 a model outside a non-empty eligible list is not eligible", () => {
    return fc.assert(fc.property(fc.constantFrom(...all.filter(p => p.batch.eligibleModels?.length)), fc.constantFrom("claude", "gpt", "o"), fc.stringMatching(/^[a-z0-9.-]{1,12}$/), (p, family, rest) => {
      const model = `${family}-${rest}`;
      fc.pre(!p.batch.eligibleModels!.includes(model));
      return !reg.isModelEligibleForBatch(p.provider, model);
    }), N);
  });
  test("P2 the evaluator and the registry agree on a model", () => {
    const e = new BatchEligibility(reg);
    return fc.assert(fc.property(provider, fc.stringMatching(/^(claude|gpt|x)-[a-z0-9.-]{0,8}$/), (p, model) =>
      e.evaluate(p, [{ id: "1", model, messages: [{ role: "user", content: "x" }] }]).eligible === reg.isModelEligibleForBatch(p, model)), N);
  });
  test("P3 unknown provider is distinguishable from unsupported", () => {
    expect(reg.supportsBatch("never-heard-of" as ProviderId)).not.toBe(reg.supportsBatch(ProviderId.GROQ));
  });
  test("P4 no feature lists a model as both compatible and incompatible", () => {
    for (const p of all) for (const f of p.features) expect((f.incompatibleModels ?? []).filter(m => f.compatibleModels?.includes(m))).toEqual([]);
  });
  test("P5 supported batch <=> endpoint present", () => { for (const p of all) expect(p.batch.supported).toBe(p.batch.endpointBase !== ""); });
  test("P6 re-registering a provider drops features it no longer has", () => {
    const r = new CapabilityRegistry(); const x = r.getProvider(ProviderId.XAI)!;
    r.registerProvider({ ...x, features: [] });
    expect(r.getFeature(ProviderId.XAI, "x_search")).toBeUndefined();
  });
});
describe("state machine (exhaustive, 121 pairs)", () => {
  const states = Object.values(BatchJobStatus);
  test("P7 terminal states have no way out, others reach a terminal state", () => {
    const terminal = states.filter(s => VALID_TRANSITIONS[s].length === 0);
    for (const s of states) { const seen = new Set([s]); const q = [s]; while (q.length) for (const n of VALID_TRANSITIONS[q.pop()!]) if (!seen.has(n)) { seen.add(n); q.push(n); }
      expect(terminal.some(t => seen.has(t))).toBe(true); }
    for (const a of states) for (const b of states) expect(canTransition(a, b)).toBe(VALID_TRANSITIONS[a].includes(b));
  });
});
describe("listing -> model (external metadata)", () => {
  const num = fc.oneof(fc.integer({ min: -5, max: 300000 }), fc.double({ noNaN: true, noDefaultInfinity: true }), fc.constant(undefined), fc.constant(null), fc.string());
  const entry = fc.record({ id: fc.oneof(fc.string(), fc.constantFrom("", "a/b")), isFree: fc.oneof(fc.boolean(), fc.constant("true")), context_length: num,
    top_provider: fc.oneof(fc.record({ context_length: num, max_completion_tokens: num }), fc.constant(null)), supported_parameters: fc.oneof(fc.constant(["reasoning"]), fc.constant(null), fc.constant([])),
    architecture: fc.record({ input_modalities: fc.constantFrom(["text"], ["image"], ["audio"], ["text", "image"], undefined as any), output_modalities: fc.constantFrom(["text"], ["image"], ["text", "image"]) }) });
  const rows = fc.constantFrom(KILO_ROW, AIHORDE_ROW);
  test("P8 never throws on any JSON", () => { return fc.assert(fc.property(rows, fc.jsonValue(), (r, v) => { r.discovery!.select(v); }), N); });
  test("P9 accepted limits are positive integers, output <= context", () => {
    return fc.assert(fc.property(rows, entry, (r, v) => { const m = r.discovery!.select(v); if (!m) return true; return m.id !== "" && Number.isInteger(m.contextWindow) && Number.isInteger(m.maxTokens) && m.maxTokens > 0 && m.maxTokens <= m.contextWindow; }), { ...N, numRuns: 5000 }); });
  test("P10 a model that takes no text is not reported as taking text", () => {
    return fc.assert(fc.property(rows, entry, (r, v: any) => { const m = r.discovery!.select(v); const i = v.architecture.input_modalities; return !m || !i || i.includes("text") || !m.input.includes("text"); }), { ...N, numRuns: 5000 }); });
  test("P11 unrelated metadata does not change the result (metamorphic)", () => {
    return fc.assert(fc.property(rows, entry, fc.string().filter(k => !["id","name","isFree","mayTrainOnYourPrompts","context_length","top_provider","architecture","supported_parameters","__proto__"].includes(k)), fc.jsonValue(), (r, v, k, x) => expect(r.discovery!.select({ ...v, [k]: x })).toEqual(r.discovery!.select(v)!)), N); });
});
describe("normalisation", () => {
  test("P12 connectionKey is stable under case, slash, query", () => {
    return fc.assert(fc.property(fc.webUrl({ validSchemes: ["https"] }), (u) => { const x = new URL(u); return connectionKey(u, "a") === connectionKey(`HTTPS://${x.host.toUpperCase()}${x.pathname}//?q=1#z`, "a"); }), N); });
  test("P13 toBoolean is idempotent and total", () => { return fc.assert(fc.property(fc.anything(), (v) => { let b; try { b = toBoolean(v); } catch { return false; } return b === undefined || toBoolean(b) === b; }), N); });
  test("P14 parseResultLine: success needs a 2xx and no error; never throws", () => {
    return fc.assert(fc.property(fc.record({ custom_id: fc.string(), error: fc.jsonValue(), response: fc.oneof(fc.constant(null), fc.record({ status_code: fc.integer({ min: 100, max: 599 }), body: fc.jsonValue() })) }), (l: any) => { const r = parseResultLine(l); return !r.success || (!l.error && l.response.status_code >= 200 && l.response.status_code < 300); }), N); });
});
describe("llama prompt", () => {
  test("P15 a message cannot add a turn of its own", async () => {
    const marker = fc.constantFrom("<|eot_id|>", "<|start_header_id|>", "<|end_header_id|>", "system", "x", "<|start_", "header_id|>", "<|eot", "_id|>");
    const real = globalThis.fetch; let sent = "";
    globalThis.fetch = (async (_u: any, i: any) => { sent = i.body; return new Response('{"result":{"request_id":"r"}}'); }) as any;
    try { await fc.assert(fc.asyncProperty(fc.array(marker, { maxLength: 6 }), async (parts) => {
      await new CloudflareBatchClient("k", "a", new BatchStore(path.join(dir, `l${Math.random()}.json`))).submit([{ id: "1", model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", messages: [{ role: "user", content: parts.join("") }] }]);
      return JSON.parse(sent).requests[0].prompt.split("<|start_header_id|>").length === 3; }), { ...N, numRuns: 600 }); } finally { globalThis.fetch = real; } });
});
describe("store", () => {
  test("P16 save then restore gives the same jobs", async () => {
    await fc.assert(fc.asyncProperty(fc.array(fc.record({ id: fc.string(), model: fc.string(), content: fc.string({ unit: "binary" }) }), { maxLength: 4 }), async (rs) => {
      const f = path.join(dir, `${Math.random()}.json`); const a = new BatchStore(f);
      const j = a.createJob({ provider: "p", status: BatchJobStatus.PENDING, requests: rs.map(r => ({ id: r.id, model: r.model, messages: [{ role: "user", content: r.content }] })), results: [], maxRetries: 1, inputHash: "" });
      await a.save(); const b = new BatchStore(f); await b.restore(); expect(b.getJob(j.id)).toEqual(j); }), { ...N, numRuns: 200 }); });
  test("P17 a malformed file never makes a later use throw", async () => {
    await fc.assert(fc.asyncProperty(fc.oneof(fc.string(), fc.json(), fc.jsonValue().map(v => JSON.stringify({ jobs: v })), fc.array(fc.record({ id: fc.jsonValue(), job: fc.jsonValue() })).map(jobs => JSON.stringify({ jobs }))), async (text) => {
      const f = path.join(dir, `${Math.random()}.json`); fs.writeFileSync(f, text); const s = new BatchStore(f); const e = console.error; console.error = () => {}; try { await s.restore(); s.listJobs().filter(j => j.provider === "p"); s.getStatusCounts(); } finally { console.error = e; } }), { ...N, numRuns: 500 }); });
});
