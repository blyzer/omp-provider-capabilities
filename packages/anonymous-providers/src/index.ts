/**
 * Anonymous provider extension for OMPv1.
 *
 * Registers authentication-free providers natively through `registerProvider`, only after
 * the user opts in per provider (`anonymous.<name>.enabled: true`, or the environment
 * variable `OMP_PROVIDER_CAPABILITIES_ANONYMOUS_<NAME>_ENABLED=true`). No proxy, no stored
 * credential and no fall back from a free model to a paid one.
 */
import * as fs from "node:fs";
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { agentFile, createTableRegistrar, getSettings, pickLanguage } from "@omp-provider-capabilities/core";
import { TRANSLATED_NOTICES } from "./notices";
import { ANONYMOUS_ROWS, type AnonymousRow, isRowEnabled, parseExistingProviders } from "./rows";

export { ANONYMOUS_ROWS, AIHORDE_ROW, KILO_ROW, LLM7_ROW } from "./rows";

function readExistingProviders() {
	try {
		return parseExistingProviders(fs.readFileSync(agentFile("models"), "utf-8"));
	} catch {
		return [];
	}
}

/** Notices already shown. Subagents load the extension again in the same process. */
const shown = new Set<string>();

export default function anonymousProvidersExtension(pi: ExtensionAPI) {
	const notices: string[] = [];
	const settings = getSettings();

	// Register while the extension loads: OMP needs the models for `omp models` and `--model`
	// before any session starts. OMP also removes the providers itself. Doing that here on shutdown would
	// take them from the parent session whenever a subagent ends.
	const outcomes = createTableRegistrar(pi, ANONYMOUS_ROWS, {
		isEnabled: (row) => isRowEnabled(settings, (row as AnonymousRow).settingKey),
		existing: readExistingProviders,
		fetch,
		notify: (message, id) => notices.push(pickLanguage(TRANSLATED_NOTICES[id] ?? {}) ?? message),
	}).sync();

	pi.on("session_start", async (_event, ctx) => {
		for (const outcome of outcomes) {
			if (outcome.status !== "disabled") pi.logger.debug(`anonymous provider ${outcome.id}: ${outcome.status}`);
		}
		const unseen = notices.filter((notice) => !shown.has(notice));
		if (unseen.length === 0) return;
		for (const notice of unseen) shown.add(notice);
		// One message, because a second one can replace the first on screen.
		const message = unseen.join("\n\n");
		if (ctx.hasUI) ctx.ui?.notify?.(message, "warning");
		else process.stderr.write(`${message}\n`);
	});
}
