/**
 * Anonymous provider extension for OMPv1.
 *
 * Registers authentication-free providers natively through `registerProvider`, only after
 * the user opts in per provider (`anonymous.<name>.enabled: true`, or the environment
 * variable `OMP_PROVIDER_CAPABILITIES_ANONYMOUS_<NAME>_ENABLED=true`). No proxy, no stored
 * credential and no fall back from a free model to a paid one.
 */
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { createTableRegistrar, getSettings, type TableRegistrar } from "@omp-provider-capabilities/core";
import { ANONYMOUS_ROWS, type AnonymousRow, isRowEnabled, parseExistingProviders } from "./rows";

export { ANONYMOUS_ROWS, AIHORDE_ROW, KILO_ROW, LLM7_ROW } from "./rows";

function readExistingProviders() {
	try {
		return parseExistingProviders(fs.readFileSync(path.join(os.homedir(), ".omp", "agent", "models.yml"), "utf-8"));
	} catch {
		return [];
	}
}

export default function anonymousProvidersExtension(pi: ExtensionAPI) {
	let registrar: TableRegistrar | undefined;

	pi.on("session_start", async (_event, ctx) => {
		registrar = createTableRegistrar(pi, ANONYMOUS_ROWS, {
			isEnabled: (row) => isRowEnabled(getSettings(), (row as AnonymousRow).settingKey),
			existing: readExistingProviders,
			fetch,
			notify: (message) => (ctx.ui?.notify ? ctx.ui.notify(message, { type: "warning" }) : pi.logger.warn(message)),
		});
		for (const outcome of registrar.sync()) {
			if (outcome.status !== "disabled") pi.logger.debug(`anonymous provider ${outcome.id}: ${outcome.status}`);
		}
	});

	pi.on("session_shutdown", async () => {
		registrar?.dispose();
		registrar = undefined;
	});
}
