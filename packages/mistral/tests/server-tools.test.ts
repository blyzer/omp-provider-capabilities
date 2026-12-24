import { describe, expect, test } from "bun:test";
import { buildMistralConversation, buildMistralServerTools } from "../src/index.js";

describe("buildMistralServerTools", () => {
  test("emits selected agent tools", () => {
    expect(
      buildMistralServerTools({
        codeExecution: true,
        webSearch: false,
        imageGen: true,
        libraryIds: ["lib_1"],
        connectorIds: ["my_deepwiki"],
      }),
    ).toEqual([
      { type: "code_interpreter" },
      { type: "image_generation" },
      { type: "document_library", library_ids: ["lib_1"] },
      { type: "connector", connector_id: "my_deepwiki" },
    ]);
  });

  test("moves system messages to instructions and stores nothing", () => {
    expect(
      buildMistralConversation(
        [
          { role: "system", content: "Be brief." },
          { role: "user", content: "hi" },
        ],
        "mistral-large-latest",
        { codeExecution: false, webSearch: false, imageGen: false },
      ),
    ).toEqual({
      model: "mistral-large-latest",
      inputs: [{ role: "user", content: "hi" }],
      store: false,
      instructions: "Be brief.",
    });
  });
});
