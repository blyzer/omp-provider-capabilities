/**
 * Guards against shipping model ids that their makers have retired.
 * Extend RETIRED when a maker shuts a model down.
 */

import { describe, expect, test } from "bun:test";
import { Glob } from "bun";
import { join } from "node:path";

const RETIRED = [
  /claude-(sonnet|opus|haiku)-(4-2025|3-)/,
  /anthropic\/claude-sonnet-4"/,
  /"gpt-4o/,
  /"grok-4"/,
  /"gemini-2\.0-/,
  /"kimi-k2/,
  /Llama-3\.3-70B-Instruct-Turbo/,
  /llama-3-8b-instruct/,
];

describe("model defaults", () => {
  test("package sources name no retired models", async () => {
    const root = join(import.meta.dir, "..", "packages");
    const hits: string[] = [];
    for await (const file of new Glob("*/src/**/*.ts").scan(root)) {
      const text = await Bun.file(join(root, file)).text();
      for (const pattern of RETIRED) {
        if (pattern.test(text)) hits.push(`${file}: ${pattern}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
