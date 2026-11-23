/**
 * Mock ACP server for testing.
 *
 * Reads JSON-RPC requests from stdin and responds based on pre-configured
 * behavior. Sends notifications to stdout.
 */

import { readFileSync } from "node:fs";

// Read configuration from environment
const config = process.env.MOCK_CONFIG
  ? JSON.parse(process.env.MOCK_CONFIG)
  : {};

// Buffer incoming data
let buffer = "";
process.stdin.on("data", (chunk: Buffer) => {
  buffer += chunk.toString();
  let newlineIdx: number;
  while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
    const line = buffer.slice(0, newlineIdx).trim();
    buffer = buffer.slice(newlineIdx + 1);
    if (!line) continue;

    try {
      const msg = JSON.parse(line);
      if (msg && msg.jsonrpc === "2.0" && "id" in msg && "method" in msg) {
        handleRequest(msg as { id: unknown; method: string; params?: unknown });
      }
    } catch {
      // Ignore parse errors
    }
  }
});

function handleRequest(msg: { id: unknown; method: string; params?: unknown }): void {
  const id = msg.id;

  switch (msg.method) {
    case "initialize":
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id,
          result: {
            capabilities: config.capabilities || {
              sessions: true,
              resume: true,
              streaming: true,
              cancellation: true,
              permissions: true,
              modelSelection: true,
              mcpAttachment: false,
              structuredArtifacts: false,
              headless: true,
            },
            serverInfo: { name: "mock-acp-server", version: "1.0" },
          },
        }) + "\n"
      );
      break;

    case "session/create":
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id,
          result: {
            sessionId: config.sessionId || "mock-session-123",
            state: "running",
            capabilities: config.capabilities || {},
          },
        }) + "\n"
      );
      break;

    case "session/resume":
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id,
          result: {
            sessionId: config.sessionId || "mock-session-123",
            state: "running",
            capabilities: config.capabilities || {},
          },
        }) + "\n"
      );
      break;

    case "session/prompt":
    case "session/tool_result":
    case "session/permission":
    case "session/cancel":
    case "session/close":
      // Acknowledge
      process.stdout.write(
        JSON.stringify({ jsonrpc: "2.0", id, result: { success: true } }) + "\n"
      );
      break;

    default:
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id,
          error: { code: -32601, message: "Method not found" },
        }) + "\n"
      );
  }
}

// Send notifications if configured
if (config.notifications) {
  for (const notif of config.notifications) {
    setTimeout(() => {
      const msg: Record<string, unknown> = { jsonrpc: "2.0", method: notif.method };
      if (notif.params !== undefined && Object.keys(notif.params || {}).length > 0) {
        msg.params = notif.params;
      }
      process.stdout.write(JSON.stringify(msg) + "\n");
    }, notif.delay || 10);
  }
}

// Keep alive
process.stdin.on("end", () => {
  process.exit(0);
});
