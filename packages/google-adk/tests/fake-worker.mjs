/** The real worker with offline models. */
import { writeFileSync } from "node:fs";
import * as adk from "@google/adk";

const usageMetadata = { promptTokenCount: 10, candidatesTokenCount: 5, thoughtsTokenCount: 7, totalTokenCount: 22 };
const say = (text, extra = {}) => ({ content: { role: "model", parts: [{ text }] }, usageMetadata, ...extra });
let toolCalled = false;

/** Offline models, registered with the real SDK. */
class FakeLlm extends adk.BaseLlm {
	static supportedModels = [/fake-.*/];
	async *generateContentAsync() {
		switch (this.model) {
			case "fake-ok":
				yield say("Hello");
				return;
			case "fake-partial":
				yield say("Hel", { partial: true });
				yield say("lo", { partial: true });
				yield say("Hello");
				return;
			case "fake-error-event":
				yield { errorCode: "SAFETY", errorMessage: "blocked" };
				return;
			case "fake-cut":
				yield say("Half", { finishReason: "MAX_TOKENS" });
				return;
			case "fake-hung":
				writeFileSync(process.env.ADK_TEST_PID, String(process.pid));
				await new Promise((resolve) => setTimeout(resolve, 60_000));
				return;
			case "fake-throw":
				throw new Error("bad key");
			case "fake-tool":
				if (toolCalled) yield say("done");
				else yield { content: { role: "model", parts: [{ functionCall: { id: "c1", name: "write_file", args: {} } }] }, usageMetadata };
				toolCalled = true;
				return;
		}
	}
	async connect() {
		throw new Error("not used");
	}
}
adk.LLMRegistry.register(FakeLlm);
await import("../src/worker.mjs");
