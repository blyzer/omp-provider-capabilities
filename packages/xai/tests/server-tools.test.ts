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
        collectionIds: ["col_1"],
        imageGeneration: true,
        mcpServers: [{ serverLabel: "docs", serverUrl: "https://example.com/mcp", allowedTools: ["search"] }],
      }),
    ).toEqual([
      { type: "web_search" },
      { type: "x_search" },
      { type: "code_interpreter" },
      { type: "file_search", vector_store_ids: ["col_1"] },
      { type: "image_generation" },
      {
        type: "mcp",
        server_label: "docs",
        server_url: "https://example.com/mcp",
        allowed_tools: ["search"],
      },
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
