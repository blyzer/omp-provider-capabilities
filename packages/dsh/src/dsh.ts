/** DeepSeek Harness adapter: runs the `dsh acp` command of DeepSeek Harness (DSH) and talks ACP to it. */

import { AcpHarnessAdapter, type AcpHarnessOptions } from "@omp-provider-capabilities/harness";

export class DshAdapter extends AcpHarnessAdapter {
	constructor(options?: AcpHarnessOptions) {
		super(
			{
				id: "dsh",
				name: "DeepSeek Harness",
				command: process.env.DSH_PATH || "dsh",
				args: ["acp"],
				prefix: "dsh",
			},
			options,
		);
	}
}

export function createDshAdapter(options?: AcpHarnessOptions): DshAdapter {
	return new DshAdapter(options);
}
