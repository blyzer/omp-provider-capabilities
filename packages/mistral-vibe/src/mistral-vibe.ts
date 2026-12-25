/** Mistral Vibe adapter: runs `vibe-acp`, which the Vibe CLI installs and talks ACP to it. */

import { AcpHarnessAdapter, type AcpHarnessOptions } from "@omp-provider-capabilities/harness";

export class MistralVibeAdapter extends AcpHarnessAdapter {
	constructor(options?: AcpHarnessOptions) {
		super(
			{
				id: "mistral-vibe",
				name: "Mistral Vibe",
				command: process.env.MISTRAL_VIBE_ACP_PATH || process.env.VIBE_ACP_PATH || "vibe-acp",
				args: [],
				prefix: "vibe",
			},
			options,
		);
	}
}

export function createMistralVibeAdapter(options?: AcpHarnessOptions): MistralVibeAdapter {
	return new MistralVibeAdapter(options);
}
