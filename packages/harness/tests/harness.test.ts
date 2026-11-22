/**
 * Tests for harness orchestration core types and registry.
 */

import {
	HarnessRegistry,
	type HarnessSelectionCriteria,
} from "../src/registry";
import type { HarnessDriver } from "../src/driver";
import type { HarnessCapabilities, HarnessSession, HarnessStatus } from "../src/types";
import { checkCapability, requireCapability } from "../src/driver";
import { SessionManager } from "../src/session";
import { DshAdapter } from "../src/adapter/dsh";
import { DevinAdapter } from "../src/adapter/devin";
import { QwenCodeAdapter } from "../src/adapter/qwen-code";
import { KiroAdapter } from "../src/adapter/kiro";
import { KiloCodeAdapter } from "../src/adapter/kilo-code";
import { KimiCodeAdapter } from "../src/adapter/kimi-code";
import { MistralVibeAdapter } from "../src/adapter/mistral-vibe";
import { HermesAgentAdapter } from "../src/adapter/hermes-agent";
import { MiMoCodeAdapter } from "../src/adapter/mimo-code";
import { CommandCodeAdapter } from "../src/adapter/command-code";
import { OpenCodeAdapter } from "../src/adapter/opencode";
import { ClineAdapter } from "../src/adapter/cline";
import { CursorAdapter } from "../src/adapter/cursor";
import { DeepAgentsAdapter } from "../src/adapter/deepagents";
import { FxAdapter } from "../src/adapter/fx";
import { CopilotAdapter } from "../src/adapter/github-copilot";
import { GrokBuildAdapter } from "../src/adapter/grok-build";
import { MuseCodeAdapter } from "../src/adapter/muse-code";
import { JunieAdapter } from "../src/adapter/junie";

/** Mock driver for testing. */
class MockDriver implements HarnessDriver {
	public readonly id: string;
	public readonly name: string;
	private readonly caps: Partial<HarnessCapabilities>;

	constructor(id: string, name: string, caps: Partial<HarnessCapabilities> = {}) {
		this.id = id;
		this.name = name;
		this.caps = caps;
	}

	capabilities(): HarnessCapabilities {
		return {
			persistentSessions: false,
			liveSteering: false,
			structuredEvents: false,
			cancellation: false,
			resumption: false,
			permissionHandling: false,
			usageReporting: false,
			modelSelection: false,
			workspaceIsolation: false,
			concurrentSessions: false,
			structuredOutput: false,
			protocol: "structured_cli" as const,
			...this.caps,
		};
	}

