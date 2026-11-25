import { describe, expect, test } from "bun:test";
import { buildXaiServerTools } from "../src/index.js";

describe("buildXaiServerTools", () => {
  test("emits Responses built-in tool types", () => {
    expect(
      buildXaiServerTools({
        webSearch: true,
        xSearch: true,
        codeExecution: true,
        collectionsSearch: true,
      }),
    ).toEqual([
      { type: "web_search" },
      { type: "x_search" },
      { type: "code_execution" },
      { type: "collections_search" },
    ]);
  });

  test("returns empty when all disabled", () => {
    expect(
      buildXaiServerTools({
        webSearch: false,
        xSearch: false,
        codeExecution: false,
        collectionsSearch: false,
      }),
    ).toEqual([]);
  });
});
