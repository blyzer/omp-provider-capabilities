/**
 * Multi-harness orchestrator.
 *
 * Coordinates multiple harness sessions, manages concurrency, and provides
 * the main entry point for harness orchestration from the OMP extension.
 */

import type {
	HarnessDriver,
} from "./driver";
import type {
	HarnessSession,
	HarnessTaskRequest,
	HarnessInput,
	HarnessEvent,
	HarnessStatus,
	ApprovalDecision,
} from "./types";
import { SessionManager } from "./session";
import type { SandboxConfig, SandboxSession } from "./sandbox";
import { createSandbox } from "./sandbox";

/** Criteria for selecting a harness. */
export interface HarnessSelectionCriteria {
	/** Preferred harness ID. */
	harnessId?: string;
	/** Preferred protocol. */
	protocol?: string;
	/** Preferred capabilities. */
	capabilities?: string[];
	/** Require cancellation support. */
	requiresCancellation?: boolean;
	/** Require permissions support. */
	requiresPermissions?: boolean;
	/** Preferred harness order. */
	preferredHarnesses?: string[];
}

/**
 * Simple in-memory harness registry.
 * OMP handles tool aggregation natively — this is only for the orchestrator convenience layer.
 * @deprecated OMP aggregates tools from all extensions natively. This registry is kept only for the orchestrator convenience feature.
 */
export class HarnessRegistry {
	private drivers = new Map<string, HarnessDriver>();

	register(driver: HarnessDriver): void {
		this.drivers.set(driver.id, driver);
	}

	unregister(id: string): void {
		this.drivers.delete(id);
	}

	get(id: string): HarnessDriver | undefined {
		return this.drivers.get(id);
	}

	list(): HarnessDriver[] {
		return Array.from(this.drivers.values());
	}

	findByProtocol(protocol: string): HarnessDriver[] {
		return this.list().filter((d) => d.capabilities().protocol === protocol);
	}

	findByCapability(capability: string): HarnessDriver[] {
		return this.list().filter((d) => {
			const caps = d.capabilities();
			return Object.keys(caps).some((key) => caps[key as keyof typeof caps] === true);
		});
	}

	select(criteria: HarnessSelectionCriteria): { driver: HarnessDriver } | null {
		let candidates = this.list();

		// Filter by harness ID
		if (criteria.harnessId) {
			const driver = this.drivers.get(criteria.harnessId);
			if (driver) return { driver };
		}

		// Filter by protocol
		if (criteria.protocol) {
			candidates = candidates.filter((d) => d.capabilities().protocol === criteria.protocol);
		}

		// Filter by required cancellation
		if (criteria.requiresCancellation) {
			candidates = candidates.filter((d) => d.capabilities().cancellation === true);
		}

		// Filter by required permissions
		if (criteria.requiresPermissions) {
			candidates = candidates.filter((d) => d.capabilities().permissionHandling === true);
		}

		if (candidates.length === 0) return null;

		// Apply preference order
		if (criteria.preferredHarnesses && criteria.preferredHarnesses.length > 0) {
			for (const pref of criteria.preferredHarnesses) {
				const found = candidates.find((d) => d.id === pref);
				if (found) return { driver: found };
			}
		}

		return { driver: candidates[0] };
	}
}

/** Global harness registry singleton (deprecated — OMP handles tool aggregation natively). */
export const harnessRegistry = new HarnessRegistry();

/**
 * Configuration for the orchestrator.
 */
export interface OrchestratorConfig {
	/** Maximum concurrent sessions across all harnesses. */
	maxConcurrentSessions?: number;
	/** Default timeout for sessions in milliseconds. */
	defaultTimeoutMs?: number;
	/** Whether to auto-approve tool calls. */
	autoApproveTools?: boolean;
	/** Sandbox configuration for isolated execution. */
	sandboxConfig?: SandboxConfig;
	/** Whether to use sandbox by default for isolated sessions. */
	useSandbox?: boolean;
}

