/**
 * Tests for JSON-RPC transport and ACP protocol client.
 *
 * Uses child_process.spawn with a mock ACP server process to test
 * the protocol layer. This avoids Bun's stream compatibility issues
 * where data events don't fire on push().
 */

import { describe, test, expect } from "bun:test";
/// <reference types="bun" />
import { spawn, type ChildProcess } from "node:child_process";
import { JsonRpcTransport, JsonRpcErrorCode } from "../../src/protocol/jsonrpc";
import { AcpClient, AcpSessionState } from "../../src/protocol/acp";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const MOCK_SERVER = join(__dirname, "mock-acp-server.ts");

// ============================================================================
// Helper: Spawn mock server
// ============================================================================

interface MockServerHandle {
  child: ChildProcess;
  config: Record<string, unknown>;
}

function spawnMockServer(config: Record<string, unknown> = {}): MockServerHandle {
  const child = spawn("bun", ["run", MOCK_SERVER], {
    stdio: ["pipe", "pipe", "pipe"],
    env: {
      ...globalThis.process.env,
      MOCK_CONFIG: JSON.stringify(config),
    },
  });
  return { child, config };
}

function waitForMs(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/** Wait until predicate is true, or fail after timeout (CI-safe vs fixed sleeps). */
async function waitUntil(
  predicate: () => boolean,
  timeoutMs = 2000,
  intervalMs = 10,
): Promise<void> {
  const start = Date.now();
  while (!predicate()) {
    if (Date.now() - start > timeoutMs) {
      throw new Error(`waitUntil timed out after ${timeoutMs}ms`);
    }
    await waitForMs(intervalMs);
  }
}

/** Resolve when `event` fires once, or reject on timeout. */
function onceEvent(
  emitter: { on: (event: string, listener: (...args: never[]) => void) => void },
  event: string,
  timeoutMs = 2000,
): Promise<unknown[]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for "${event}" after ${timeoutMs}ms`));
    }, timeoutMs);
    emitter.on(event, ((...args: unknown[]) => {
      clearTimeout(timer);
      resolve(args);
    }) as (...args: never[]) => void);
  });
}

// ============================================================================
// JSON-RPC Transport Tests
// ============================================================================

describe("JsonRpcTransport", () => {
  test("creates with correct configuration", () => {
    const handle = spawnMockServer();
    const transport = new JsonRpcTransport({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
      requestTimeout: 5000,
    });

    expect(transport.requestTimeout).toBe(5000);
    expect(transport.closed).toBe(false);
    transport.close();
    handle.child.kill();
  });

  test("rejects requests on closed transport", async () => {
    const handle = spawnMockServer();
    const transport = new JsonRpcTransport({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
      requestTimeout: 5000,
    });
    transport.close();

    expect(transport.closed).toBe(true);
    await expect(transport.request("test/method", {})).rejects.toThrow(
      "Transport is closed"
    );
    handle.child.kill();
  });

  test("emits close event", () => {
    const handle = spawnMockServer();
    const transport = new JsonRpcTransport({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
      requestTimeout: 5000,
    });

    let closed = false;
    transport.on("close", () => {
      closed = true;
    });

    transport.close();
    expect(closed).toBe(true);
    handle.child.kill();
  });

  test("has correct default values", () => {
    const handle = spawnMockServer();
    const transport = new JsonRpcTransport({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });
    expect(transport.requestTimeout).toBe(30_000);
    expect(transport.maxMessageSize).toBe(10 * 1024 * 1024);
    transport.close();
    handle.child.kill();
  });

  test("sends request and receives response from mock server", async () => {
    const handle = spawnMockServer();
    const transport = new JsonRpcTransport({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
      requestTimeout: 5000,
    });

    await waitForMs(50); // Let server start

    const result = await transport.request("initialize", {
      protocolVersion: "1.0",
      clientInfo: { name: "test", version: "1.0" },
    });

    expect(result).toHaveProperty("capabilities");
    expect(result).toHaveProperty("serverInfo");

    transport.close();
    handle.child.kill();
  });

  test("rejects pending requests on close", async () => {
    const handle = spawnMockServer();
    const transport = new JsonRpcTransport({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
      requestTimeout: 100,
    });

    const promise = transport.request("test/timeout", {});
    transport.close();

    await expect(promise).rejects.toEqual({
      code: JsonRpcErrorCode.InternalError,
      message: "Transport closed",
    });
    handle.child.kill();
  });
});

// ============================================================================
// ACP Client Tests
// ============================================================================

describe("AcpClient", () => {
  test("creates client with correct initial state", () => {
    const handle = spawnMockServer();
    const client = new AcpClient({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });

    expect(client.sessionId).toBeNull();
    expect(client.state).toBe(AcpSessionState.Created);
    expect(client.capabilities).toBeNull();

    client.close();
    handle.child.kill();
  });

  test("initializes and negotiates capabilities", async () => {
    const handle = spawnMockServer();
    const client = new AcpClient({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });

    await waitForMs(50);
    const caps = await client.initialize();

    expect(caps.sessions).toBe(true);
    expect(caps.resume).toBe(true);
    expect(caps.cancellation).toBe(true);

    client.close();
    handle.child.kill();
  });

  test("creates a session", async () => {
    const handle = spawnMockServer();
    const client = new AcpClient({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });

    await waitForMs(50);
    await client.initialize();
    const session = await client.createSession({ model: "test-model" });

    expect(session.sessionId).toBe("mock-session-123");
    expect(client.sessionId).toBe("mock-session-123");
    expect(client.state).toBe(AcpSessionState.Running);

    client.close();
    handle.child.kill();
  });

  test("throws when sending prompt without session", async () => {
    const handle = spawnMockServer();
    const client = new AcpClient({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });

    await expect(client.sendPrompt("test")).rejects.toThrow(
      "No active session"
    );

    client.close();
    handle.child.kill();
  });

  test("throws when responding to tool without session", async () => {
    const handle = spawnMockServer();
    const client = new AcpClient({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });

    await expect(client.respondTool("tool-1", "output")).rejects.toThrow(
      "No active session"
    );

    client.close();
    handle.child.kill();
  });

  test("throws when responding to permission without session", async () => {
    const handle = spawnMockServer();
    const client = new AcpClient({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });

    await expect(client.respondPermission("perm-1", true)).rejects.toThrow(
      "No active session"
    );

    client.close();
    handle.child.kill();
  });

  test("throws when cancelling without session", async () => {
    const handle = spawnMockServer();
    const client = new AcpClient({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });

    await expect(client.cancel()).rejects.toThrow(
      "No active session"
    );

    client.close();
    handle.child.kill();
  });

  test("handles text notifications from server", async () => {
    // Delay > spawn/listener attach so the event is not missed (pipe race).
    const handle = spawnMockServer({
      notifications: [
        { method: "session/text", params: { text: "Hello, world!" }, delay: 150 },
      ],
    });
    const client = new AcpClient({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });

    const texts: string[] = [];
    const gotText = onceEvent(client, "text");
    client.on("text", (text: string) => {
      texts.push(text);
    });

    await gotText;
    expect(texts).toContain("Hello, world!");

    client.close();
    handle.child.kill();
  });

  test("handles session state notifications", async () => {
    const handle = spawnMockServer({
      notifications: [
        { method: "session/state", params: { state: "completed" }, delay: 150 },
      ],
    });
    const client = new AcpClient({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });

    await waitUntil(() => client.state === AcpSessionState.Completed);
    expect(client.state).toBe(AcpSessionState.Completed);

    client.close();
    handle.child.kill();
  });

  test("handles session completed notification", async () => {
    const handle = spawnMockServer({
      notifications: [
        { method: "session/completed", delay: 150 },
      ],
    });
    const client = new AcpClient({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });

    // Register before the delayed notification fires (mock delay 150ms).
    const completed = onceEvent(client, "session_completed");
    await completed;

    expect(client.state).toBe(AcpSessionState.Completed);

    client.close();
    handle.child.kill();
  });

  test("handles session failed notification", async () => {
    const handle = spawnMockServer({
      notifications: [
        { method: "session/failed", params: { error: "Something went wrong" }, delay: 150 },
      ],
    });
    const client = new AcpClient({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });

    const failedArgs = onceEvent(client, "session_failed");
    const [failedError] = (await failedArgs) as [string];

    expect(failedError).toBe("Something went wrong");
    expect(client.state).toBe(AcpSessionState.Failed);

    client.close();
    handle.child.kill();
  });

  test("handles tool_use notifications", async () => {
    const handle = spawnMockServer({
      notifications: [
        {
          method: "session/tool_use",
          params: {
            toolCallId: "tool-123",
            name: "read_file",
            input: { path: "/tmp/test.txt" },
          },
          delay: 150,
        },
      ],
    });
    const client = new AcpClient({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });

    const toolArgs = onceEvent(client, "tool_use");
    const [data] = (await toolArgs) as [{ toolCall: { toolCallId: string; name: string } }];
    expect(data.toolCall.toolCallId).toBe("tool-123");
    expect(data.toolCall.name).toBe("read_file");

    client.close();
    handle.child.kill();
  });

  test("handles permission_requested notifications", async () => {
    const handle = spawnMockServer({
      notifications: [
        {
          method: "session/permission",
          params: {
            permissionId: "perm-456",
            type: "file_write",
            description: "Write to /tmp/test.txt",
          },
          delay: 150,
        },
      ],
    });
    const client = new AcpClient({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });

    const permArgs = onceEvent(client, "permission_requested");
    const [data] = (await permArgs) as [
      { permission: { permissionId: string; type: string } },
    ];
    expect(data.permission.permissionId).toBe("perm-456");
    expect(data.permission.type).toBe("file_write");

    client.close();
    handle.child.kill();
  });

  test("close clears session ID", async () => {
    const handle = spawnMockServer();
    const client = new AcpClient({
      readStream: handle.child.stdout!,
      writeStream: handle.child.stdin!,
    });

    await waitForMs(50);
    await client.initialize();
    await client.createSession();

    expect(client.sessionId).toBe("mock-session-123");

    await client.close();

    expect(client.sessionId).toBeNull();
    handle.child.kill();
  });
});
