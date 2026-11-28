/**
 * The Kilo row against a local mock server that answers like the gateway's listing, with the
 * real `fetch`. Fake data only; no network beyond loopback.
 */
import { createTableRegistrar, type ProviderConfig } from "@omp-provider-capabilities/core";
import { KILO_ROW } from "../packages/anonymous-providers/src/rows";

const entry = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  name: id,
  context_length: 100000,
  architecture: { input_modalities: ["text"], output_modalities: ["text"] },
  top_provider: { context_length: 100000, max_completion_tokens: 4096 },
  isFree: true,
  mayTrainOnYourPrompts: true,
  ...over,
});

const LISTING = {
  data: [
    entry("acme/free-one:free"),
    entry("acme/paid-two", { isFree: false }),
    entry("acme/free-image:free", { architecture: { input_modalities: ["text"], output_modalities: ["image"] } }),
    entry("acme/zero-price-not-free", { isFree: false, pricing: { prompt: "0", completion: "0" } }),
    entry("acme/free-three:free", { mayTrainOnYourPrompts: false }),
  ],
};

let server: Bun.Server;
let requests: { path: string; auth: string | null }[] = [];
let mode: "ok" | "hold" | "down" | "html" = "ok";
/** Releases the requests the server is holding in "hold" mode. */
let release: () => void = () => {};

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    async fetch(req) {
      const url = new URL(req.url);
      requests.push({ path: url.pathname, auth: req.headers.get("authorization") });
      if (mode === "down") return new Response("unavailable", { status: 503 });
      if (mode === "html") return new Response("<html>", { headers: { "content-type": "text/html" } });
      if (mode === "hold") await new Promise<void>((resolve) => (release = resolve));
      return Response.json(LISTING);
    },
  });
});

afterAll(() => server.stop(true));

beforeEach(() => {
  requests = [];
  mode = "ok";
});

function registeredConfig(timeoutMs?: number): ProviderConfig {
  const row = {
    ...KILO_ROW,
    baseUrl: `http://127.0.0.1:${server.port}/api/gateway`,
    discovery: { ...KILO_ROW.discovery!, ...(timeoutMs ? { timeoutMs } : {}) },
  };
  let config: ProviderConfig | undefined;
  createTableRegistrar(
    { registerProvider: (_n, c) => void (config = c), unregisterProvider: () => {} },
    [row],
    { isEnabled: () => true, existing: () => [], fetch, notify: () => {} },
  ).sync();
  return config!;
}

describe("Kilo row against a mock server", () => {
  test("lists only the free text models, in the listing's order", async () => {
    const models = await registeredConfig().fetchDynamicModels!("anonymous");
    expect(models.map((m) => m.id)).toEqual(["acme/free-one:free", "acme/free-three:free"]);
  });

  test("asks for base URL plus /models with the public sentinel", async () => {
    await registeredConfig().fetchDynamicModels!("anonymous");
    expect(requests).toEqual([{ path: "/api/gateway/models", auth: "Bearer anonymous" }]);
  });

  test("a paid model never appears, even with a zero price", async () => {
    const models = await registeredConfig().fetchDynamicModels!("anonymous");
    expect(models.some((m) => m.id.includes("paid") || m.id.includes("zero-price"))).toBe(false);
  });

  test("carries the training warning only where the listing says so", async () => {
    const models = await registeredConfig().fetchDynamicModels!("anonymous");
    expect(models[0]!.name).toContain("may train on prompts");
    expect(models[1]!.name).not.toContain("train");
  });

  test("an unavailable server is an error, not an empty catalogue", async () => {
    mode = "down";
    await expect(registeredConfig().fetchDynamicModels!("anonymous")).rejects.toThrow(/503/);
  });

  test("an answer that is not a listing is an error", async () => {
    mode = "html";
    await expect(registeredConfig().fetchDynamicModels!("anonymous")).rejects.toThrow();
  });

  test("a server that never answers is cut off by the row's timeout", async () => {
    mode = "hold";
    try {
      await expect(registeredConfig(100).fetchDynamicModels!("anonymous")).rejects.toThrow();
    } finally {
      release();
    }
  });
});
