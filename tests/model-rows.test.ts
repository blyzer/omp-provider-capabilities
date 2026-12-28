/** The rules that turn a public model list into providers and models, with both sides of every boundary. */
import { describe, expect, test } from "bun:test";
import { AIHORDE_ROW, KILO_ROW } from "../packages/anonymous-providers/src/rows";
import { connectionKey, createTableRegistrar } from "../packages/core/src/providers/table-registration";

const entry = {
  id: "a/b",
  isFree: true,
  name: "N",
  context_length: 100,
  top_provider: { max_completion_tokens: 10 },
  architecture: { input_modalities: ["text"], output_modalities: ["text"] },
};
const modalities = (input: unknown, output: unknown = ["text"]) => ({
  architecture: { input_modalities: input, output_modalities: output },
});
const output = (max_completion_tokens: unknown) => ({ top_provider: { max_completion_tokens } });
const pick = (change: object) => KILO_ROW.discovery!.select({ ...entry, ...change });

describe("a listing entry", () => {
  test.each<[string, object]>([
    ["free only in text", { isFree: "true" }],
    ["empty id", { id: "" }],
    ["id is a number", { id: 3 }],
    ["no architecture", { architecture: null }],
    ["image output", modalities(["text"], ["image"])],
    ["text and image output", modalities(["text"], ["text", "image"])],
    ["output is not a list", modalities(["text"], "text")],
    ["image input only", modalities(["image"])],
    ["no input at all", modalities([])],
    ["context 0", { context_length: 0 }],
    ["negative context", { context_length: -100 }],
    ["context below the output", { context_length: 9 }],
    ["context in text", { context_length: "100" }],
    ["no output limit", { top_provider: {} }],
    ["output 0", output(0)],
    ["negative output", output(-1)],
    ["fractional output", output(1.5)],
    ["infinite limits", { context_length: Infinity, ...output(Infinity) }],
  ])("is dropped: %s", (_name, change) => expect(pick(change)).toBeUndefined());

  test.each<[string, object, object]>([
    ["plain", {}, { id: "a/b", input: ["text"], contextWindow: 100, maxTokens: 10, name: "N (free)", reasoning: false }],
    ["input not stated", modalities(undefined), { input: ["text"] }],
    ["image input", modalities(["image", "text"]), { input: ["text", "image"] }],
    ["output equal to the context", output(100), { contextWindow: 100, maxTokens: 100 }],
    ["smallest limits", { context_length: 1, ...output(1) }, { contextWindow: 1, maxTokens: 1 }],
    [
      "context from the top provider",
      { context_length: undefined, top_provider: { context_length: 50, max_completion_tokens: 50 } },
      { contextWindow: 50, maxTokens: 50 },
    ],
    [
      "the entry's own context wins",
      { top_provider: { context_length: 50, max_completion_tokens: 10 } },
      { contextWindow: 100 },
    ],
    ["empty name", { name: "" }, { name: "a/b (free)" }],
    ["name is a number", { name: 7 }, { name: "a/b (free)" }],
    ["reasoning", { supported_parameters: ["reasoning"] }, { reasoning: true }],
    ["reasoning under its older name", { supported_parameters: ["include_reasoning"] }, { reasoning: true }],
  ])("is kept: %s", (_name, change, expected) => expect(pick(change)).toMatchObject(expected));

  test("AI Horde models need room for OMP's own prompt", () => {
    const horde = (context_length: number) => AIHORDE_ROW.discovery!.select({ ...entry, context_length });
    expect(horde(15_999)).toBeUndefined();
    expect(horde(16_000)).toMatchObject({ contextWindow: 16_000 });
  });
});

const row = { id: "x", displayName: "X", baseUrl: "https://e.com/v1", api: "o", apiKey: "k", models: [{ id: "m" }] };

/** Register one row and return the outcome and the calls made to OMP. */
function sync(change: object, existing: any[] = [], fetchImpl: any = fetch) {
  const calls: any[] = [];
  const registrar = createTableRegistrar(
    { registerProvider: (name, config) => calls.push([name, config]), unregisterProvider: () => {} },
    [{ ...row, ...change } as any],
    { isEnabled: () => true, existing: () => existing, fetch: fetchImpl, notify() {} },
  );
  return { outcome: registrar.sync()[0], calls };
}

