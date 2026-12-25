/** Grok Build adapter: runs the `grok agent stdio` command and talks ACP to it. */

import { AcpHarnessAdapter, type AcpHarnessOptions } from "@omp-provider-capabilities/harness";

export class GrokBuildAdapter extends AcpHarnessAdapter {
	constructor(options?: AcpHarnessOptions) {
		super(
			{
				id: "grok-build",
				name: "Grok Build",
				command: process.env.GROK_BUILD_PATH || "grok",
				args: ["agent", "stdio"],
				prefix: "grok",
			},
			options,
		);
	}
}

export function createGrokBuildAdapter(options?: AcpHarnessOptions): GrokBuildAdapter {
	return new GrokBuildAdapter(options);
}
