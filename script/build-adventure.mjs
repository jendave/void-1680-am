#!/usr/bin/env node
/**
 * Generate the Quick Start adventure from the roll table, macro and journal packs, so there is one copy of the
 * content to edit. The adventure source is written under build/ (not committed) and compiled by script/build-packs
 * alongside json-packs/.
 *
 * In the adventure, links into this module's packs become links to the imported world documents: the import keeps
 * every _id, so `RollTable.<id>` finds the table the adventure brought along.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const MODULE_ID = "void-1680-am";
export const ADVENTURE_ID = "void1680amQkStrt";
export const ADVENTURE_PACK = "void-1680-am-adventure";

/** The packs the adventure is made from, by the adventure collection each fills. */
export const SOURCES = {
	tables: "void-1680-am-rolltables",
	macros: "void-1680-am-macros",
	journal: "void-1680-am-journal-entries"
};

const DESCRIPTION =
	"<p>Everything you need to play <em>VOID 1680 AM</em> by Ken Lowery, including the <em>Voices in the Void</em> " +
	"expansion: the song block and caller roll tables, a macro for every step of a broadcast, and the Gameplay and " +
	"Caller Cards journal entries.</p><p>Open the <em>Gameplay</em> journal entry to begin your broadcast.</p>";

/**
 * Read every JSON document in a pack source directory.
 * @param {string} dir
 * @returns {object[]}
 */
export function readPack(dir) {
	return fs
		.readdirSync(dir)
		.filter((name) => name.endsWith(".json"))
		.sort()
		.map((name) => JSON.parse(fs.readFileSync(path.join(dir, name), "utf8")));
}

/**
 * Copy a document for embedding in an adventure: no `_key`s (the adventure has the only one), and links into this
 * module's packs pointed at the world documents instead.
 * @param {object} doc
 * @returns {object}
 */
export function embed(doc) {
	const pattern = new RegExp(`Compendium\\.${MODULE_ID}\\.[\\w-]+\\.(\\w+)\\.([A-Za-z0-9]{16})`, "g");
	const json = JSON.stringify(doc, (key, value) => (key === "_key" ? undefined : value));
	return JSON.parse(json.replace(pattern, "$1.$2"));
}

/**
 * Build the adventure document from the pack sources.
 * @param {string} [root]
 * @returns {object}
 */
export function buildAdventure(root = ROOT) {
	const adventure = {
		name: "VOID 1680 AM",
		img: `modules/${MODULE_ID}/assets/icons/radio-tower.svg`,
		caption: "<p>A solo radio broadcast RPG by Ken Lowery</p>",
		description: DESCRIPTION,
		sort: 0,
		actors: [],
		combats: [],
		items: [],
		journal: [],
		scenes: [],
		tables: [],
		macros: [],
		cards: [],
		playlists: [],
		folders: [],
		_id: ADVENTURE_ID,
		folder: null,
		flags: {},
		_stats: {
			compendiumSource: null,
			duplicateSource: null,
			exportSource: null,
			coreVersion: "13.351",
			systemId: null,
			systemVersion: null,
			createdTime: null,
			modifiedTime: null,
			lastModifiedBy: null
		},
		_key: `!adventures!${ADVENTURE_ID}`
	};
	for (const [collection, pack] of Object.entries(SOURCES)) {
		for (const doc of readPack(path.join(root, "json-packs", pack))) {
			const target = doc._key?.startsWith("!folders!") ? adventure.folders : adventure[collection];
			target.push(embed(doc));
		}
	}
	return adventure;
}

/**
 * Write the adventure source where script/build-packs compiles it.
 * @param {string} [root]
 * @returns {string} The file written.
 */
export function writeAdventure(root = ROOT) {
	const dir = path.join(root, "build", ADVENTURE_PACK);
	fs.rmSync(dir, { recursive: true, force: true });
	fs.mkdirSync(dir, { recursive: true });
	const file = path.join(dir, `VOID_1680_AM_${ADVENTURE_ID}.json`);
	fs.writeFileSync(file, JSON.stringify(buildAdventure(root), null, 2) + "\n");
	return file;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	console.log(`Wrote ${path.relative(ROOT, writeAdventure())}`);
}