describe("a provider row", () => {
  test.each<[object, string]>([
    [{ id: "X" }, 'id "X" must be lower-case letters, digits and hyphens'],
    [{ id: "" }, 'id "" must be lower-case letters, digits and hyphens'],
    [{ baseUrl: "nope" }, 'baseUrl "nope" is not a URL'],
    [{ baseUrl: "http://e.com" }, "baseUrl must use https (got http:)"],
    [{ baseUrl: "http://localhost.e.com" }, "baseUrl must use https (got http:)"],
    [{ baseUrl: "ftp://localhost" }, "baseUrl must use https (got ftp:)"],
    [{ weakerPrivacy: true }, "a weaker-privacy row needs an explicit opt-in"],
    [{ apiKey: "" }, "apiKey must name a documented public sentinel or an environment variable"],
    [{ models: [] }, "a row needs static models or a discovery endpoint"],
  ])("is refused: %j", (change, reason) => {
    const { outcome, calls } = sync(change);
    expect(outcome).toMatchObject({ status: "invalid", reason });
    expect(calls).toEqual([]);
  });

  test.each(["https://e.com/v1", "http://localhost:1/v1", "http://127.0.0.1/v1", "http://[::1]/v1"])(
    "is registered: %s",
    (baseUrl) => {
      const { outcome, calls } = sync({ baseUrl });
      expect(outcome).toEqual({ id: "x", status: "registered" });
      expect(calls).toMatchObject([["x", { baseUrl, api: row.api, apiKey: row.apiKey, models: row.models }]]);
    },
  );

  test("is a duplicate when another provider reaches the same address", () => {
    const other = (baseUrl?: string, api = "o") => sync({}, [{ name: "z", baseUrl, api }]).outcome;
    expect(other("https://E.com/v1/")).toEqual({ id: "x", status: "duplicate", of: "z" });
    expect(other("https://e.com/v2").status).toBe("registered");
    expect(other("https://e.com/v1", "p").status).toBe("registered");
    expect(other(undefined).status).toBe("registered");
  });

  test("the connection key leaves out what does not change the address", () => {
    expect(connectionKey("https://E.com:443/v1//?a=1#b", "o")).toBe("o|https://e.com/v1");
    expect(connectionKey("https://e.com", undefined)).toBe("|https://e.com");
    expect(connectionKey("http://localhost:1/v1", "o")).toBe("o|http://localhost:1/v1");
    expect(connectionKey("x", "o")).toBeUndefined();
    expect(connectionKey(undefined, "o")).toBeUndefined();
  });
});

describe("a live model list", () => {
  const discover = async (reply: (init: RequestInit) => unknown, change: object = {}) => {
    let request: [string, any] | undefined;
    const discovery = { path: "/m", select: (e: any) => (e.ok ? e : undefined), ...change };
    const { calls } = sync({ baseUrl: "https://e.com/v1//", models: undefined, discovery }, [], async (url: string, init: any) => {
      request = [url, init];
      return reply(init);
    });
    const models = await calls[0][1].fetchDynamicModels("KEY").catch((e: Error) => e.message);
    return { models, url: request![0], headers: request![1].headers as Headers };
  };

  test("is asked for at the joined address, with the key only when the row says so", async () => {
    const list = () => Response.json({ data: [{ ok: 1 }, {}] });
    const withKey = await discover(list, { sendAuthorization: true });
    expect(withKey.models).toEqual([{ ok: 1 }]);
    expect(withKey.url).toBe("https://e.com/v1/m");
    expect(withKey.headers.get("accept")).toBe("application/json");
    expect(withKey.headers.get("authorization")).toBe("Bearer KEY");
    expect((await discover(list)).headers.has("authorization")).toBe(false);
  });

  test.each<[string, () => Response, string]>([
    ["503", () => new Response("", { status: 503 }), "x: model listing answered HTTP 503"],
    ["HTML", () => new Response("<"), "x: model listing is not JSON"],
    ["null", () => new Response("null"), 'x: model listing has no "data" array'],
    ["no list", () => Response.json({ data: {} }), 'x: model listing has no "data" array'],
  ])("fails loudly: %s", async (_name, reply, message) => expect((await discover(reply)).models).toBe(message));

  test("is given up after the row's time limit", async () => {
    const never = (init: RequestInit) =>
      new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(new Error("aborted"))));
    expect((await discover(never, { timeoutMs: 20 })).models).toBe("aborted");
  });
});
