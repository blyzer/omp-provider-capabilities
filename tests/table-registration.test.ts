/**
 * Table-driven provider registration (B-10): registration contract with a mock
 * `pi`, discovery with a mock `fetch`. No live calls.
 */
import {
  createTableRegistrar,
  type ProviderConfig,
  type ProviderRow,
  type RegistrarHost,
} from "@omp-provider-capabilities/core";

const model = (id: string) => ({
  id,
  name: id,
  input: ["text"] as ("text" | "image")[],
  cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
  contextWindow: 8192,
  maxTokens: 1024,
});

const row = (over: Partial<ProviderRow> = {}): ProviderRow => ({
  id: "demo-free",
  displayName: "Demo free",
  baseUrl: "https://demo.example/api/gateway",
  api: "openai-completions",
  apiKey: "anonymous",
  models: [model("demo/one")],
  ...over,
});

function harness(host: Partial<RegistrarHost> = {}) {
  const registered = new Map<string, ProviderConfig>();
  const calls: string[] = [];
  const messages: string[] = [];
  const pi = {
    registerProvider(name: string, config: ProviderConfig) {
      calls.push(`register:${name}`);
      registered.set(name, config);
    },
    unregisterProvider(name: string) {
      calls.push(`unregister:${name}`);
      registered.delete(name);
    },
  };
  const fullHost: RegistrarHost = {
    isEnabled: () => true,
    existing: () => [],
    fetch: (async () => new Response("{}")) as unknown as typeof fetch,
    notify: (m) => messages.push(m),
    ...host,
  };
  return { pi, calls, messages, registered, host: fullHost };
}

describe("createTableRegistrar: registration contract", () => {
  test("registers an enabled row through registerProvider", () => {
    const h = harness();
    const out = createTableRegistrar(h.pi, [row()], h.host).sync();
    expect(out).toEqual([{ id: "demo-free", status: "registered" }]);
    const config = h.registered.get("demo-free")!;
    expect(config.baseUrl).toBe("https://demo.example/api/gateway");
    expect(config.api).toBe("openai-completions");
    expect(config.apiKey).toBe("anonymous");
  });

  test("is idempotent: a second sync registers nothing new", () => {
    const h = harness();
    const reg = createTableRegistrar(h.pi, [row()], h.host);
    reg.sync();
    const out = reg.sync();
    expect(out).toEqual([{ id: "demo-free", status: "unchanged" }]);
    expect(h.calls).toEqual(["register:demo-free"]);
  });

  test("a row with an opt-in is not registered until enabled, and the notice shows once", () => {
    let enabled = false;
    const h = harness({ isEnabled: () => enabled });
    const r = row({ weakerPrivacy: true, optIn: { notice: "Prompts go to volunteers." } });
    const reg = createTableRegistrar(h.pi, [r], h.host);
    expect(reg.sync()).toEqual([{ id: "demo-free", status: "disabled" }]);
    expect(h.calls).toEqual([]);
    expect(h.messages).toEqual([]);
    enabled = true;
    expect(reg.sync()).toEqual([{ id: "demo-free", status: "registered" }]);
    reg.sync();
    expect(h.messages).toEqual(["Prompts go to volunteers."]);
  });

  test("re-enabling in the same session does not repeat the notice", () => {
    let enabled = true;
    const h = harness({ isEnabled: () => enabled });
    const reg = createTableRegistrar(h.pi, [row({ weakerPrivacy: true, optIn: { notice: "Careful." } })], h.host);
    reg.sync();
    enabled = false;
    reg.sync();
    enabled = true;
    reg.sync();
    expect(h.calls).toEqual(["register:demo-free", "unregister:demo-free", "register:demo-free"]);
    expect(h.messages).toEqual(["Careful."]);
  });

  test("a weaker-privacy row without an opt-in is invalid and never registered", () => {
    const h = harness();
    const out = createTableRegistrar(h.pi, [row({ weakerPrivacy: true })], h.host).sync();
    expect(out[0]!.status).toBe("invalid");
    expect(h.calls).toEqual([]);
  });

  test("a blocked row is never registered, even when enabled", () => {
    const h = harness();
    const out = createTableRegistrar(h.pi, [row({ blocked: "policy unverified" })], h.host).sync();
    expect(out).toEqual([{ id: "demo-free", status: "blocked", reason: "policy unverified" }]);
    expect(h.calls).toEqual([]);
  });

  test("rejects an insecure base URL", () => {
    const h = harness();
    const out = createTableRegistrar(h.pi, [row({ baseUrl: "http://demo.example/v1" })], h.host).sync();
    expect(out[0]!.status).toBe("invalid");
  });

  test("never takes over a provider that already has the name", () => {
    const h = harness({ existing: () => [{ name: "demo-free", baseUrl: "https://other.example" }] });
    const out = createTableRegistrar(h.pi, [row()], h.host).sync();
    expect(out).toEqual([{ id: "demo-free", status: "collision", with: "demo-free" }]);
    expect(h.calls).toEqual([]);
  });

  test("skips a row whose connection already exists under another name", () => {
    const h = harness({
      existing: () => [
        { name: "kilo-free", baseUrl: "HTTPS://Demo.Example/api/gateway/", api: "openai-completions" },
      ],
    });
    const out = createTableRegistrar(h.pi, [row()], h.host).sync();
    expect(out).toEqual([{ id: "demo-free", status: "duplicate", of: "kilo-free" }]);
    expect(h.calls).toEqual([]);
  });

  test("the same endpoint with another api is a different connection", () => {
    const h = harness({
      existing: () => [{ name: "x", baseUrl: "https://demo.example/api/gateway", api: "anthropic-messages" }],
    });
    const out = createTableRegistrar(h.pi, [row()], h.host).sync();
    expect(out[0]!.status).toBe("registered");
  });

  test("turning a row off unregisters only what the registrar registered", () => {
    let enabled = true;
    const h = harness({ isEnabled: () => enabled });
    const reg = createTableRegistrar(
      h.pi,
      [row({ id: "a-free" }), row({ id: "b-free", baseUrl: "https://b.example" })],
      h.host,
    );
    reg.sync();
    enabled = false;
    const out = reg.sync();
    expect(out.map((o) => o.status)).toEqual(["unregistered", "unregistered"]);
    expect(h.calls.filter((c) => c.startsWith("unregister"))).toEqual(["unregister:a-free", "unregister:b-free"]);
  });

  test("a disabled row that was never registered is not unregistered", () => {
    const h = harness({ isEnabled: () => false });
    createTableRegistrar(h.pi, [row()], h.host).sync();
    expect(h.calls).toEqual([]);
  });

  test("dispose unregisters everything the registrar registered", () => {
    const h = harness();
    const reg = createTableRegistrar(h.pi, [row()], h.host);
    reg.sync();
    reg.dispose();
    expect(h.calls).toEqual(["register:demo-free", "unregister:demo-free"]);
  });
});

