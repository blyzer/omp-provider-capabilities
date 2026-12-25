/** Kilo Code adapter: runs the `kilo acp` command and talks ACP to it. */

import { AcpHarnessAdapter, type AcpHarnessOptions } from "@omp-provider-capabilities/harness";

export class KiloCodeAdapter extends AcpHarnessAdapter {
	constructor(options?: AcpHarnessOptions) {
		super(
			{
				id: "kilo-code",
				name: "Kilo Code",
				command: process.env.KILO_CODE_PATH || "kilo",
				args: ["acp"],
				prefix: "kilo",
			},
			options,
		);
	}
}

export function createKiloCodeAdapter(options?: AcpHarnessOptions): KiloCodeAdapter {
	return new KiloCodeAdapter(options);
}
