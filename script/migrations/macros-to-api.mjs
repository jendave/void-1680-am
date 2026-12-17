#!/usr/bin/env node
/**
 * One-off migration (1.4.0): replace each macro's copy of the broadcast logic with a call to the module's API, which
 * now holds that logic in esmodules/broadcast.js. Kept for reference; running it again changes nothing.
 */

import fs from "node:fs";
import path from "node:path";

const DIR = "json-packs/void-1680-am-macros";
const ORDINALS = { First: 1, Second: 2, Third: 3, Fourth: 4 };

/**
 * The API call a macro makes, worked out from its name.
 * @param {string} name
 * @returns {string|undefined}
 */
export function apiCall(name) {
	const voices = name.endsWith(" - Voices in the Void");
	const base = name.replace(/ - Voices in the Void$/, "");
	const options = voices ? ", { voices: true }" : "";
	let match;
	if (base === "Beginning Your Broadcast") return "api.beginBroadcast()";
	if (base === "Concluding Your Broadcast") return "api.concludeBroadcast()";
	if (base === "Resetting Roll Tables") return "api.resetTables()";
	if ((match = /^(\w+) Song Block \((\d) Songs\)$/.exec(base))) {
		const songs = voices ? `{ songs: ${match[2]}, voices: true }` : `{ songs: ${match[2]} }`;
		return `api.songBlock(${ORDINALS[match[1]]}, ${songs})`;
	}
	if ((match = /^(\w+) Call$/.exec(base))) return `api.call(${ORDINALS[match[1]]}${options})`;
	return undefined;
}

/**
 * The command for a macro that runs one broadcast step.
 * @param {string} call
 * @returns {string}
 */
export function command(call) {
	return [
		"// Macro by David Hudson under the MIT License.",
		"// Runs one step of a VOID 1680 AM broadcast; see the Gameplay journal entry.",
		'const api = game.modules.get("void-1680-am")?.api;',
		'if (!api) return ui.notifications.error("Enable the VOID 1680 AM module to use this macro.");',
		`await ${call};`,
		""
	].join("\n");
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
	for (const file of fs.readdirSync(DIR)) {
		const full = path.join(DIR, file);
		const doc = JSON.parse(fs.readFileSync(full, "utf8"));
		if (doc._key.startsWith("!folders!")) continue;
		const call = apiCall(doc.name);
		if (!call) throw new Error(`No API call for macro ${doc.name}`);
		doc.command = command(call);
		fs.writeFileSync(full, JSON.stringify(doc, null, 2) + "\n");
		console.log(`${doc.name}: ${call}`);
	}
}
