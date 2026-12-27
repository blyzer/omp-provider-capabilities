#!/usr/bin/env node
/**
 * A small ACP v1 agent for the tests. The prompt picks what it does; unknown
 * methods get "Method not found", as in the real agents.
 */
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

const send = (message) => process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", ...message })}\n`);
/** The session in use: a new one gets this id, a reopened one keeps its own. */
let current = process.env.MOCK_ACP_SESSION ?? "remote-1";
const update = (body, sessionId = current) => send({ method: "session/update", params: { sessionId, update: body } });
const say = (text, messageId) =>
	update({ sessionUpdate: "agent_message_chunk", content: { type: "text", text }, ...(messageId ? { messageId } : {}) });

const waiting = new Map();
let nextId = 100;
if (process.env.MOCK_ACP_STUBBORN === "all") process.on("SIGTERM", () => {});
let cancelTurn = () => {};
let model = "small";

async function prompt(id, text) {
	const end = (stopReason, extra = {}) => send({ id, result: { stopReason, ...extra } });
	if (text === "tools") {
		say("Let me look.");
		update({ sessionUpdate: "tool_call", toolCallId: "t1", title: "Read file", status: "pending", rawInput: { path: "a.ts" } });
		update({ sessionUpdate: "tool_call_update", toolCallId: "t1", status: "completed" });
		say("The answer ");
		say("is 42 — ✅.");
		return end("end_turn", { usage: { inputTokens: 7, outputTokens: 3 } });
	}
	if (text === "permission") {
		const rpcId = nextId++;
		send({
			id: rpcId,
			method: "session/request_permission",
			params: {
				sessionId: current,
				toolCall: { toolCallId: "t2", title: "rm -rf build" },
				options: [
					{ optionId: "always", name: "Always", kind: "allow_always" },
					{ optionId: "yes", name: "Yes", kind: "allow_once" },
					{ optionId: "no", name: "No", kind: "reject_once" },
				],
			},
		});
		const result = await new Promise((resolve) => waiting.set(rpcId, resolve));
		say(`outcome: ${JSON.stringify(result.outcome)}`);
		return end("end_turn");
	}
	if (text === "hang") {
		say("Working");
		await new Promise((resolve) => (cancelTurn = resolve));
		return end("cancelled");
	}
	if (text === "cut") {
		say("Half an ans");
		return end("max_tokens");
	}
	if (text === "crash") {
		say("Uh");
		process.stderr.write("out of memory\n");
		return setTimeout(() => process.exit(3), 20);
	}
	if (text === "big-exit") {
		say("x".repeat(300_000));
		process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, result: { stopReason: "end_turn" } })}\n`, () => process.exit(0));
		return;
	}
	if (text === "unknown-request") {
		const rpcId = nextId++;
		send({ id: rpcId, method: "fs/read_text_file", params: {} });
		const { error } = await new Promise((resolve) => waiting.set(rpcId, resolve));
		say(`error ${error.code}`);
		return end("end_turn");
	}
	if (text === "helper") {
		// Like an MCP server that shares stderr and ignores a closed stdin.
		const helper = spawn("sleep", ["20"], { stdio: ["ignore", "ignore", "inherit"] });
		say(String(helper.pid));
		return end("end_turn");
	}
	if (text === "slow") {
		await new Promise((resolve) => setTimeout(resolve, 400));
		say("late");
		return end("end_turn");
	}
	if (text === "messages") {
		say("first", "m1");
		say("sec", "m2");
		say("ond", "m2");
		update({ sessionUpdate: "agent_message_chunk", content: { type: "text", text: "other session" } }, "remote-2");
		return end("end_turn");
	}
	say(`${text} (${model})`);
	end("end_turn");
}

createInterface({ input: process.stdin }).on("line", async (line) => {
	const { id, method, params, result } = JSON.parse(line);
	if (!method) return waiting.get(id)?.(result ?? JSON.parse(line));
	switch (method) {
		case "initialize":
			if (process.env.MOCK_ACP_DELAY) await new Promise((resolve) => setTimeout(resolve, Number(process.env.MOCK_ACP_DELAY)));
			return send({
				id,
				result: {
					protocolVersion: Number(process.env.MOCK_ACP_VERSION ?? 1),
					agentCapabilities: { loadSession: true, sessionCapabilities: process.env.MOCK_ACP_LOAD ? {} : { resume: {} } },
				},
			});
		case "session/new":
			if (process.env.MOCK_ACP_AUTH) return send({ id, error: { code: -32000, message: "Authentication required" } });
			if (!params.cwd?.startsWith("/") || !Array.isArray(params.mcpServers)) {
				return send({ id, error: { code: -32602, message: "Invalid params" } });
			}
			if (process.env.MOCK_ACP_MODELS) {
				return send({ id, result: { sessionId: current, models: { currentModelId: model, availableModels: [{ modelId: "vendor/large", name: "Large" }] } } });
			}
			return send({
				id,
				result: {
					sessionId: current,
					configOptions: [
						{
							id: "model",
							name: "Model",
							category: "model",
							type: "select",
							currentValue: model,
							options: [{ group: "g", name: "G", options: [{ value: "vendor/small", name: "Small" }, { value: "vendor/large", name: "Large" }] }],
						},
					],
				},
			});
		case "session/set_config_option":
			model = params.value;
			return send({ id, result: { configOptions: [] } });
		case "session/set_model":
			model = params.modelId;
			return send({ id, result: {} });
		case "session/load":
			current = params.sessionId;
			say("old answer");
			return send({ id, result: {} });
		case "session/resume":
			current = params.sessionId;
			return send({ id, result: {} });
		case "session/prompt":
			if (params.sessionId !== current) return send({ id, error: { code: -32602, message: "Unknown session" } });
			return void prompt(id, params.prompt[0].text);
		case "session/cancel":
			return cancelTurn();
		default:
			if (id !== undefined) send({ id, error: { code: -32601, message: "Method not found" } });
	}
}).on("close", () => {
	// Some agents only stop on a signal.
	if (process.env.MOCK_ACP_STUBBORN) setInterval(() => {}, 1000);
	else process.exit(0);
});
