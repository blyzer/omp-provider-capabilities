/**
 * Runs one ADK turn in its own process and reports it on stdout, one JSON message per line.
 *
 * Inside OMP, @google/adk shares CommonJS dependencies with every other extension, and OMP's
 * module loading changes how those behave, so importing it there fails. The request arrives
 * as the first line of stdin. Stdin stays open while the parent wants the answer.
 */
import { createInterface } from "node:readline";

/** Starts each message, so anything a library prints is not taken for one. */
const MARK = "\u001eadk ";
const report = (message) => process.stdout.write(`${MARK}${JSON.stringify(message)}\n`);

async function run({ task, model, apiKey }) {
	const sdk = await import("@google/adk");
	sdk.setLogLevel(sdk.LogLevel.ERROR);
	const agent = new sdk.LlmAgent({
		name: "omp_google_adk",
		model: apiKey ? new sdk.Gemini({ model, apiKey }) : model,
		instruction: "You are a helpful assistant. You have no tools, so answer from the task text alone.",
	});
	const user = { appName: "omp-google-adk", userId: "omp" };
	const runner = new sdk.InMemoryRunner({ agent, appName: user.appName });
	const session = await runner.sessionService.createSession(user);
	report({ type: "started" });
	const newMessage = { role: "user", parts: [{ text: task }] };
	for await (const event of runner.runAsync({ userId: user.userId, sessionId: session.id, newMessage })) {
		report({
			type: "event",
			errorCode: event.errorCode,
			errorMessage: event.errorMessage,
			finishReason: event.finishReason,
			partial: event.partial,
			usage: event.usageMetadata,
			text: sdk.stringifyContent(event),
			calls: sdk.getFunctionCalls(event),
			results: sdk.getFunctionResponses(event),
		});
	}
	report({ type: "done" });
}

const input = createInterface({ input: process.stdin });
// The parent is gone, so nobody will read the answer.
input.once("close", () => process.exit(0));
input.once("line", (line) => {
	run(JSON.parse(line)).catch((error) => {
		report({ type: "failed", error: error instanceof Error ? error.message : String(error) });
	});
});
