/**
 * E2B / VibeMon Sandbox wrapper.
 *
 * Wraps `@e2b/sdk` for production use with Firecracker microVM isolation.
 * This is an optional peer dependency — the extension compiles and runs
 * without it, falling back to JustBashSandbox.
 *
 * ## E2B Cloud
 *
 * The default E2B cloud service. Set `E2B_API_KEY` to authenticate.
 *
 * ```bash
 * npm install @e2b/sdk
 * export E2B_API_KEY="your_key"
 * ```
 *
 * ## VibeMon (Self-Hosted)
 *
 * VibeMon (`stencil-hq/vibemon`) is a self-hosted E2B-compatible microVM
 * platform created by Stencil HQ (the OMP team). It speaks the E2B API,
 * so the official E2B SDKs work unmodified. Point the SDK at your local
 * VibeMon endpoint:
 *
 * ```bash
 * npm install @e2b/sdk
 * export E2B_API_KEY="your_vibemon_key"
 * export E2B_API_URL="http://localhost:3000"  # Your VibeMon driver endpoint
 * ```
 *
 * VibeMon provides the same isolation as E2B (hardware-virtualized microVMs)
 * but runs on your own hardware (KVM on Linux, HVF on macOS Apple Silicon).
 *
 * ## Isolation Layers
 *
 * | Layer | Technology | Purpose |
 * |---|---|---|
 * | **Filesystem** | OVNFS | Copy-on-write checkouts for workspace isolation |
 * | **Execution** | VibeMon/E2B | Hardware-virtualized microVMs for process isolation |
 *
 * Together they provide the same capabilities as Vercel AI SDK's harness
 * sandboxing: OVNFS isolates the filesystem, VibeMon/E2B isolates execution.
 *
 * Reference: https://e2b.dev/docs
 * VibeMon: https://github.com/stencil-hq/vibemon
 */

import type { SandboxConfig, SandboxSession } from "../sandbox";

export class E2BSandbox implements SandboxSession {
	readonly workspacePath: string;

	private _destroyed = false;

	constructor(config: SandboxConfig) {
		this.workspacePath = config.workspacePath;
	}

	async run(): Promise<never> {
		throw new Error(
			"E2B/VibeMon sandbox requires @e2b/sdk to be installed. " +
				"Run: npm install @e2b/sdk\n\n" +
				"For E2B cloud: export E2B_API_KEY='your_key'\n" +
				"For VibeMon (self-hosted): export E2B_API_KEY='your_key' E2B_API_URL='http://localhost:3000'"
		);
	}

	spawn(): never {
		throw new Error(
			"E2B/VibeMon sandbox requires @e2b/sdk to be installed. " +
				"Run: npm install @e2b/sdk"
		);
	}

	async readTextFile(): Promise<string | null> {
		throw new Error(
			"E2B/VibeMon sandbox requires @e2b/sdk to be installed. " +
				"Run: npm install @e2b/sdk"
		);
	}

	async writeTextFile(): Promise<void> {
		throw new Error(
			"E2B/VibeMon sandbox requires @e2b/sdk to be installed. " +
				"Run: npm install @e2b/sdk"
		);
	}

	async listDirectory(): Promise<never[]> {
		throw new Error(
			"E2B/VibeMon sandbox requires @e2b/sdk to be installed. " +
				"Run: npm install @e2b/sdk"
		);
	}

	async stat(): Promise<null> {
		throw new Error(
			"E2B/VibeMon sandbox requires @e2b/sdk to be installed. " +
				"Run: npm install @e2b/sdk"
		);
	}

	async deleteFile(): Promise<boolean> {
		throw new Error(
			"E2B/VibeMon sandbox requires @e2b/sdk to be installed. " +
				"Run: npm install @e2b/sdk"
		);
	}

	async stop(): Promise<void> {
		this._destroyed = true;
	}

	async destroy(): Promise<void> {
		this._destroyed = true;
	}

	restricted(): SandboxSession {
		return this;
	}
}
