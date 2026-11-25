import { describe, test, expect } from "bun:test";
import { AntigravityAdapter, createAntigravityAdapter } from "../src/antigravity.js";

describe("AntigravityAdapter (deprecated shim → google-adk)", () => {
	test("re-exports Google ADK adapter under legacy names", () => {
		const adapter = createAntigravityAdapter();
		expect(adapter).toBeInstanceOf(AntigravityAdapter);
		// Underlying identity is google-adk after the rescue rename
		expect(adapter.id).toBe("google-adk");
		expect(adapter.name).toBe("Google ADK");
	});

	test("capabilities come from google-adk", () => {
		const caps = new AntigravityAdapter().capabilities();
		expect(caps.protocol).toBe("sdk");
		expect(caps.structuredEvents).toBe(true);
	});
});
