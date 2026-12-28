/** What counts as a successful batch result, as one table with both sides of every rule. */
import { describe, expect, test } from "bun:test";
import { parseJsonl, parseResultLine, parseUsage } from "../packages/core/src/batch/client";

const line = (response: unknown, error?: unknown) => ({ custom_id: "a", response, error });
const answer = { choices: [{ message: { content: "x" } }] };

describe("OpenAI-style result lines", () => {
  test.each([
    ["status 200", line({ status_code: 200, body: answer })],
    ["status 299", line({ status_code: 299, body: answer })],
    ["no status", line({ body: answer })],
    ["error: null beside the answer", line({ status_code: 200, body: answer }, null)],
    ["error: null inside the answer", line({ status_code: 200, body: { ...answer, error: null } })],
    ["error: null on the choice", line({ status_code: 200, body: { choices: [{ ...answer.choices[0], error: null }] } })],
    ["no choices", line({ status_code: 200, body: { choices: [] } })],
    ["a body in plain text", line({ status_code: 200, body: "an error was found" })],
    ["a body that is JSON text", line({ status_code: 200, body: JSON.stringify(answer) })],
  ])("success: %s", (_name, input) => {
    expect(parseResultLine(input)).toMatchObject({ requestId: "a", success: true, response: input.response.body });
    expect(parseResultLine(input).error).toBeUndefined();
  });

  test.each([
    ["status 199", line({ status_code: 199, body: answer }), JSON.stringify(answer)],
    ["status 300", line({ status_code: 300, body: { message: "moved" } }), "moved"],
    ["status 400", line({ status_code: 400, body: { error: { message: "no" } } }), "no"],
    ["status 500 without a body", line({ status_code: 500, body: null }), "Request failed with status 500"],
    ["status 200 without a body", line({ status_code: 200 }), "Request failed with status 200"],
    ["status 200 with an error body", line({ status_code: 200, body: { error: { message: "boom" } } }), "boom"],
    ["status 200 with an error body as text", line({ status_code: 200, body: '{"error":{"message":"boom"}}' }), "boom"],
    [
      "status 200 with an error on the choice",
      line({ status_code: 200, body: { choices: [{ finish_reason: "error", error: { code: 502, message: "cut off" }, message: { content: "part" } }] } }),
      "cut off",
    ],
    ["no status and an error body", line({ body: { error: "boom" } }), "boom"],
    ["an error beside a 200 answer", line({ status_code: 200, body: answer }, { message: "expired" }), "expired"],
    ["an error without a response", line(null, { code: "batch_expired" }), "batch_expired"],
    ["an error in text", line(null, "expired"), "expired"],
    ["an error body in plain text", line({ status_code: 502, body: "bad gateway" }), "bad gateway"],
    ["nothing at all", line(null), "Request failed"],
  ])("failure: %s", (_name, input, error) => {
    expect(parseResultLine(input)).toMatchObject({ requestId: "a", success: false, error });
  });

  test("usage is read under either naming", () => {
    expect(parseUsage({ prompt_tokens: 1, completion_tokens: 2 })).toEqual({ inputTokens: 1, outputTokens: 2 });
    expect(parseUsage({ input_tokens: 1, output_tokens: 2 })).toEqual({ inputTokens: 1, outputTokens: 2 });
    expect(parseUsage({})).toEqual({ inputTokens: 0, outputTokens: 0 });
    expect(parseUsage(undefined)).toBeUndefined();
  });

  test("blank lines are skipped, a cut-off line is an error", () => {
    expect(parseJsonl('{"a":1}\n\n  \n{"a":2}\n')).toEqual([{ a: 1 }, { a: 2 }]);
    expect(() => parseJsonl('{"a":1}\n{"a"')).toThrow();
  });
});
