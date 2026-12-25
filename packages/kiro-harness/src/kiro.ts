/** Kiro adapter: runs the `kiro-cli acp` command and talks ACP to it. */

import { AcpHarnessAdapter, type AcpHarnessOptions } from "@omp-provider-capabilities/harness";

export class KiroAdapter extends AcpHarnessAdapter {
	constructor(options?: AcpHarnessOptions) {
		super(
			{
				id: "kiro",
				name: "Kiro",
				command: process.env.KIRO_PATH || "kiro-cli",
				args: ["acp"],
				prefix: "kiro",
			},
			options,
		);
	}
}

export function createKiroAdapter(options?: AcpHarnessOptions): KiroAdapter {
	return new KiroAdapter(options);
}
