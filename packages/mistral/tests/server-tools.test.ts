import { describe, expect, test } from "bun:test";
import { buildMistralServerTools } from "../src/index.js";

describe("buildMistralServerTools", () => {
  test("emits selected agent tools", () => {
    expect(
      buildMistralServerTools({
        codeExecution: true,
        webSearch: false,
        imageGen: true,
        mcp: true,
      }),
    ).toEqual([{ type: "code_execution" }, { type: "image_gen" }, { type: "mcp" }]);
  });
});