describe("createTableRegistrar: discovery", () => {
  const listing = (entries: unknown[]) => JSON.stringify({ data: entries });
  const discovering = (fetchImpl: typeof fetch, over: Partial<ProviderRow> = {}) => {
    const h = harness({ fetch: fetchImpl });
    createTableRegistrar(
      h.pi,
      [
        row({
          models: undefined,
          discovery: {
            path: "/models",
            sendAuthorization: true,
            select: (e) => {
              const entry = e as { id?: string; isFree?: boolean };
              return entry.isFree === true && entry.id ? model(entry.id) : undefined;
            },
          },
          ...over,
        }),
      ],
      h.host,
    ).sync();
    return h.registered.get("demo-free")!;
  };

  test("a discovery row has no static models and a live fetcher", () => {
    const config = discovering((async () => new Response(listing([]))) as unknown as typeof fetch);
    expect(config.models).toBeUndefined();
    expect(typeof config.fetchDynamicModels).toBe("function");
  });

  test("requests base URL plus path and keeps only the selected entries", async () => {
    const seen: { url: string; auth: string | null }[] = [];
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      seen.push({ url, auth: new Headers(init?.headers).get("authorization") });
      return new Response(
        listing([{ id: "free/a", isFree: true }, { id: "paid/b", isFree: false }, { id: "no-flag/c" }]),
      );
    }) as unknown as typeof fetch;
    const config = discovering(fetchImpl);
    const models = await config.fetchDynamicModels!("anonymous");
    expect(models.map((m) => m.id)).toEqual(["free/a"]);
    expect(seen).toEqual([{ url: "https://demo.example/api/gateway/models", auth: "Bearer anonymous" }]);
  });

  test("a non-200 answer throws instead of returning an empty list", async () => {
    const config = discovering((async () => new Response("no", { status: 503 })) as unknown as typeof fetch);
    await expect(config.fetchDynamicModels!("anonymous")).rejects.toThrow(/503/);
  });

  test("a network failure throws", async () => {
    const config = discovering((async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch);
    await expect(config.fetchDynamicModels!(undefined)).rejects.toThrow(/offline/);
  });

  test("a body that is not a listing throws", async () => {
    const config = discovering((async () => new Response("<html>")) as unknown as typeof fetch);
    await expect(config.fetchDynamicModels!(undefined)).rejects.toThrow();
  });

  test("sends no Authorization header unless the row asks for it", async () => {
    let auth: string | null = "unset";
    const fetchImpl = (async (_u: string, init?: RequestInit) => {
      auth = new Headers(init?.headers).get("authorization");
      return new Response(listing([]));
    }) as unknown as typeof fetch;
    const config = discovering(fetchImpl, {
      discovery: { path: "/models", select: () => undefined },
    });
    await config.fetchDynamicModels!("anonymous");
    expect(auth).toBeNull();
  });
});