/**
 * Multi-harness orchestrator.
 *
 * This is the main entry point for harness orchestration. It manages
 * the lifecycle of harness sessions, coordinates concurrent execution,
 * and provides a unified API for controlling external harnesses.
 */
export class HarnessOrchestrator {
	private registry: HarnessRegistry;
	private sessionManager: SessionManager;
	private config: OrchestratorConfig;
	private activeCount = 0;
	/** Map of session ID to sandbox instance. */
	private sandboxes = new Map<string, SandboxSession>();

	constructor(
		config: OrchestratorConfig = {},
		registry = new HarnessRegistry(),
		sessionManager = new SessionManager(),
	) {
		this.config = config;
		this.registry = registry;
		this.sessionManager = sessionManager;
	}

	/**
	 * Start a new harness session, automatically selecting the best harness.
	 */
	async start(
		request: HarnessTaskRequest,
		criteria?: HarnessSelectionCriteria,
	): Promise<HarnessSession> {
		// Check concurrency limit
		const maxConcurrent = this.config.maxConcurrentSessions;
		if (maxConcurrent && this.activeCount >= maxConcurrent) {
			throw new Error(
				`Maximum concurrent sessions (${maxConcurrent}) reached`,
			);
		}

		// Select harness
		const selection = this.registry.select(criteria || {});
		if (!selection) {
			throw new Error(
				"No harness found matching criteria: " +
					JSON.stringify(criteria),
			);
		}

		const driver = selection.driver;

		// Apply default timeout
		const enrichedRequest: HarnessTaskRequest = {
			...request,
			timeoutMs: request.timeoutMs || this.config.defaultTimeoutMs,
		};

 	// Create sandbox if requested
		let sandbox: SandboxSession | undefined;
		if (request.isolated && this.config.useSandbox && this.config.sandboxConfig) {
			const workspacePath = request.workspacePath || process.cwd();
			sandbox = await createSandbox({
				...this.config.sandboxConfig,
				workspacePath,
			});
		}

		// Start the session
		const session = await driver.start(enrichedRequest);
		this.sessionManager.register(session);
		this.activeCount++;

		// Track sandbox for this session
		if (sandbox) {
			this.sandboxes.set(session.id, sandbox);
		}

		// Start event processing
		this.processEvents(driver, session);

		return session;
	}

	/**
	 * Start a session with a specific harness.
	 */
	async startWith(
		harnessId: string,
		request: HarnessTaskRequest,
	): Promise<HarnessSession> {
		const driver = this.registry.get(harnessId);
		if (!driver) {
			throw new Error(`Harness "${harnessId}" not found`);
		}

		// Check concurrency limit
		const maxConcurrent = this.config.maxConcurrentSessions;
		if (maxConcurrent && this.activeCount >= maxConcurrent) {
			throw new Error(
				`Maximum concurrent sessions (${maxConcurrent}) reached`,
			);
		}

		const enrichedRequest: HarnessTaskRequest = {
			...request,
			timeoutMs: request.timeoutMs || this.config.defaultTimeoutMs,
		};

		// Create sandbox if requested
		let sandbox: SandboxSession | undefined;
		if (request.isolated && this.config.useSandbox && this.config.sandboxConfig) {
			const workspacePath = request.workspacePath || process.cwd();
			sandbox = await createSandbox({
				...this.config.sandboxConfig,
				workspacePath,
			});
		}

		const session = await driver.start(enrichedRequest);
		this.sessionManager.register(session);
		this.activeCount++;

		// Track sandbox for this session
		if (sandbox) {
			this.sandboxes.set(session.id, sandbox);
		}

		this.processEvents(driver, session);

		return session;
	}

