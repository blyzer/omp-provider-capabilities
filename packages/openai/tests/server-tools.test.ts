import { describe, expect, test } from "bun:test";
import { buildOpenAIServerTools } from "../src/index.js";

describe("buildOpenAIServerTools", () => {
  test("emits code_interpreter with auto container", () => {
    expect(
      buildOpenAIServerTools({
        codeInterpreter: true,
        webSearch: false,
        fileSearch: false,
      }),
    ).toEqual([{ type: "code_interpreter", container: { type: "auto" } }]);
  });

  test("includes optional web_search and file_search with vector stores", () => {
    const tools = buildOpenAIServerTools({
      codeInterpreter: false,
      webSearch: true,
      fileSearch: true,
      fileSearchVectorStoreIds: ["vs_1"],
    });
    expect(tools).toEqual([
      { type: "web_search" },
      { type: "file_search", vector_store_ids: ["vs_1"] },
    ]);
  });

  test("emits image_generation, hosted shell and remote mcp", () => {
    expect(
      buildOpenAIServerTools({
        codeInterpreter: false,
        webSearch: false,
        fileSearch: false,
        imageGeneration: true,
        shell: true,
        mcpServers: [{ serverLabel: "docs", serverUrl: "https://example.com/mcp" }],
      }),
    ).toEqual([
      { type: "image_generation" },
      { type: "shell", environment: { type: "container_auto" } },
      {
        type: "mcp",
        server_label: "docs",
        server_url: "https://example.com/mcp",
        require_approval: "never",
      },
    ]);
  });

  test("returns empty when all disabled", () => {
    expect(
      buildOpenAIServerTools({
        codeInterpreter: false,
        webSearch: false,
        fileSearch: false,
      }),
    ).toEqual([]);
  });
});
