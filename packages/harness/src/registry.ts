/**
 * Harness registry — manages available harness drivers and selection.
 *
 * The registry tracks all registered harness drivers and provides
 * capability-based selection using deterministic rules.
 */

import type { HarnessDriver } from "./driver";
import type { HarnessCapabilities, HarnessProtocol } from "./types";

/**
 * Selection criteria for choosing a harness.
 */
export interface HarnessSelectionCriteria {
	/** Required protocol. */
	protocol?: HarnessProtocol;
	/** Required capabilities. */
	requiredCapabilities?: (keyof HarnessCapabilities)[];
	/** Preferred harness IDs (ordered by preference). */
	preferredHarnesses?: string[];
	/** Required model. */
	model?: string;
	/** Required workspace path. */
	workspacePath?: string;
	/** Whether session persistence is required. */
	requiresPersistence?: boolean;
	/** Whether cancellation is required. */
	requiresCancellation?: boolean;
	/** Whether permission handling is required. */
	requiresPermissions?: boolean;
}

/**
 * Result of harness selection.
 */
export interface HarnessSelectionResult {
	/** Selected driver. */
	driver: HarnessDriver;
	/** Reason for selection. */
	reason: string;
	/** Capabilities that matched. */
	matchedCapabilities: (keyof HarnessCapabilities)[];
}

/**
 * Registry of available harness drivers.
 */
export class HarnessRegistry {
	private drivers = new Map<string, HarnessDriver>();

	/** Register a harness driver. */
	register(driver: HarnessDriver): void {
		if (this.drivers.has(driver.id)) {
			console.warn(
				`Harness driver "${driver.id}" is already registered. Replacing.`,
			);
		}
		this.drivers.set(driver.id, driver);
	}

	/** Unregister a harness driver. */
	unregister(id: string): void {
		this.drivers.delete(id);
	}

	/** Get a driver by ID. */
	get(id: string): HarnessDriver | undefined {
		return this.drivers.get(id);
	}

	/** List all registered drivers. */
	list(): HarnessDriver[] {
		return Array.from(this.drivers.values());
	}

	/**
	 * Select a harness based on criteria.
	 *
	 * Uses deterministic capability-based selection. An LLM may recommend
	 * a harness, but this method validates eligibility using explicit rules.
	 */
	select(criteria: HarnessSelectionCriteria): HarnessSelectionResult | null {
		const candidates = this.list();
		const matched = new Map<HarnessDriver, (keyof HarnessCapabilities)[]>();

		for (const driver of candidates) {
			const caps = driver.capabilities();
			const matchedCaps: (keyof HarnessCapabilities)[] = [];

			// Check protocol
			if (criteria.protocol && caps.protocol !== criteria.protocol) {
				continue;
			}

			// Check required capabilities
			let allRequired = true;
			for (const cap of criteria.requiredCapabilities || []) {
				if (caps[cap]) {
					matchedCaps.push(cap);
				} else {
					allRequired = false;
					break;
				}
			}
			if (!allRequired) continue;

			// Check specific requirements
			if (criteria.requiresPersistence && !caps.persistentSessions) continue;
			if (criteria.requiresCancellation && !caps.cancellation) continue;
			if (criteria.requiresPermissions && !caps.permissionHandling) continue;

			matched.set(driver, matchedCaps);
		}

		if (matched.size === 0) {
			return null;
		}

		// Apply preference order
		if (criteria.preferredHarnesses) {
			for (const prefId of criteria.preferredHarnesses) {
				const prefDriver = this.drivers.get(prefId);
				if (prefDriver && matched.has(prefDriver)) {
					const matchedCaps = matched.get(prefDriver)!;
					return {
						driver: prefDriver,
						reason: `Preferred harness "${prefId}" matched all criteria`,
						matchedCapabilities: matchedCaps,
					};
				}
			}
		}

		// Default: return the first match
		const [driver, matchedCaps] = matched.entries().next().value!;
		return {
			driver,
			reason: `First matching harness by capability`,
			matchedCapabilities: matchedCaps,
		};
	}

	/**
	 * Find all drivers that support a given protocol.
	 */
 findByProtocol(protocol: HarnessProtocol): HarnessDriver[] {
		return this.list().filter(
			(d) => d.capabilities().protocol === protocol,
		);
	}

	/**
	 * Find all drivers that support a given capability.
	 */
 findByCapability(capability: keyof HarnessCapabilities): HarnessDriver[] {
		return this.list().filter((d) => d.capabilities()[capability]);
	}
}

/** Global singleton registry. */
export const harnessRegistry = new HarnessRegistry();