	/**
	 * Send input to a running session.
	 */
	async send(
		sessionId: string,
		input: HarnessInput,
	): Promise<void> {
		const session = this.sessionManager.get(sessionId);
		if (!session) {
			throw new Error(`Session "${sessionId}" not found`);
		}

		const driver = this.registry.get(session.harnessId);
		if (!driver) {
			throw new Error(
				`Harness "${session.harnessId}" not found for session`,
			);
		}

		await driver.send(session, input);
	}

	/**
	 * Get status of a session.
	 */
	async status(sessionId: string): Promise<HarnessStatus | null> {
		const session = this.sessionManager.get(sessionId);
		if (!session) return null;

		const driver = this.registry.get(session.harnessId);
		if (!driver) {
			return this.sessionManager.getStatus(sessionId);
		}

		return driver.status(session);
	}

	/**
	 * Cancel a running session.
	 */
	async cancel(sessionId: string): Promise<void> {
		const session = this.sessionManager.get(sessionId);
		if (!session) {
			throw new Error(`Session "${sessionId}" not found`);
		}

		const driver = this.registry.get(session.harnessId);
		if (!driver) {
			throw new Error(
				`Harness "${session.harnessId}" not found for session`,
			);
		}

		await driver.cancel(session);
		this.activeCount--;
	}

	/**
	 * Approve or reject a permission request.
	 */
	async approve(
		sessionId: string,
		decision: ApprovalDecision,
	): Promise<void> {
		const session = this.sessionManager.get(sessionId);
		if (!session) {
			throw new Error(`Session "${sessionId}" not found`);
		}

		const driver = this.registry.get(session.harnessId);
		if (!driver || !driver.approve) {
			throw new Error(
				`Harness "${session.harnessId}" does not support approval`,
			);
		}

		await driver.approve(session, decision);
	}

	/**
	 * List all active sessions.
	 */
	listSessions(): HarnessSession[] {
		return this.sessionManager.list();
	}

	/**
	 * List all registered harnesses.
	 */
	listHarnesses(): HarnessDriver[] {
		return this.registry.list();
	}

	/**
	 * Process events from a driver's session.
	 */
	private async processEvents(
		driver: HarnessDriver,
		session: HarnessSession,
	): Promise<void> {
		try {
			for await (const event of driver.events(session)) {
				this.sessionManager.processEvent(event);

				// Auto-approve if configured
				if (
					this.config.autoApproveTools &&
					event.type === "permission_requested"
				) {
					const permEvent = event as any;
					if (driver.approve) {
						await driver.approve(session, {
							requestId: permEvent.approval.id,
							approved: true,
						});
					}
				}
			}
		} catch (error) {
			console.error(
				`Event processing error for session ${session.id}:`,
				error,
			);
		} finally {
			// Check if session ended
			const current = this.sessionManager.get(session.id);
			if (
				current &&
				(current.state === "cancelled" ||
					current.state === "completed" ||
					current.state === "terminated" ||
					current.state === "failed")
			) {
				this.activeCount--;
				// Clean up sandbox if it exists for this session
				const sandbox = this.sandboxes.get(session.id);
				if (sandbox) {
					try {
						await sandbox.destroy();
					} catch {
						// Sandbox already destroyed
					}
					this.sandboxes.delete(session.id);
				}
			}
		}
	}

	/**
	 * Get the sandbox for a session (if one was created).
	 */
	getSandbox(sessionId: string): SandboxSession | undefined {
		return this.sandboxes.get(sessionId);
	}

	/**
	 * Clean up all resources.
	 */
	async dispose(): Promise<void> {
		// Destroy all sandboxes
		for (const sandbox of this.sandboxes.values()) {
			try {
				await sandbox.destroy();
			} catch {
				// Sandbox already destroyed
			}
		}
		this.sandboxes.clear();

		// Dispose all drivers
		for (const driver of this.registry.list()) {
			if (driver.dispose) {
				await driver.dispose();
			}
		}
	}
}

/** Global singleton orchestrator. */
export const orchestrator = new HarnessOrchestrator();