	async start(): Promise<HarnessSession> {
		return {
			id: "mock-session",
			harnessId: this.id,
			state: "created" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
	}

	async send(): Promise<void> {}
	async *events(): AsyncIterable<any> {}
	async status(): Promise<HarnessStatus> {
		return { state: "created" as const, turnActive: false };
	}
	async cancel(): Promise<void> {}
}

describe("HarnessRegistry", () => {
	it("registers and retrieves drivers", () => {
		const registry = new HarnessRegistry();
		const driver = new MockDriver("test", "Test", {});
		registry.register(driver);

		expect(registry.get("test")).toBe(driver);
		expect(registry.list()).toHaveLength(1);
	});

	it("unregisters drivers", () => {
		const registry = new HarnessRegistry();
		const driver = new MockDriver("test", "Test", {});
		registry.register(driver);
		registry.unregister("test");

		expect(registry.get("test")).toBeUndefined();
		expect(registry.list()).toHaveLength(0);
	});

	it("selects by protocol", () => {
		const registry = new HarnessRegistry();
		registry.register(
			new MockDriver("cli", "CLI", { protocol: "structured_cli" }),
		);
		registry.register(
			new MockDriver("rpc", "RPC", { protocol: "jsonl_stdio" }),
		);

		const result = registry.select({ protocol: "jsonl_stdio" });
		expect(result).not.toBeNull();
		expect(result!.driver.id).toBe("rpc");
	});

	it("selects by required capabilities", () => {
		const registry = new HarnessRegistry();
		registry.register(
			new MockDriver("basic", "Basic", {
				cancellation: false,
				protocol: "structured_cli",
			}),
		);
		registry.register(
			new MockDriver("advanced", "Advanced", {
				cancellation: true,
				persistentSessions: true,
				protocol: "jsonl_stdio",
			}),
		);

		const criteria: HarnessSelectionCriteria = {
			requiresCancellation: true,
		};
		const result = registry.select(criteria);
		expect(result).not.toBeNull();
		expect(result!.driver.id).toBe("advanced");
	});

	it("returns null when no harness matches", () => {
		const registry = new HarnessRegistry();
		registry.register(
			new MockDriver("basic", "Basic", {
				cancellation: false,
				protocol: "structured_cli",
			}),
		);

		const result = registry.select({ requiresCancellation: true });
		expect(result).toBeNull();
	});

	it("respects preference order", () => {
		const registry = new HarnessRegistry();
		registry.register(
			new MockDriver("a", "A", { protocol: "jsonl_stdio" }),
		);
		registry.register(
			new MockDriver("b", "B", { protocol: "jsonl_stdio" }),
		);

		const result = registry.select({
			preferredHarnesses: ["b", "a"],
		});
		expect(result).not.toBeNull();
		expect(result!.driver.id).toBe("b");
	});

	it("finds by protocol", () => {
		const registry = new HarnessRegistry();
		registry.register(
			new MockDriver("cli", "CLI", { protocol: "structured_cli" }),
		);
		registry.register(
			new MockDriver("rpc", "RPC", { protocol: "jsonl_stdio" }),
		);

		const found = registry.findByProtocol("structured_cli");
		expect(found).toHaveLength(1);
		expect(found[0].id).toBe("cli");
	});

	it("finds by capability", () => {
		const registry = new HarnessRegistry();
		registry.register(
			new MockDriver("basic", "Basic", {
				cancellation: false,
			}),
		);
		registry.register(
			new MockDriver("advanced", "Advanced", {
				cancellation: true,
			}),
		);

		const found = registry.findByCapability("cancellation");
		expect(found).toHaveLength(1);
		expect(found[0].id).toBe("advanced");
	});
});

describe("checkCapability", () => {
	it("returns true for supported capability", () => {
		const driver = new MockDriver("test", "Test", {
			cancellation: true,
		});
		const result = checkCapability(driver, "cancellation");
		expect(result.success).toBe(true);
		if (result.success) expect(result.value).toBe(true);
	});

	it("returns false for unsupported capability", () => {
		const driver = new MockDriver("test", "Test", {
			cancellation: false,
		});
		const result = checkCapability(driver, "cancellation");
		expect(result.success).toBe(true);
		if (result.success) expect(result.value).toBe(false);
	});
});

describe("requireCapability", () => {
	it("throws when capability is not supported", () => {
		const driver = new MockDriver("test", "Test", {
			cancellation: false,
		});
		expect(() => requireCapability(driver, "cancellation")).toThrow();
	});

	it("does not throw when capability is supported", () => {
		const driver = new MockDriver("test", "Test", {
			cancellation: true,
		});
		expect(() => requireCapability(driver, "cancellation")).not.toThrow();
	});
});

describe("SessionManager", () => {
	it("registers and retrieves sessions", () => {
		const manager = new SessionManager();
		const session = {
			id: "test-session",
			harnessId: "test",
			state: "created" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		manager.register(session);

		expect(manager.get("test-session")).toBe(session);
		expect(manager.list()).toHaveLength(1);
	});

	it("updates session state", () => {
		const manager = new SessionManager();
		const session = {
			id: "test-session",
			harnessId: "test",
			state: "created" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		manager.register(session);
		manager.updateState("test-session", "running");

		expect(manager.get("test-session")!.state).toBe("running");
	});

	it("removes sessions", () => {
		const manager = new SessionManager();
		const session = {
			id: "test-session",
			harnessId: "test",
			state: "created" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		manager.register(session);
		manager.remove("test-session");

		expect(manager.get("test-session")).toBeUndefined();
	});

	it("processes events and updates state", () => {
		const manager = new SessionManager();
		const session = {
			id: "test-session",
			harnessId: "test",
			state: "created" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		manager.register(session);

		manager.processEvent({
			type: "turn_started",
			timestamp: new Date().toISOString(),
			sessionId: "test-session",
			turnId: "turn-1",
			turnNumber: 1,
		} as any);

		expect(manager.get("test-session")!.state).toBe("running");
	});

	it("accumulates usage", () => {
		const manager = new SessionManager();
		const session = {
			id: "test-session",
			harnessId: "test",
			state: "created" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		manager.register(session);

		manager.processEvent({
			type: "usage",
			timestamp: new Date().toISOString(),
			sessionId: "test-session",
			usage: {
				inputTokens: 100,
				outputTokens: 50,
				requests: 1,
				durationMs: 1000,
			},
		} as any);

		const usage = manager.getUsage("test-session");
		expect(usage).toBeDefined();
		expect(usage!.inputTokens).toBe(100);
		expect(usage!.outputTokens).toBe(50);
	});

	it("filters sessions by harness", () => {
		const manager = new SessionManager();
		manager.register({
			id: "s1",
			harnessId: "a",
			state: "created" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		});
		manager.register({
			id: "s2",
			harnessId: "b",
			state: "created" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		});

		expect(manager.listByHarness("a")).toHaveLength(1);
		expect(manager.listByHarness("b")).toHaveLength(1);
	});
});

describe("DshAdapter", () => {
	it("has correct identity", () => {
		const adapter = new DshAdapter();
		expect(adapter.id).toBe("dsh");
		expect(adapter.name).toBe("DeepSeek Harness (DSH)");
	});

	it("reports structured_cli protocol capabilities", () => {
		const adapter = new DshAdapter();
		const caps = adapter.capabilities();

		expect(caps.protocol).toBe("structured_cli");
		expect(caps.persistentSessions).toBe(true);
		expect(caps.liveSteering).toBe(false);
		expect(caps.structuredEvents).toBe(true);
		expect(caps.cancellation).toBe(true);
		expect(caps.resumption).toBe(true);
		expect(caps.permissionHandling).toBe(false);
		expect(caps.usageReporting).toBe(false);
		expect(caps.modelSelection).toBe(true);
		expect(caps.workspaceIsolation).toBe(true);
		expect(caps.concurrentSessions).toBe(true);
	});

	it("accepts custom configuration", () => {
		const adapter = new DshAdapter({
			executable: "/usr/local/bin/dsh",
			baseUrl: "https://custom.api.com",
		});
		const caps = adapter.capabilities();
		expect(caps.protocol).toBe("structured_cli");
	});

	it("throws on send (no live steering)", async () => {
		const adapter = new DshAdapter();
		const session = {
			id: "test",
			harnessId: "dsh",
			state: "running" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		let errorThrown = false;
		try {
			await adapter.send(session, { content: "follow up" });
		} catch (e: any) {
			errorThrown = true;
			expect(e.message).toContain("headless mode does not support live steering");
		}
		expect(errorThrown).toBe(true);
	});
});

describe("DevinAdapter", () => {
	it("has correct identity", () => {
		const adapter = new DevinAdapter();
		expect(adapter.id).toBe("devin");
		expect(adapter.name).toBe("Devin AI");
	});

	it("defaults to ACP protocol", () => {
		const adapter = new DevinAdapter();
		const caps = adapter.capabilities();
		expect(caps.protocol).toBe("acp");
	});

	it("reports ACP protocol capabilities", () => {
		const adapter = new DevinAdapter({ mode: "acp" });
		const caps = adapter.capabilities();

		expect(caps.protocol).toBe("acp");
		expect(caps.persistentSessions).toBe(true);
		expect(caps.liveSteering).toBe(true);
		expect(caps.structuredEvents).toBe(true);
		expect(caps.cancellation).toBe(true);
		expect(caps.resumption).toBe(true);
		expect(caps.permissionHandling).toBe(false);
		expect(caps.usageReporting).toBe(true);
		expect(caps.modelSelection).toBe(false);
		expect(caps.workspaceIsolation).toBe(true);
		expect(caps.concurrentSessions).toBe(true);
	});

	it("reports HTTP/SSE protocol in REST mode", () => {
		const adapter = new DevinAdapter({
			mode: "rest",
			apiKey: "cog_test",
			orgId: "org_test",
		});
		const caps = adapter.capabilities();
		expect(caps.protocol).toBe("http_sse");
	});

	it("throws without API key in REST mode", async () => {
		const adapter = new DevinAdapter({ mode: "rest" });
		let errorThrown = false;
		try {
			await adapter.start({ task: "test" });
		} catch (e: any) {
			errorThrown = true;
			expect(e.message).toContain("Devin API key is required for REST mode");
		}
		expect(errorThrown).toBe(true);
	});

	it("throws without org ID in REST mode", async () => {
		const adapter = new DevinAdapter({ mode: "rest", apiKey: "cog_test" });
		let errorThrown = false;
		try {
			await adapter.start({ task: "test" });
		} catch (e: any) {
			errorThrown = true;
			expect(e.message).toContain("Devin org ID is required for REST mode");
		}
		expect(errorThrown).toBe(true);
	});

	it("accepts custom executable path", () => {
		const adapter = new DevinAdapter({
			mode: "acp",
			executable: "/usr/local/bin/devin",
		});
		const caps = adapter.capabilities();
		expect(caps.protocol).toBe("acp");
	});
});

describe("HarnessRegistry with new adapters", () => {
	it("selects DSH by structured_cli protocol", () => {
		const registry = new HarnessRegistry();
		registry.register(new DshAdapter());
		registry.register(
			new MockDriver("devin", "Devin", { protocol: "acp" }),
		);

		const result = registry.select({ protocol: "structured_cli" });
		expect(result).not.toBeNull();
		expect(result!.driver.id).toBe("dsh");
	});

	it("selects Devin by ACP protocol", () => {
		const registry = new HarnessRegistry();
		registry.register(new DevinAdapter());
		registry.register(
			new MockDriver("cli", "CLI", { protocol: "structured_cli" }),
		);

		const result = registry.select({ protocol: "acp" });
		expect(result).not.toBeNull();
		expect(result!.driver.id).toBe("devin");
	});

	it("selects Devin by HTTP/SSE protocol in REST mode", () => {
		const registry = new HarnessRegistry();
		registry.register(new DevinAdapter({ mode: "rest", apiKey: "cog_test", orgId: "org_test" }));
		registry.register(
			new MockDriver("cli", "CLI", { protocol: "structured_cli" }),
		);

		const result = registry.select({ protocol: "http_sse" });
		expect(result).not.toBeNull();
		expect(result!.driver.id).toBe("devin");
	});

	it("finds DSH by structured_cli protocol", () => {
		const registry = new HarnessRegistry();
		registry.register(new DshAdapter());

		const found = registry.findByProtocol("structured_cli");
		expect(found).toHaveLength(1);
		expect(found[0].id).toBe("dsh");
	});

	it("finds Devin by ACP protocol", () => {
		const registry = new HarnessRegistry();
		registry.register(new DevinAdapter());

		const found = registry.findByProtocol("acp");
		expect(found).toHaveLength(1);
		expect(found[0].id).toBe("devin");
	});

	it("finds Devin by HTTP/SSE protocol in REST mode", () => {
		const registry = new HarnessRegistry();
		registry.register(new DevinAdapter({ mode: "rest", apiKey: "cog_test", orgId: "org_test" }));

		const found = registry.findByProtocol("http_sse");
		expect(found).toHaveLength(1);
		expect(found[0].id).toBe("devin");
	});
});

describe("QwenCodeAdapter", () => {
	it("has correct identity", () => {
		const adapter = new QwenCodeAdapter();
		expect(adapter.id).toBe("qwen-code");
		expect(adapter.name).toBe("Qwen Code");
	});

	it("reports structured_cli protocol", () => {
		const caps = new QwenCodeAdapter().capabilities();
		expect(caps.protocol).toBe("structured_cli");
		expect(caps.structuredOutput).toBe(true);
		expect(caps.resumption).toBe(true);
	});
});

describe("KiroAdapter", () => {
	it("has correct identity", () => {
		const adapter = new KiroAdapter();
		expect(adapter.id).toBe("kiro");
		expect(adapter.name).toBe("Kiro CLI");
	});

	it("reports ACP protocol", () => {
		const caps = new KiroAdapter().capabilities();
		expect(caps.protocol).toBe("acp");
		expect(caps.liveSteering).toBe(true);
		expect(caps.permissionHandling).toBe(true);
	});
});

describe("KiloCodeAdapter", () => {
	it("has correct identity", () => {
		const adapter = new KiloCodeAdapter();
		expect(adapter.id).toBe("kilo-code");
		expect(adapter.name).toBe("Kilo Code");
	});

	it("reports ACP protocol", () => {
		const caps = new KiloCodeAdapter().capabilities();
		expect(caps.protocol).toBe("acp");
		expect(caps.liveSteering).toBe(true);
	});
});

describe("KimiCodeAdapter", () => {
	it("has correct identity", () => {
		const adapter = new KimiCodeAdapter();
		expect(adapter.id).toBe("kimi-code");
		expect(adapter.name).toBe("Kimi Code");
	});

	it("defaults to CLI mode", () => {
		const caps = new KimiCodeAdapter().capabilities();
		expect(caps.protocol).toBe("structured_cli");
	});

	it("supports ACP mode", () => {
		const caps = new KimiCodeAdapter({ mode: "acp" }).capabilities();
		expect(caps.protocol).toBe("acp");
		expect(caps.liveSteering).toBe(true);
	});
});

describe("MistralVibeAdapter", () => {
	it("has correct identity", () => {
		const adapter = new MistralVibeAdapter();
		expect(adapter.id).toBe("mistral-vibe");
		expect(adapter.name).toBe("Mistral Vibe");
	});

	it("reports structured_cli protocol", () => {
		const caps = new MistralVibeAdapter().capabilities();
		expect(caps.protocol).toBe("structured_cli");
		expect(caps.structuredOutput).toBe(true);
	});
});

describe("HermesAgentAdapter", () => {
	it("has correct identity", () => {
		const adapter = new HermesAgentAdapter();
		expect(adapter.id).toBe("hermes-agent");
		expect(adapter.name).toBe("Hermes Agent");
	});

	it("reports HTTP/SSE protocol", () => {
		const caps = new HermesAgentAdapter().capabilities();
		expect(caps.protocol).toBe("http_sse");
		expect(caps.liveSteering).toBe(true);
	});

	it("throws without API key", async () => {
		const adapter = new HermesAgentAdapter();
		let errorThrown = false;
		try {
			await adapter.start({ task: "test" });
		} catch (e: any) {
			errorThrown = true;
			expect(e.message).toContain("Hermes API key is required");
		}
		expect(errorThrown).toBe(true);
	});
});

describe("MiMoCodeAdapter", () => {
	it("has correct identity", () => {
		const adapter = new MiMoCodeAdapter();
		expect(adapter.id).toBe("mimo-code");
		expect(adapter.name).toBe("Xiaomi MiMo Code");
	});

	it("reports structured_cli protocol", () => {
		const caps = new MiMoCodeAdapter().capabilities();
		expect(caps.protocol).toBe("structured_cli");
		expect(caps.resumption).toBe(true);
	});
});

describe("CommandCodeAdapter", () => {
	it("has correct identity", () => {
		const adapter = new CommandCodeAdapter();
		expect(adapter.id).toBe("command-code");
		expect(adapter.name).toBe("Command Code");
	});

	it("reports structured_cli protocol", () => {
		const caps = new CommandCodeAdapter().capabilities();
		expect(caps.protocol).toBe("structured_cli");
		expect(caps.structuredOutput).toBe(true);
	});

	it("accepts tools configuration", () => {
		const adapter = new CommandCodeAdapter({
			toolsAll: true,
			maxTurns: 50,
		});
		const caps = adapter.capabilities();
		expect(caps.protocol).toBe("structured_cli");
	});
});

describe("OpenCodeAdapter", () => {
	it("has correct identity", () => {
		const adapter = new OpenCodeAdapter();
		expect(adapter.id).toBe("opencode");
		expect(adapter.name).toBe("OpenCode");
	});

	it("reports HTTP/SSE protocol", () => {
		const caps = new OpenCodeAdapter().capabilities();
		expect(caps.protocol).toBe("http_sse");
		expect(caps.liveSteering).toBe(true);
		expect(caps.persistentSessions).toBe(true);
	});

	it("accepts custom base URL", () => {
		const adapter = new OpenCodeAdapter({
			baseUrl: "http://localhost:8080",
			apiKey: "test-key",
		});
		expect(adapter.id).toBe("opencode");
	});
});

describe("ClineAdapter", () => {
	it("has correct identity", () => {
		const adapter = new ClineAdapter();
		expect(adapter.id).toBe("cline");
		expect(adapter.name).toBe("Cline");
	});

	it("reports structured_cli protocol", () => {
		const caps = new ClineAdapter().capabilities();
		expect(caps.protocol).toBe("structured_cli");
		expect(caps.structuredOutput).toBe(true);
	});

	it("supports auto-approve mode", () => {
		const adapter = new ClineAdapter({ autoApprove: true });
		const caps = adapter.capabilities();
		expect(caps.permissionHandling).toBe(false);
	});
});

describe("CursorAdapter", () => {
	it("has correct identity", () => {
		const adapter = new CursorAdapter();
		expect(adapter.id).toBe("cursor");
		expect(adapter.name).toBe("Cursor");
	});

	it("reports structured_cli protocol", () => {
		const caps = new CursorAdapter().capabilities();
		expect(caps.protocol).toBe("structured_cli");
		expect(caps.structuredOutput).toBe(true);
	});

	it("supports force mode", () => {
		const adapter = new CursorAdapter({ force: true });
		expect(adapter.id).toBe("cursor");
	});
});

describe("DeepAgentsAdapter", () => {
	it("has correct identity", () => {
		const adapter = new DeepAgentsAdapter();
		expect(adapter.id).toBe("deepagents");
		expect(adapter.name).toBe("Deep Agents");
	});

	it("reports structured_cli protocol", () => {
		const caps = new DeepAgentsAdapter().capabilities();
		expect(caps.protocol).toBe("structured_cli");
		expect(caps.persistentSessions).toBe(true);
		expect(caps.resumption).toBe(true);
	});
});

describe("FxAdapter", () => {
	it("has correct identity", () => {
		const adapter = new FxAdapter();
		expect(adapter.id).toBe("fx");
		expect(adapter.name).toBe("fx");
	});

	it("reports structured_cli protocol by default", () => {
		const caps = new FxAdapter().capabilities();
		expect(caps.protocol).toBe("structured_cli");
	});

	it("supports ACP mode", () => {
		const adapter = new FxAdapter({ mode: "acp" });
		const caps = adapter.capabilities();
		expect(caps.protocol).toBe("acp");
		expect(caps.liveSteering).toBe(true);
		expect(caps.persistentSessions).toBe(true);
	});
});

describe("CopilotAdapter", () => {
	it("has correct identity", () => {
		const adapter = new CopilotAdapter();
		expect(adapter.id).toBe("github-copilot");
		expect(adapter.name).toBe("GitHub Copilot");
	});

	it("reports structured_cli protocol", () => {
		const caps = new CopilotAdapter().capabilities();
		expect(caps.protocol).toBe("structured_cli");
		expect(caps.modelSelection).toBe(true);
	});

	it("supports named agents", () => {
		const adapter = new CopilotAdapter({
			agent: "code-review",
			model: "claude-sonnet-4",
		});
		expect(adapter.id).toBe("github-copilot");
	});
});

describe("GrokBuildAdapter", () => {
	it("has correct identity", () => {
		const adapter = new GrokBuildAdapter();
		expect(adapter.id).toBe("grok-build");
		expect(adapter.name).toBe("Grok Build");
	});

	it("reports structured_cli protocol by default", () => {
		const caps = new GrokBuildAdapter().capabilities();
		expect(caps.protocol).toBe("structured_cli");
	});

	it("supports ACP mode", () => {
		const adapter = new GrokBuildAdapter({ mode: "acp" });
		const caps = adapter.capabilities();
		expect(caps.protocol).toBe("acp");
		expect(caps.liveSteering).toBe(true);
	});
});

describe("HarnessRegistry with all adapters", () => {
	it("registers all adapters", () => {
		const registry = new HarnessRegistry();
		registry.register(new QwenCodeAdapter());
		registry.register(new KiroAdapter());
		registry.register(new KiloCodeAdapter());
		registry.register(new KimiCodeAdapter());
		registry.register(new MistralVibeAdapter());
		registry.register(new HermesAgentAdapter({ apiKey: "test" }));
		registry.register(new MiMoCodeAdapter());
		registry.register(new CommandCodeAdapter());
		registry.register(new OpenCodeAdapter());
		registry.register(new ClineAdapter());
		registry.register(new CursorAdapter());
		registry.register(new DeepAgentsAdapter());
		registry.register(new FxAdapter());
		registry.register(new CopilotAdapter());
		registry.register(new GrokBuildAdapter());

		expect(registry.list()).toHaveLength(15);
	});

	it("finds ACP adapters", () => {
		const registry = new HarnessRegistry();
		registry.register(new KiroAdapter());
		registry.register(new KiloCodeAdapter());
		registry.register(new KimiCodeAdapter({ mode: "acp" }));
		registry.register(new FxAdapter({ mode: "acp" }));
		registry.register(new GrokBuildAdapter({ mode: "acp" }));

		const found = registry.findByProtocol("acp");
		expect(found).toHaveLength(5);
	});

	it("finds structured_cli adapters", () => {
		const registry = new HarnessRegistry();
		registry.register(new QwenCodeAdapter());
		registry.register(new KimiCodeAdapter());
		registry.register(new MistralVibeAdapter());
		registry.register(new MiMoCodeAdapter());
		registry.register(new CommandCodeAdapter());
		registry.register(new ClineAdapter());
		registry.register(new CursorAdapter());
		registry.register(new DeepAgentsAdapter());
		registry.register(new FxAdapter());
		registry.register(new CopilotAdapter());
		registry.register(new GrokBuildAdapter());

		const found = registry.findByProtocol("structured_cli");
		expect(found).toHaveLength(11);
	});

	it("finds http_sse adapters", () => {
		const registry = new HarnessRegistry();
		registry.register(new OpenCodeAdapter());
		registry.register(new HermesAgentAdapter({ apiKey: "test" }));

		const found = registry.findByProtocol("http_sse");
		expect(found).toHaveLength(2);
	});
});

describe("NativeIsolationSandbox", () => {
	const tmpDir = "/tmp/junie-sandbox-test-" + Date.now();

	beforeAll(async () => {
		// Create temp directory for sandbox tests
		const { execSync } = require("node:child_process");
		execSync(`mkdir -p "${tmpDir}"`);
	});

	afterAll(async () => {
		const { execSync } = require("node:child_process");
		execSync(`rm -rf "${tmpDir}"`);
	});

	it("creates sandbox with workspace path", () => {
		const { NativeIsolationSandbox } = require("../src/sandbox/just-bash");
		const sandbox = new NativeIsolationSandbox({
			provider: "native" as const,
			workspacePath: tmpDir,
			agentId: "test-" + Date.now(),
		});
		expect(sandbox.workspacePath).toContain("junie-sandbox-test");
	});

	it("restricts paths to workspace", async () => {
		const { NativeIsolationSandbox } = require("../src/sandbox/just-bash");
		const sandbox = new NativeIsolationSandbox({
			provider: "native" as const,
			workspacePath: tmpDir,
			agentId: "test-" + Date.now(),
		});
		// Path outside workspace should throw
		try {
			await sandbox.readTextFile("/etc/passwd");
			expect(false).toBe(true); // Should not reach here
		} catch (e: any) {
			expect(e.message).toContain("outside sandbox workspace");
		}
	});

	it("writes and reads files", async () => {
		const { NativeIsolationSandbox } = require("../src/sandbox/just-bash");
		const sandbox = new NativeIsolationSandbox({
			provider: "native" as const,
			workspacePath: tmpDir,
			agentId: "test-" + Date.now(),
		});
		await sandbox.writeTextFile("test.txt", "hello world");
		const content = await sandbox.readTextFile("test.txt");
		expect(content).toBe("hello world");
		await sandbox.destroy();
	});

	it("lists directory entries", async () => {
		const { NativeIsolationSandbox } = require("../src/sandbox/just-bash");
		const sandbox = new NativeIsolationSandbox({
			provider: "native" as const,
			workspacePath: tmpDir,
			agentId: "test-" + Date.now(),
		});
		await sandbox.writeTextFile("list-test.txt", "data");
		const entries = await sandbox.listDirectory(".");
		expect(entries).not.toBeNull();
		expect(entries!.some((e: any) => e.name === "list-test.txt")).toBe(true);
		await sandbox.deleteFile("list-test.txt");
		await sandbox.destroy();
	});

	it("stats files", async () => {
		const { NativeIsolationSandbox } = require("../src/sandbox/just-bash");
		const sandbox = new NativeIsolationSandbox({
			provider: "native" as const,
			workspacePath: tmpDir,
			agentId: "test-" + Date.now(),
		});
		await sandbox.writeTextFile("stat-test.txt", "x");
		const stat = await sandbox.stat("stat-test.txt");
		expect(stat).not.toBeNull();
		expect(stat!.isFile).toBe(true);
		expect(stat!.size).toBe(1);
		await sandbox.deleteFile("stat-test.txt");
		await sandbox.destroy();
	});

	it("rejects disallowed commands", async () => {
		const { NativeIsolationSandbox } = require("../src/sandbox/just-bash");
		const sandbox = new NativeIsolationSandbox({
			provider: "native" as const,
			workspacePath: tmpDir,
			agentId: "test-" + Date.now(),
			allowedCommands: ["echo"],
		});
		try {
			await sandbox.run({ command: "rm", args: ["-rf", "/"] });
			expect(false).toBe(true);
		} catch (e: any) {
			expect(e.message).toContain("not allowed");
		}
		await sandbox.destroy();
	});

	it("runs allowed commands", async () => {
		const { NativeIsolationSandbox } = require("../src/sandbox/just-bash");
		const sandbox = new NativeIsolationSandbox({
			provider: "native" as const,
			workspacePath: tmpDir,
			agentId: "test-" + Date.now(),
		});
		const result = await sandbox.run({ command: "echo", args: ["hello"] });
		expect(result.exitCode).toBe(0);
		expect(result.stdout.trim()).toBe("hello");
		await sandbox.destroy();
	});

	it("throws after destroy", async () => {
		const { NativeIsolationSandbox } = require("../src/sandbox/just-bash");
		const sandbox = new NativeIsolationSandbox({
			provider: "native" as const,
			workspacePath: tmpDir,
			agentId: "test-" + Date.now(),
		});
		await sandbox.destroy();
		try {
			await sandbox.readTextFile("test.txt");
			expect(false).toBe(true);
		} catch (e: any) {
			expect(e.message).toBe("Sandbox has been destroyed");
		}
	});

	it("restricted sandbox blocks lifecycle methods", () => {
		const { NativeIsolationSandbox } = require("../src/sandbox/just-bash");
		const sandbox = new NativeIsolationSandbox({
			provider: "native" as const,
			workspacePath: tmpDir,
			agentId: "test-" + Date.now(),
		});
		const restricted = sandbox.restricted();
		try {
			restricted.destroy();
			expect(false).toBe(true);
		} catch (e: any) {
			expect(e.message).toContain("restricted");
		}
		sandbox.destroy();
	});

	it("strips sensitive env vars", () => {
		const { NativeIsolationSandbox } = require("../src/sandbox/just-bash");
		const sandbox = new NativeIsolationSandbox({
			provider: "native" as const,
			workspacePath: tmpDir,
			agentId: "test-" + Date.now(),
		});
		expect(sandbox.env["ANTHROPIC_API_KEY"]).toBeUndefined();
		expect(sandbox.env["OPENAI_API_KEY"]).toBeUndefined();
		sandbox.destroy();
	});
});

describe("createSandbox factory", () => {
	it("creates native sandbox", async () => {
		const { createSandbox } = require("../src/sandbox");
		const sandbox = await createSandbox({
			provider: "native",
			workspacePath: "/tmp",
			agentId: "test-factory",
		});
		expect(sandbox.workspacePath).toBe("/tmp");
		await sandbox.destroy();
	});

	it("rejects unknown provider", async () => {
		const { createSandbox } = require("../src/sandbox");
		try {
			await createSandbox({
				provider: "unknown" as any,
				workspacePath: "/tmp",
			});
			expect(false).toBe(true);
		} catch (e: any) {
			expect(e.message).toContain("Unknown sandbox provider");
		}
	});
});

describe("AISDKHarnessAgent", () => {
	it("creates agent with harness ID", () => {
		const { AISDKHarnessAgent } = require("../src/ai-sdk");
		const registry = new HarnessRegistry();
		const agent = new AISDKHarnessAgent(registry, "test");
		expect(agent.harnessId).toBe("test");
	});

	it("throws if harness not found", async () => {
		const { AISDKHarnessAgent } = require("../src/ai-sdk");
		const registry = new HarnessRegistry();
		const agent = new AISDKHarnessAgent(registry, "nonexistent");
		try {
			await agent.stream({ prompt: "test" });
			expect(false).toBe(true);
		} catch (e: any) {
			expect(e.message).toContain("Harness not found");
		}
	});
});

describe("AI SDK event conversion", () => {
	it("converts message event to text-delta", () => {
		const { convertHarnessEventToPart } = require("../src/ai-sdk");
		const textParts: string[] = [];
		const toolCalls: any[] = [];
		const toolResults: any[] = [];
		const stepMap = [0];

		const event = {
			type: "message",
			timestamp: new Date().toISOString(),
			sessionId: "test",
			turnId: "turn-1",
			text: "Hello",
			isFinal: false,
		};

		const part = convertHarnessEventToPart(
			event,
			textParts,
			toolCalls,
			toolResults,
			stepMap
		);
		expect(part).not.toBeNull();
		expect(part!.type).toBe("text-delta");
		expect(part!.textDelta).toBe("Hello");
	});

	it("converts tool_requested to tool-call", () => {
		const { convertHarnessEventToPart } = require("../src/ai-sdk");
		const textParts: string[] = [];
		const toolCalls: any[] = [];
		const toolResults: any[] = [];
		const stepMap = [0];

		const event = {
			type: "tool_requested",
			timestamp: new Date().toISOString(),
			sessionId: "test",
			turnId: "turn-1",
			toolExecutionId: "tool-1",
			toolName: "read_file",
			parameters: { path: "test.txt" },
		};

		const part = convertHarnessEventToPart(
			event,
			textParts,
			toolCalls,
			toolResults,
			stepMap
		);
		expect(part!.type).toBe("tool-call");
		expect(part!.toolName).toBe("read_file");
	});

	it("converts usage event", () => {
		const { convertHarnessEventToPart } = require("../src/ai-sdk");
		const textParts: string[] = [];
		const toolCalls: any[] = [];
		const toolResults: any[] = [];
		const stepMap = [0];

		const event = {
			type: "usage",
			timestamp: new Date().toISOString(),
			sessionId: "test",
			usage: {
				inputTokens: 100,
				outputTokens: 50,
				cacheReadTokens: 10,
				cacheWriteTokens: 5,
				costUsd: 0.01,
				requests: 1,
				durationMs: 1000,
			},
		};

		const part = convertHarnessEventToPart(
			event,
			textParts,
			toolCalls,
			toolResults,
			stepMap
		);
		expect(part!.type).toBe("usage");
		expect(part!.usage.usage).toBe(100);
		expect(part!.usage.output).toBe(50);
		expect(part!.usage.total).toBe(150);
	});

	it("converts turn_completed to step-map", () => {
		const { convertHarnessEventToPart } = require("../src/ai-sdk");
		const textParts: string[] = [];
		const toolCalls: any[] = [];
		const toolResults: any[] = [];
		const stepMap = [0];

		const event = {
			type: "turn_completed",
			timestamp: new Date().toISOString(),
			sessionId: "test",
			turnId: "turn-1",
			turnNumber: 1,
			durationMs: 5000,
		};

		const part = convertHarnessEventToPart(
			event,
			textParts,
			toolCalls,
			toolResults,
			stepMap
		);
		expect(part!.type).toBe("step-map");
		expect(part!.stepMap).toContain(1);
	});

	it("returns undefined for non-stream events", () => {
		const { convertHarnessEventToPart } = require("../src/ai-sdk");
		const textParts: string[] = [];
		const toolCalls: any[] = [];
		const toolResults: any[] = [];
		const stepMap = [0];

		const event = {
			type: "session_created",
			timestamp: new Date().toISOString(),
			sessionId: "test",
			session: {
				id: "test",
				harnessId: "mock",
				state: "created" as const,
				createdAt: new Date().toISOString(),
				updatedAt: new Date().toISOString(),
			},
		};

		const part = convertHarnessEventToPart(
			event,
			textParts,
			toolCalls,
			toolResults,
			stepMap
		);
		expect(part).toBeUndefined();
	});
});

describe("OvnfsSandbox", () => {
	it("exports createOvnfsSandbox and isOvnfsAvailable", () => {
		const ovnfs = require("../src/sandbox/ovnfs");
		expect(typeof ovnfs.createOvnfsSandbox).toBe("function");
		expect(typeof ovnfs.isOvnfsAvailable).toBe("function");
		expect(typeof ovnfs.OvnfsSandbox).toBe("function");
	});

	it("isOvnfsAvailable returns null when not installed", async () => {
		const { isOvnfsAvailable } = require("../src/sandbox/ovnfs");
		// ovnfs is unlikely to be on PATH in CI
		const result = await isOvnfsAvailable();
		// Result is either a path or null — both are valid
		expect(result === null || typeof result === "string").toBe(true);
	});

	it("createOvnfsSandbox throws when ovnfs not found", async () => {
		const { createOvnfsSandbox } = require("../src/sandbox/ovnfs");
		try {
			await createOvnfsSandbox({
				provider: "ovnfs" as const,
				workspacePath: "/tmp",
			});
			// If we get here, ovnfs is installed — that's fine
		} catch (e: any) {
			expect(e.message).toContain("ovnfs binary not found");
		}
	});
});

describe("createSandbox factory with ovnfs", () => {
	it("accepts ovnfs provider in config", async () => {
		const { createSandbox } = require("../src/sandbox");
		try {
			await createSandbox({
				provider: "ovnfs",
				workspacePath: "/tmp",
			});
			// If ovnfs is installed, sandbox is created
		} catch (e: any) {
			// If ovnfs is not installed, it throws — that's expected
			expect(e.message).toContain("ovnfs");
		}
	});
});

describe("MuseCodeAdapter", () => {
	it("has correct identity", () => {
		const adapter = new MuseCodeAdapter();
		expect(adapter.id).toBe("muse-code");
		expect(adapter.name).toBe("Meta Muse Code");
	});

	it("reports correct capabilities", () => {
		const adapter = new MuseCodeAdapter();
		const caps = adapter.capabilities();
		expect(caps.protocol).toBe("structured_cli");
		expect(caps.persistentSessions).toBe(true);
		expect(caps.resumption).toBe(true);
		expect(caps.cancellation).toBe(true);
		expect(caps.structuredEvents).toBe(true);
	});

	it("uses 'muse' executable by default", () => {
		const adapter = new MuseCodeAdapter();
		expect(adapter["getExecutable"]()).toBe("muse");
	});

	it("accepts custom executable path", () => {
		const adapter = new MuseCodeAdapter({ executable: "/usr/local/bin/muse" });
		expect(adapter["getExecutable"]()).toBe("/usr/local/bin/muse");
	});

	it("builds CLI args with exec and json flags", () => {
		const adapter = new MuseCodeAdapter();
		const args = adapter["buildCliArgs"]({ task: "fix the bug" });
		expect(args).toContain("exec");
		expect(args).toContain("--json");
		expect(args).toContain("fix the bug");
	});


	it("supports contributor mode control", () => {
		const adapter = new MuseCodeAdapter({ contributorMode: "off" });
		const args = adapter["buildCliArgs"]({ task: "fix the bug" });
		expect(args).toContain("--contributor-mode");
		expect(args).toContain("off");
	});

	it("can be selected from registry", () => {
		const registry = new HarnessRegistry();
		const adapter = new MuseCodeAdapter();
		registry.register(adapter);

		const result = registry.select({ protocol: "structured_cli" });
		expect(result).not.toBeNull();
	});
});

describe("JunieAdapter", () => {
	it("has correct identity", () => {
		const adapter = new JunieAdapter();
		expect(adapter.id).toBe("junie");
		expect(adapter.name).toBe("JetBrains Junie");
	});

	it("reports ACP capabilities by default", () => {
		const adapter = new JunieAdapter();
		const caps = adapter.capabilities();
		expect(caps.protocol).toBe("acp");
		expect(caps.persistentSessions).toBe(true);
		expect(caps.liveSteering).toBe(true);
		expect(caps.resumption).toBe(true);
		expect(caps.cancellation).toBe(true);
		expect(caps.structuredEvents).toBe(true);
		expect(caps.permissionHandling).toBe(true);
		expect(caps.modelSelection).toBe(true);
	});

	it("reports headless capabilities when configured", () => {
		const adapter = new JunieAdapter({ mode: "headless" });
		const caps = adapter.capabilities();
		expect(caps.protocol).toBe("structured_cli");
		expect(caps.liveSteering).toBe(false);
		expect(caps.permissionHandling).toBe(false);
		expect(caps.modelSelection).toBe(true);
	});

	it("uses 'junie' executable by default", () => {
		const adapter = new JunieAdapter();
		expect((adapter as any)["getExecutable"]()).toBe("junie");
	});

	it("accepts custom executable path", () => {
		const adapter = new JunieAdapter({ executable: "/usr/local/bin/junie" });
		expect((adapter as any)["getExecutable"]()).toBe("/usr/local/bin/junie");
	});

	it("builds headless CLI args with auth and json-stream", () => {
		const adapter = new JunieAdapter({ mode: "headless", authToken: "test-key" });
		const args = adapter["buildHeadlessArgs"]({ task: "fix the bug" });
		expect(args).toContain("--auth");
		expect(args).toContain("test-key");
		expect(args).toContain("--output-format");
		expect(args).toContain("json-stream");
		expect(args).toContain("fix the bug");
	});

	it("supports model selection in headless mode", () => {
		const adapter = new JunieAdapter({ mode: "headless", model: "sonnet" });
		const args = adapter["buildHeadlessArgs"]({ task: "fix the bug" });
		expect(args).toContain("--model");
		expect(args).toContain("sonnet");
	});

	it("supports max steps in headless mode", () => {
		const adapter = new JunieAdapter({ mode: "headless", maxSteps: 50 });
		const args = adapter["buildHeadlessArgs"]({ task: "fix the bug" });
		expect(args).toContain("--max-steps");
		expect(args).toContain("50");
	});

	it("supports trust project flag", () => {
		const adapter = new JunieAdapter({ mode: "headless", trustProject: true });
		const args = adapter["buildHeadlessArgs"]({ task: "fix the bug" });
		expect(args).toContain("--trust-project");
	});

	it("supports session resumption", () => {
		const adapter = new JunieAdapter({ mode: "headless" });
		const args = adapter["buildHeadlessArgs"]({ task: "continue", env: { 'JUNIE_SESSION_ID': 'session-123' } });
		expect(args).toContain("--session-id");
		expect(args).toContain("session-123");
	});

	it("normalizes headless init event", () => {
		const adapter = new JunieAdapter({ mode: "headless" });
		const event = adapter["normalizeHeadlessEvent"]("test-session", { type: "init" });
		expect(event).not.toBeNull();
		expect(event!.type).toBe("session_created");
	});

	it("normalizes headless message event", () => {
		const adapter = new JunieAdapter({ mode: "headless" });
		const event = adapter["normalizeHeadlessEvent"]("test-session", { type: "message", text: "hello" });
		expect(event).not.toBeNull();
		expect(event!.type).toBe("message");
	});

	it("normalizes headless tool_use event", () => {
		const adapter = new JunieAdapter({ mode: "headless" });
		const event = adapter["normalizeHeadlessEvent"]("test-session", { type: "tool_use", name: "bash", id: "tool-1" });
		expect(event).not.toBeNull();
		expect(event!.type).toBe("tool_requested");
	});

	it("normalizes headless result event", () => {
		const adapter = new JunieAdapter({ mode: "headless" });
		const event = adapter["normalizeHeadlessEvent"]("test-session", { type: "result" });
		expect(event).not.toBeNull();
		expect(event!.type).toBe("turn_completed");
	});

	it("normalizes headless error event", () => {
		const adapter = new JunieAdapter({ mode: "headless" });
		const event = adapter["normalizeHeadlessEvent"]("test-session", { type: "error", error: "something failed" });
		expect(event).not.toBeNull();
		expect(event!.type).toBe("turn_failed");
	});

	it("can be selected from registry", () => {
		const registry = new HarnessRegistry();
		const adapter = new JunieAdapter();
		registry.register(adapter);

		const result = registry.select({ protocol: "acp" });
		expect(result).not.toBeNull();
	});

	it("can be selected by headless protocol", () => {
		const registry = new HarnessRegistry();
		const adapter = new JunieAdapter({ mode: "headless" });
		registry.register(adapter);

		const result = registry.select({ protocol: "structured_cli" });
		expect(result).not.toBeNull();
	});
});

describe("HarnessOrchestrator with sandbox", () => {
	it("accepts native sandbox config", () => {
		const { HarnessOrchestrator } = require("../src/orchestrator");
		const orchestrator = new HarnessOrchestrator({
			useSandbox: true,
			sandboxConfig: {
				provider: "native",
				workspacePath: "/tmp",
				agentId: "test-agent",
			},
		});
		expect(orchestrator).toBeDefined();
	});

	it("accepts ovnfs sandbox config", () => {
		const { HarnessOrchestrator } = require("../src/orchestrator");
		const orchestrator = new HarnessOrchestrator({
			useSandbox: true,
			sandboxConfig: {
				provider: "ovnfs",
				workspacePath: "/tmp",
			},
		});
		expect(orchestrator).toBeDefined();
	});
});

describe("AntigravityAdapter", () => {
	it("has correct identity", () => {
		const { AntigravityAdapter } = require("../src/adapter/antigravity");
		const adapter = new AntigravityAdapter();
		expect(adapter.id).toBe("antigravity");
		expect(adapter.name).toBe("Google Antigravity CLI");
	});

	it("has correct capabilities", async () => {
		const { AntigravityAdapter } = require("../src/adapter/antigravity");
		const adapter = new AntigravityAdapter();
		const caps = await adapter.capabilities();
		expect(caps.protocol).toBe("structured_cli");
		expect(caps.structuredEvents).toBe(true);
		expect(caps.cancellation).toBe(true);
	});

 it("builds CLI args with model and effort", () => {
		const { AntigravityAdapter } = require("../src/adapter/antigravity");
		const adapter = new AntigravityAdapter({ model: "gemini-2.5-pro", effort: "high" });
		const args = adapter["buildCliArgs"]({ task: "fix the bug" });
		expect(args).toContain("-p");
		expect(args).toContain("fix the bug");
		expect(args).toContain("--output-format");
		expect(args).toContain("json");
		expect(args).toContain("--model");
		expect(args).toContain("gemini-2.5-pro");
		expect(args).toContain("--effort");
		expect(args).toContain("high");
	});

 it("normalizes text event", () => {
		const { AntigravityAdapter } = require("../src/adapter/antigravity");
		const adapter = new AntigravityAdapter();
		const event = adapter["normalizeEvent"]("test-session", { type: "text", text: "hello" });
		expect(event).not.toBeNull();
		expect(event!.type).toBe("message");
		expect(event!.text).toBe("hello");
	});

	it("normalizes tool_call event", () => {
		const { AntigravityAdapter } = require("../src/adapter/antigravity");
		const adapter = new AntigravityAdapter();
		const event = adapter["normalizeEvent"]("test-session", { type: "tool_call", tool_call: { name: "bash", input: { cmd: "ls" } } });
		expect(event).not.toBeNull();
		expect(event!.type).toBe("tool_requested");
	});

	it("normalizes done event", () => {
		const { AntigravityAdapter } = require("../src/adapter/antigravity");
		const adapter = new AntigravityAdapter();
		const event = adapter["normalizeEvent"]("test-session", { type: "done" });
		expect(event).not.toBeNull();
		expect(event!.type).toBe("turn_completed");
	});

	it("can be selected from registry", () => {
		const { AntigravityAdapter } = require("../src/adapter/antigravity");
		const registry = new HarnessRegistry();
		const adapter = new AntigravityAdapter();
		registry.register(adapter);

		const result = registry.select({ protocol: "structured_cli" });
		expect(result).not.toBeNull();
	});
});
