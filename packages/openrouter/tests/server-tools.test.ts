import { describe, expect, test } from "bun:test";
import { buildOpenRouterServerTools } from "../src/index.js";

describe("buildOpenRouterServerTools", () => {
  test("emits opt-in shell and web_search", () => {
    expect(
      buildOpenRouterServerTools({
        shell: true,
        webSearch: true,
      }),
    ).toEqual([{ type: "shell" }, { type: "web_search" }]);
  });

  test("defaults empty for soft-prefer OMP paths", () => {
    expect(buildOpenRouterServerTools({ shell: false, webSearch: false })).toEqual([]);
  });
});
