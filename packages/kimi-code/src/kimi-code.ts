/** Kimi Code adapter: runs the `kimi acp` command and talks ACP to it. */

import { AcpHarnessAdapter, type AcpHarnessOptions } from "@omp-provider-capabilities/harness";

export class KimiCodeAdapter extends AcpHarnessAdapter {
	constructor(options?: AcpHarnessOptions) {
		super(
			{
				id: "kimi-code",
				name: "Kimi Code",
				command: process.env.KIMI_CODE_PATH || "kimi",
				args: ["acp"],
				prefix: "kimi",
			},
			options,
		);
	}
}

export function createKimiCodeAdapter(options?: AcpHarnessOptions): KimiCodeAdapter {
	return new KimiCodeAdapter(options);
}
