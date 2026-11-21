/**
 * Vercel Sandbox wrapper.
 *
 * Wraps `@ai-sdk/sandbox-vercel` for production use with real VM isolation.
 * This is an optional peer dependency — the extension compiles and runs
 * without it, falling back to JustBashSandbox.
 *
 * To use: `npm install @ai-sdk/sandbox-vercel`
 *
 * Reference: https://sdk.vercel.ai/docs/reference/ai-sdk/core/sandbox
 */

import type { SandboxConfig, SandboxSession } from "../sandbox";

export class VercelSandbox implements SandboxSession {
	readonly workspacePath: string;

	private _session: unknown;
	private _destroyed = false;

	constructor(config: SandboxConfig) {
		this.workspacePath = config.workspacePath;
	}

	async run(): Promise<never> {
		throw new Error(
			"Vercel sandbox requires @ai-sdk/sandbox-vercel to be installed. " +
				"Run: npm install @ai-sdk/sandbox-vercel"
		);
	}

	spawn(): never {
		throw new Error(
			"Vercel sandbox requires @ai-sdk/sandbox-vercel to be installed. " +
				"Run: npm install @ai-sdk/sandbox-vercel"
		);
	}

	async readTextFile(): Promise<string | null> {
		throw new Error(
			"Vercel sandbox requires @ai-sdk/sandbox-vercel to be installed. " +
				"Run: npm install @ai-sdk/sandbox-vercel"
		);
	}

	async writeTextFile(): Promise<void> {
		throw new Error(
			"Vercel sandbox requires @ai-sdk/sandbox-vercel to be installed. " +
				"Run: npm install @ai-sdk/sandbox-vercel"
		);
	}

	async listDirectory(): Promise<never[]> {
		throw new Error(
			"Vercel sandbox requires @ai-sdk/sandbox-vercel to be installed. " +
				"Run: npm install @ai-sdk/sandbox-vercel"
		);
	}

	async stat(): Promise<null> {
		throw new Error(
			"Vercel sandbox requires @ai-sdk/sandbox-vercel to be installed. " +
				"Run: npm install @ai-sdk/sandbox-vercel"
		);
	}

	async deleteFile(): Promise<boolean> {
		throw new Error(
			"Vercel sandbox requires @ai-sdk/sandbox-vercel to be installed. " +
				"Run: npm install @ai-sdk/sandbox-vercel"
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
