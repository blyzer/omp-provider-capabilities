/** What each harness adapter says it can do. The flags in `EVERY` are compared here; their behaviour is not tested for each adapter. */
import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { ClaudeCodeAdapter } from "../packages/claude-code/src/claude-code";
import { CodexAdapter } from "../packages/codex/src/codex";
import { CopilotAdapter } from "../packages/copilot/src/copilot";
import { DshAdapter } from "../packages/dsh/src/dsh";
import { GoogleAdkAdapter } from "../packages/google-adk/src/google-adk";
import { GrokBuildAdapter } from "../packages/grok-build/src/grok-build";
import { AcpHarnessAdapter, type HarnessCapabilities, type HarnessDriver, type HarnessSession } from "../packages/harness/src";
import { KiloCodeAdapter } from "../packages/kilo-code/src/kilo-code";
import { KimiCodeAdapter } from "../packages/kimi-code/src/kimi-code";
import { KiroAdapter } from "../packages/kiro-harness/src/kiro";
import { MistralVibeAdapter } from "../packages/mistral-vibe/src/mistral-vibe";
import { MuseCodeAdapter } from "../packages/muse-code-harness/src/muse-code";
import { OpenCodeAdapter } from "../packages/opencode-harness/src/opencode";

type Flag = "persistentSessions" | "resumption" | "liveSteering" | "permissionHandling" | "workspaceIsolation" | "structuredOutput";
const FLAGS: Flag[] = ["persistentSessions", "resumption", "liveSteering", "permissionHandling", "workspaceIsolation", "structuredOutput"];

/** Every adapter has these. */
const EVERY = { structuredEvents: true, cancellation: true, usageReporting: true, modelSelection: true, concurrentSessions: true };

/** The flags of `FLAGS` that are `true`. ACP agents reopen a session by its remote id; see "resumption" below. */
const ACP: Flag[] = ["persistentSessions", "resumption", "permissionHandling"];
const ADAPTERS: Array<[new () => HarnessDriver, HarnessCapabilities["protocol"], Flag[]]> = [
  [ClaudeCodeAdapter, "sdk", []],
  [CodexAdapter, "sdk", []],
  [CopilotAdapter, "sdk", ["permissionHandling"]],
  [GoogleAdkAdapter, "sdk", []],
  [MuseCodeAdapter, "sdk", ["permissionHandling"]],
  [OpenCodeAdapter, "sdk", ["permissionHandling"]],
  [DshAdapter, "acp", ACP],
  [GrokBuildAdapter, "acp", ACP],
  [KiloCodeAdapter, "acp", ACP],
  [KimiCodeAdapter, "acp", ACP],
  [KiroAdapter, "acp", ACP],
  [MistralVibeAdapter, "acp", ACP],
];

const elsewhere = { id: "s", harnessId: "x", remoteId: "remote-1", state: "completed", createdAt: "", updatedAt: "" } as HarnessSession;

describe("harness capabilities", () => {
  for (const [Adapter, protocol, supported] of ADAPTERS) {
    test(`${Adapter.name} declares only what it does`, async () => {
      const adapter = new Adapter();
      const capabilities = adapter.capabilities();
      expect(FLAGS.filter((flag) => capabilities[flag])).toEqual(FLAGS.filter((flag) => supported.includes(flag)));
      expect(capabilities).toMatchObject({ ...EVERY, protocol });
      // Without resumption, a session of another instance is refused, not silently accepted.
      if (!capabilities.resumption && adapter.resume) await expect(adapter.resume(elsewhere)).rejects.toThrow("not found");
      await adapter.dispose?.();
    });
  }

  test("resumption: a second ACP adapter continues the session of the first", async () => {
    const agent = join(import.meta.dir, "../packages/harness/tests/protocol/mock-acp-agent.mjs");
    const create = () => new AcpHarnessAdapter({ id: "mock", name: "Mock", command: "node", args: [agent], prefix: "mock" });
    const [first, second] = [create(), create()];
    try {
      // A new session of the second agent would get another id.
      const session = await first.start({ task: "one", env: { MOCK_ACP_SESSION: "first-session" } });
      for await (const _ of first.events(session));
      await first.dispose();

      const resumed = await second.resume(session);
      expect(resumed.remoteId).toBe("first-session");
      await second.send(resumed, { content: "two" });
      for await (const _ of second.events(resumed));
      expect(await second.status(resumed)).toMatchObject({ state: "completed", output: "two (small)" });
    } finally {
      await Promise.all([first.dispose(), second.dispose()]);
    }
  });
});
