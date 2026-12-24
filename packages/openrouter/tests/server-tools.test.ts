import { describe, expect, test } from "bun:test";
import { buildOpenRouterServerTools } from "../src/index.js";

describe("buildOpenRouterServerTools", () => {
  test("emits opt-in shell and web_search", () => {
    expect(
      buildOpenRouterServerTools({
        shell: true,
        webSearch: true,
      }),
    ).toEqual([
      { type: "openrouter:shell", parameters: { engine: "openrouter" } },
      { type: "openrouter:web_search" },
    ]);
  });

  test("emits advisor and subagent with their models", () => {
    expect(
      buildOpenRouterServerTools({
        shell: false,
        webSearch: false,
        webFetch: true,
        imageGeneration: true,
        fusion: true,
        advisorModel: "~anthropic/claude-opus-latest",
        subagentModel: "~anthropic/claude-haiku-latest",
      }),
    ).toEqual([
      { type: "openrouter:web_fetch" },
      { type: "openrouter:image_generation" },
      { type: "openrouter:fusion" },
      { type: "openrouter:advisor", parameters: { model: "~anthropic/claude-opus-latest" } },
      { type: "openrouter:subagent", parameters: { model: "~anthropic/claude-haiku-latest" } },
    ]);
  });

  test("defaults empty for soft-prefer OMP paths", () => {
    expect(buildOpenRouterServerTools({ shell: false, webSearch: false })).toEqual([]);
  });
});
