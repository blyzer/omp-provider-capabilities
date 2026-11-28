/**
 * Approved anonymous provider rows (Kilo free models, AI Horde, LLM7 blocked)
 * and the read of existing provider names. Mock listings only; no live calls.
 */
import { createTableRegistrar, type ProviderConfig, type RegistrarHost } from "@omp-provider-capabilities/core";
import {
  ANONYMOUS_ROWS,
  AIHORDE_ROW,
  KILO_ROW,
  LLM7_ROW,
  isRowEnabled,
  parseExistingProviders,
} from "../packages/anonymous-providers/src/rows";

const kiloEntry = (over: Record<string, unknown> = {}) => ({
  id: "liquid/lfm-3-1.7b:free",
  name: "Liquid LFM 3 1.7B",
  context_length: 262144,
  architecture: { input_modalities: ["text"], output_modalities: ["text"] },
  top_provider: { context_length: 262144, max_completion_tokens: 8192 },
  supported_parameters: ["max_tokens", "temperature"],
  isFree: true,
  mayTrainOnYourPrompts: true,
  ...over,
});

const select = (row: typeof KILO_ROW, entry: unknown) => row.discovery!.select(entry);

describe("Kilo free-model row", () => {
  test("keeps a free text model with its limits and zero cost", () => {
    const m = select(KILO_ROW, kiloEntry())!;
    expect(m.id).toBe("liquid/lfm-3-1.7b:free");
    expect(m.contextWindow).toBe(262144);
    expect(m.maxTokens).toBe(8192);
    expect(m.cost).toEqual({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
    expect(m.input).toEqual(["text"]);
  });

  test("never lists a paid model", () => {
    expect(select(KILO_ROW, kiloEntry({ id: "anthropic/claude-opus-5", isFree: false }))).toBeUndefined();
  });

  test("a model with no isFree flag is dropped, not assumed free", () => {
    const { isFree: _drop, ...rest } = kiloEntry();
    expect(select(KILO_ROW, rest)).toBeUndefined();
  });

  test("a zero price without isFree is not enough", () => {
    expect(select(KILO_ROW, kiloEntry({ isFree: false, pricing: { prompt: "0", completion: "0" } }))).toBeUndefined();
  });

  test("drops models that do not output text only", () => {
    const image = kiloEntry({ architecture: { input_modalities: ["text"], output_modalities: ["image"] } });
    expect(select(KILO_ROW, image)).toBeUndefined();
  });

  test("keeps image input when the model accepts it", () => {
    const vision = kiloEntry({ architecture: { input_modalities: ["text", "image"], output_modalities: ["text"] } });
    expect(select(KILO_ROW, vision)!.input).toEqual(["text", "image"]);
  });

  test("drops a model whose limits are missing instead of inventing them", () => {
    expect(select(KILO_ROW, kiloEntry({ context_length: undefined, top_provider: {} }))).toBeUndefined();
  });

  test("marks the training warning in the model name", () => {
    expect(select(KILO_ROW, kiloEntry())!.name).toContain("may train on prompts");
    expect(select(KILO_ROW, kiloEntry({ mayTrainOnYourPrompts: false }))!.name).not.toContain("train");
  });

  test("flags reasoning only when the listing advertises it", () => {
    expect(select(KILO_ROW, kiloEntry())!.reasoning).toBe(false);
    expect(select(KILO_ROW, kiloEntry({ supported_parameters: ["reasoning"] }))!.reasoning).toBe(true);
  });

  test("ignores entries that are not objects", () => {
    expect(select(KILO_ROW, null)).toBeUndefined();
    expect(select(KILO_ROW, "x")).toBeUndefined();
  });
});

describe("AI Horde row", () => {
  const horde = (over: Record<string, unknown> = {}) => ({
    id: "koboldcpp/L3-8B-Stheno-v3.2-Q5_K_M",
    context_length: 16384,
    architecture: { modality: "text->text", input_modalities: ["text"], output_modalities: ["text"] },
    top_provider: { context_length: 16384, max_completion_tokens: 1024 },
    supported_parameters: ["max_tokens", "temperature", "tools"],
    ...over,
  });

  test("keeps a text model and labels it as a community worker", () => {
    const m = select(AIHORDE_ROW, horde())!;
    expect(m.contextWindow).toBe(16384);
    expect(m.maxTokens).toBe(1024);
    expect(m.name).toContain("community");
  });

  test("drops image checkpoints", () => {
    const img = horde({ architecture: { input_modalities: ["text"], output_modalities: ["image"] } });
    expect(select(AIHORDE_ROW, img)).toBeUndefined();
  });

  test("uses the documented public sentinel and an https endpoint", () => {
    expect(AIHORDE_ROW.apiKey).toBe("0000000000");
    expect(AIHORDE_ROW.baseUrl).toBe("https://oai.aihorde.net/v1");
  });
});

describe("shipped rows", () => {
  const host = (over: Partial<RegistrarHost> = {}): RegistrarHost => ({
    isEnabled: () => true,
    existing: () => [],
    fetch: (async () => new Response("{}")) as unknown as typeof fetch,
    notify: () => {},
    ...over,
  });
  const pi = () => {
    const registered = new Map<string, ProviderConfig>();
    return {
      registered,
      pi: {
        registerProvider: (n: string, c: ProviderConfig) => void registered.set(n, c),
        unregisterProvider: (n: string) => void registered.delete(n),
      },
    };
  };

  test("every weaker-privacy row carries an opt-in notice", () => {
    for (const row of ANONYMOUS_ROWS) {
      if (row.weakerPrivacy) expect(row.optIn?.notice.length ?? 0).toBeGreaterThan(40);
    }
    expect(KILO_ROW.optIn!.notice).toMatch(/train/i);
    expect(AIHORDE_ROW.optIn!.notice).toMatch(/volunteer/i);
  });

  test("none is invalid, and LLM7 is blocked until its policy is verified", () => {
    const p = pi();
    const out = createTableRegistrar(p.pi, ANONYMOUS_ROWS, host()).sync();
    const byId = Object.fromEntries(out.map((o) => [o.id, o.status]));
    expect(byId[KILO_ROW.id]).toBe("registered");
    expect(byId[AIHORDE_ROW.id]).toBe("registered");
    expect(byId[LLM7_ROW.id]).toBe("blocked");
    expect(p.registered.has(LLM7_ROW.id)).toBe(false);
  });

  test("nothing is registered while the user has not opted in", () => {
    const p = pi();
    createTableRegistrar(p.pi, ANONYMOUS_ROWS, host({ isEnabled: () => false })).sync();
    expect(p.registered.size).toBe(0);
  });

  test("ids do not collide with built-in or common user provider names", () => {
    const taken = ["kilo", "kilo-free", "ovh-free", "opencode", "opencode-zen", "openrouter", "aihorde"];
    for (const row of ANONYMOUS_ROWS) expect(taken).not.toContain(row.id);
  });

  test("no row sends the setting key or a stored secret as its apiKey", () => {
    for (const row of ANONYMOUS_ROWS) expect(["anonymous", "0000000000", "unused"]).toContain(row.apiKey);
  });
});

describe("opt-in setting", () => {
  test("is off unless the setting says true", () => {
    expect(isRowEnabled({}, "kilo")).toBe(false);
    expect(isRowEnabled({ anonymous: { kilo: { enabled: false } } }, "kilo")).toBe(false);
    expect(isRowEnabled({ anonymous: { kilo: { enabled: "yes" } } }, "kilo")).toBe(false);
    expect(isRowEnabled({ anonymous: { kilo: { enabled: true } } }, "kilo")).toBe(true);
  });

  test("one provider's opt-in does not enable another", () => {
    const settings = { anonymous: { kilo: { enabled: true } } };
    expect(isRowEnabled(settings, "aihorde")).toBe(false);
  });
});

describe("parseExistingProviders", () => {
  test("returns names, base URLs and api, never a key", () => {
    const yml = [
      "providers:",
      "  kilo-free:",
      "    baseUrl: https://api.kilo.ai/api/gateway",
      "    api: openai-completions",
      "    apiKey: super-secret-value",
      "  other:",
      "    baseUrl: https://example.com/v1",
    ].join("\n");
    const out = parseExistingProviders(yml);
    expect(out).toEqual([
      { name: "kilo-free", baseUrl: "https://api.kilo.ai/api/gateway", api: "openai-completions" },
      { name: "other", baseUrl: "https://example.com/v1", api: undefined },
    ]);
    expect(JSON.stringify(out)).not.toContain("super-secret-value");
  });

  test("returns nothing for empty or malformed text", () => {
    expect(parseExistingProviders("")).toEqual([]);
    expect(parseExistingProviders("::: not yaml :::")).toEqual([]);
  });
});
