/**
 * Tests for harness infrastructure types and session management.
 *
 * All CLI adapter wrappers were removed — they duplicated what OMP already
 * provides natively via direct API integrations. This package now contains
 * only the shared driver contract, normalized event types, and session
 * lifecycle management.
 */

import type { HarnessDriver } from "../src/driver";
import type { HarnessCapabilities, HarnessSession, HarnessStatus } from "../src/types";
import { checkCapability, requireCapability } from "../src/driver";
import { SessionManager } from "../src/session";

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
			protocol: "custom" as any,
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

describe("HarnessDriver capabilities", () => {
	it("checkCapability returns false for missing capability", () => {
		const driver = new MockDriver("test", "Test", {});
		const result = checkCapability(driver, "persistentSessions");
		expect(result.success).toBe(true);
		if (result.success) expect(result.value).toBe(false);
	});

	it("checkCapability returns true for present capability", () => {
		const driver = new MockDriver("test", "Test", { persistentSessions: true });
		const result = checkCapability(driver, "persistentSessions");
		expect(result.success).toBe(true);
		if (result.success) expect(result.value).toBe(true);
	});

	it("requireCapability throws when capability is missing", () => {
		const driver = new MockDriver("test", "Test", {});
		expect(() => requireCapability(driver, "persistentSessions")).toThrow();
	});

	it("requireCapability does not throw when capability is present", () => {
		const driver = new MockDriver("test", "Test", { persistentSessions: true });
		expect(() => requireCapability(driver, "persistentSessions")).not.toThrow();
	});
});

describe("SessionManager", () => {
	it("registers and tracks sessions", () => {
		const manager = new SessionManager();
		const session = {
			id: "sess-1",
			harnessId: "test",
			state: "created" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};

		manager.register(session);
		expect(manager.get("sess-1")).toBe(session);
		expect(manager.list()).toHaveLength(1);
	});

	it("removes sessions", () => {
		const manager = new SessionManager();
		const session = {
			id: "sess-1",
			harnessId: "test",
			state: "created" as const,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};

		manager.register(session);
		manager.remove("sess-1");
		expect(manager.get("sess-1")).toBeUndefined();
		expect(manager.list()).toHaveLength(0);
	});
});
