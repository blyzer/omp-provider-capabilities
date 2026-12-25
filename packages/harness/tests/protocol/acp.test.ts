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
import { AcpClient } from "../../src/protocol/acp";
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

    await expect(promise).rejects.toMatchObject({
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
  async function connect(env: Record<string, string> = {}) {
    const child = spawn("node", [join(__dirname, "mock-acp-agent.mjs")], {
      stdio: ["pipe", "pipe", "inherit"],
      env: { PATH: process.env.PATH ?? "", ...env },
    });
    const client = new AcpClient({ readStream: child.stdout!, writeStream: child.stdin!, requestTimeout: 5000 });
    const texts: string[] = [];
    client.on("text", (text: string) => texts.push(text));
    return { child, client, texts, [Symbol.dispose]: () => void client.close().then(() => child.kill()) };
  }

  test("starts a session and returns how the prompt ended", async () => {
    using agent = await connect();
    expect((await agent.client.initialize()).loadSession).toBe(true);
    expect(await agent.client.createSession({ cwd: "/tmp" })).toEqual({ sessionId: "remote-1" });
    expect(await agent.client.sendPrompt("hello")).toEqual({ stopReason: "end_turn" });
    expect(agent.texts).toEqual(["hello (small)"]);
  });

  test("rejects an agent that speaks another version", async () => {
    using agent = await connect({ MOCK_ACP_VERSION: "2" });
    await expect(agent.client.initialize()).rejects.toThrow("version 2");
  });

  test("selects a model by value, by name or by its last part", async () => {
    for (const model of ["vendor/large", "Large", "large"]) {
      using agent = await connect();
      await agent.client.initialize();
      await agent.client.createSession({ cwd: "/tmp", model });
      await agent.client.sendPrompt("hi");
      expect(agent.texts).toEqual(["hi (vendor/large)"]);
    }
  });

  test("names the available models when the model is unknown", async () => {
    using agent = await connect();
    await agent.client.initialize();
    await expect(agent.client.createSession({ cwd: "/tmp", model: "huge" })).rejects.toThrow("vendor/small, vendor/large");
  });

  test("a prompt is not bound by the request timeout", async () => {
    using agent = await connect();
    await agent.client.initialize();
    await agent.client.createSession({ cwd: "/tmp" });
    // The turn takes 400 ms.
    (agent.client as any)._transport.requestTimeout = 50;
    expect((await agent.client.sendPrompt("slow")).stopReason).toBe("end_turn");
  });

  test("picks the narrowest permission option", async () => {
    for (const [granted, optionId] of [[true, "yes"], [false, "no"]] as const) {
      using agent = await connect();
      await agent.client.initialize();
      await agent.client.createSession({ cwd: "/tmp" });
      agent.client.on("permission_requested", ({ permission }) => {
        expect(permission.title).toBe("rm -rf build");
        void agent.client.respondPermission(permission.permissionId, granted);
      });
      await agent.client.sendPrompt("permission");
      expect(agent.texts.join("")).toContain(`"optionId":"${optionId}"`);
    }
  });

  test("declines a permission nobody listens for", async () => {
    using agent = await connect();
    await agent.client.initialize();
    await agent.client.createSession({ cwd: "/tmp" });
    await agent.client.sendPrompt("permission");
    expect(agent.texts.join("")).toContain('"optionId":"no"');
  });

  test("cancel ends the prompt as cancelled", async () => {
    using agent = await connect();
    await agent.client.initialize();
    await agent.client.createSession({ cwd: "/tmp" });
    const prompt = agent.client.sendPrompt("hang");
    agent.client.once("text", () => void agent.client.cancel());
    expect((await prompt).stopReason).toBe("cancelled");
  });

  test("needs a session before a prompt, a permission or a cancel", async () => {
    using agent = await connect();
    for (const call of [agent.client.sendPrompt("x"), agent.client.respondPermission("1", true), agent.client.cancel()]) {
      await expect(call).rejects.toThrow("No active session");
    }
  });

  test("keeps characters that are split between two chunks", async () => {
    const { PassThrough } = await import("node:stream");
    const readStream = new PassThrough();
    const transport = new JsonRpcTransport({ readStream, writeStream: new PassThrough() });
    const received = new Promise<any>((resolve) => transport.on("notification", resolve));
    const bytes = Buffer.from(`${JSON.stringify({ jsonrpc: "2.0", method: "m", params: "✅" })}\n`);
    const middle = bytes.indexOf(0xe2) + 1;
    readStream.write(bytes.subarray(0, middle));
    readStream.write(bytes.subarray(middle));
    expect((await received).params).toBe("✅");
    transport.close();
  });
});
