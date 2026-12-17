#!/usr/bin/env node
/**
 * Validate the module before it is packed: the manifest, its scripts and translations, every JSON source document,
 * the roll table ranges, links, images and macros, and the generated Quick Start adventure.
 *
 * Run by `npm run build` before anything is staged, so a release cannot ship a table that rolls nothing, a link to a
 * document that no longer exists, a macro that fails to parse or calls a missing API, or an exported user id.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { buildAdventure, ADVENTURE_PACK } from "./build-adventure.mjs";
import { TABLES } from "../esmodules/constants.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const MODULE_ID = "void-1680-am";

/** The broadcast steps the module's API offers its macros (esmodules/void-1680-am.js). */
export const API_METHODS = ["beginBroadcast", "concludeBroadcast", "resetTables", "songBlock", "call"];

/** Calls Foundry v13 or v14 has deprecated, each of which logs a compatibility warning when it runs. */
export const DEPRECATED_APIS = [
	{ pattern: /\.results\[\d+\]\.text\b|\bitems\[\d+\]\.text\b/, use: "TableResult#description" },
	{ pattern: /\.getChatText\(\)/, use: "TableResult#description (getChatText is deprecated in v13)" },
	{ pattern: /\.documentId\b|\.documentCollection\b/, use: "TableResult#documentUuid (deprecated in v13)" },
	{ pattern: /\bnew Dialog\(|\bDialog\.(prompt|confirm|wait)\(/, use: "foundry.applications.api.DialogV2" },
	{ pattern: /\brollMode:/, use: "no rollMode option; draws use the user's mode (deprecated in v14)" },
	{
		// The v13 fallback, guarded by a check for the v14 API, is the one acceptable use.
		pattern: /^(?!.*\belse\b).*ChatMessage\.applyRollMode\(/m,
		use: "ChatMessage.applyMode where it exists (applyRollMode is deprecated in v14)"
	}
];

/** The `_key` collection prefix for each pack type. */
const KEY_PREFIX = { RollTable: "tables", Macro: "macros", JournalEntry: "journal", Adventure: "adventures" };

/** The adventure collections, by the document type their UUIDs name. */
const COLLECTIONS = { RollTable: "tables", Macro: "macros", JournalEntry: "journal", Folder: "folders" };

const LINK = /@(?:UUID|Compendium)\[([^\]]+)\]/g;
const IMPORT = /^\s*(?:import|export)\s[^"']*?from\s+["'](\.[^"']+)["']/gm;
const I18N = /game\.i18n\.(?:localize|format)\(\s*"([^"]+)"/g;
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

/**
 * Collapse sorted numbers into "1-3,7" for messages.
 * @param {number[]} numbers
 * @returns {string}
 */
export function formatRanges(numbers) {
	const parts = [];
	let start = null;
	let previous = null;
	for (const n of [...numbers].sort((a, b) => a - b)) {
		if (start !== null && n === previous + 1) {
			previous = n;
			continue;
		}
		if (start !== null) parts.push(start === previous ? `${start}` : `${start}-${previous}`);
		start = previous = n;
	}
	if (start !== null) parts.push(start === previous ? `${start}` : `${start}-${previous}`);
	return parts.join(",");
}

/**
 * The lowest and highest totals of an `NdM` or `NdM+K` formula, or null for any other formula.
 * @param {string} formula
 * @returns {{low: number, high: number}|null}
 */
export function formulaBounds(formula) {
	const match = /^\s*(\d*)d(\d+)\s*(?:([+-])\s*(\d+))?\s*$/.exec(formula ?? "");
	if (!match) return null;
	const count = Number(match[1] || 1);
	const modifier = match[3] ? Number(`${match[3]}${match[4]}`) : 0;
	return { low: count + modifier, high: count * Number(match[2]) + modifier };
}

/**
 * Check a roll table's formula and ranges, and that its results are in the v13 format.
 *
 * Every total of the formula has to be covered exactly once, with one exception: a text result paired with a
 * document result at the same range. Foundry draws every result whose range holds the roll, which is how a Caller
 * ID card shows its text and rolls its suit's table.
 * @param {object} table   The RollTable source.
 * @returns {string[]} Problems found, empty if none.
 */
export function checkTable(table) {
	const problems = [];
	const results = table.results ?? [];
	if (!results.length) return ["has no results"];

	const bounds = formulaBounds(table.formula);
	if (!bounds) problems.push(`formula ${JSON.stringify(table.formula ?? "")} is not NdM or NdM+K`);

	const byRange = new Map();
	for (const result of results) {
		if (!["text", "document"].includes(result.type)) problems.push(`result ${result._id} has type ${result.type}`);
		if ("text" in result || "documentId" in result || "documentCollection" in result) {
			problems.push(`result ${result._id} uses pre-v13 fields`);
		}
		if (result.type === "document" && !result.documentUuid) {
			problems.push(`document result ${result._id} has no documentUuid`);
		}
		const [low, high] = result.range ?? [];
		if (!Number.isInteger(low) || !Number.isInteger(high) || low > high) {
			problems.push(`result ${result._id} has range ${JSON.stringify(result.range)}`);
			continue;
		}
		const key = `${low}-${high}`;
		byRange.set(key, [...(byRange.get(key) ?? []), result]);
	}

	const coverage = new Map();
	for (const group of byRange.values()) {
		const pair = group.length === 2 && new Set(group.map((r) => r.type)).size === 2;
		for (const result of pair ? group.slice(0, 1) : group) {
			for (let n = result.range[0]; n <= result.range[1]; n++) coverage.set(n, (coverage.get(n) ?? 0) + 1);
		}
	}

	if (bounds) {
		const missing = [];
		const doubled = [];
		for (let n = bounds.low; n <= bounds.high; n++) {
			const hits = coverage.get(n) ?? 0;
			if (hits === 0) missing.push(n);
			if (hits > 1) doubled.push(n);
		}
		const outside = [...coverage.keys()].filter((n) => n < bounds.low || n > bounds.high);
		if (missing.length) problems.push(`no result for ${formatRanges(missing)}`);
		if (doubled.length) problems.push(`more than one result for ${formatRanges(doubled)}`);
		if (outside.length) problems.push(`results outside ${table.formula}: ${formatRanges(outside)}`);
	}
	return problems;
}

/**
 * Check a script macro parses, calls the module's API, and avoids deprecated APIs and implicit globals.
 * @param {string} command   The macro's code.
 * @returns {string[]}
 */
export function checkMacro(command) {
	const problems = [];
	try {
		// Foundry runs a script macro as the body of an async function, so it is parsed the same way.
		new AsyncFunction(command);
	} catch (error) {
		problems.push(`does not parse: ${error.message}`);
	}
	for (const { pattern, use } of DEPRECATED_APIS) {
		if (pattern.test(command)) problems.push(`uses a deprecated API; use ${use}`);
	}
	if (/[(,]\s*[A-Za-z_$][\w$]*\s*=(?![=>])/.test(command)) {
		problems.push("assigns a variable inside a call's arguments, which creates a global");
	}
	const calls = Array.from(command.matchAll(/\bapi\.(\w+)\(/g), ([, method]) => method);
	if (!calls.length) problems.push("does not call the module's API");
	for (const method of calls) {
		if (!API_METHODS.includes(method)) problems.push(`calls api.${method}, which the module does not offer`);
	}
	return problems;
}

/**
 * Check a document carries no user ids from the world it was exported from, anywhere in it: `ownership` may only
 * hold `default`, and `_stats.lastModifiedBy` must be empty. A macro's `author` is required, and Foundry replaces it
 * with the importing user, so it is not checked.
 * @param {object} doc
 * @returns {string[]}
 */
export function checkPersonalIds(doc) {
	const problems = [];
	const visit = (node, where) => {
		if (Array.isArray(node)) return node.forEach((child, i) => visit(child, `${where}[${child?._id ?? i}]`));
		if (!node || typeof node !== "object") return;
		if (node.ownership && typeof node.ownership === "object") {
			const users = Object.keys(node.ownership).filter((key) => key !== "default");
			if (users.length) problems.push(`${where} ownership names user ${users.join(", ")}; keep only "default"`);
		}
		const editor = node._stats?.lastModifiedBy;
		if (editor) problems.push(`${where} _stats.lastModifiedBy is ${editor}`);
		for (const [key, value] of Object.entries(node)) {
			if (key !== "ownership" && key !== "_stats") visit(value, where ? `${where}.${key}` : key);
		}
	};
	visit(doc, "document");
	return problems.map((problem) => problem.replace(/^document\./, ""));
}

/**
 * Every link target in a document: enricher links in its text and the UUIDs of document results.
 * @param {object} doc
 * @returns {string[]}
 */
export function linkTargets(doc) {
	const targets = Array.from(JSON.stringify(doc).matchAll(LINK), ([, target]) => target);
	const visit = (node) => {
		if (!node || typeof node !== "object") return;
		if (node.type === "document" && typeof node.documentUuid === "string") targets.push(node.documentUuid);
		Object.values(node).forEach(visit);
	};
	visit(doc);
	return targets;
}

/**
 * Every file path a document points at: `img` and `src` fields, and `<img src>` in its HTML.
 * @param {object} doc
 * @returns {string[]}
 */
export function filePaths(doc) {
	const paths = new Set();
	const visit = (node) => {
		if (!node || typeof node !== "object") return;
		for (const [key, value] of Object.entries(node)) {
			if (typeof value !== "string") visit(value);
			else {
				if (["img", "src"].includes(key) && value) paths.add(value);
				for (const [, src] of value.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)) paths.add(src);
			}
		}
	};
	visit(doc);
	return [...paths].filter((p) => !/^(https?:|data:)/.test(p));
}

/**
 * Check an adventure: unique ids, folders that exist and match, and bare `Type.id` links, which resolve in the world
 * the adventure is imported into, pointing at documents the adventure brings.
 * @param {object} adventure
 * @returns {string[]}
 */
export function checkAdventure(adventure) {
	const problems = [];
	const ids = new Map();
	for (const [type, key] of Object.entries(COLLECTIONS)) {
		const set = new Set();
		for (const doc of adventure[key] ?? []) {
			if (set.has(doc._id)) problems.push(`${type} _id ${doc._id} is used twice`);
			set.add(doc._id);
		}
		ids.set(type, set);
	}
	const folders = new Map((adventure.folders ?? []).map((folder) => [folder._id, folder]));
	for (const [type, key] of Object.entries(COLLECTIONS)) {
		for (const doc of adventure[key] ?? []) {
			if (!doc.folder) continue;
			const folder = folders.get(doc.folder);
			const expected = type === "Folder" ? doc.type : type;
			if (!folder) problems.push(`${type} ${doc.name} is in folder ${doc.folder}, which is not in the adventure`);
			else if (folder.type !== expected) {
				problems.push(`${type} ${doc.name} is in ${folder.type} folder ${folder.name}`);
			}
		}
	}
	for (const target of linkTargets(adventure)) {
		const parts = target.split(".");
		if (parts[0] === "Compendium") problems.push(`links to ${target} in a compendium; link the imported document`);
		else if (!ids.get(parts[0])?.has(parts.at(-1))) {
			problems.push(`links to ${target}, which is not in the adventure`);
		}
	}
	return problems;
}

/**
 * Read every JSON document in a pack source directory.
 * @param {string} dir
 * @returns {{file: string, doc: object}[]}
 */
export function readPack(dir) {
	return fs
		.readdirSync(dir)
		.filter((name) => name.endsWith(".json"))
		.sort()
		.map((name) => {
			const file = path.join(dir, name);
			return { file, doc: JSON.parse(fs.readFileSync(file, "utf8")) };
		});
}

/**
 * Check the relative imports of an ES module, and of what it imports, resolve.
 * @param {string} file
 * @param {Set<string>} [seen]
 * @returns {{problems: string[], files: string[]}}
 */
function walkImports(file, seen = new Set()) {
	const problems = [];
	if (seen.has(file)) return { problems, files: [...seen] };
	seen.add(file);
	for (const [, specifier] of fs.readFileSync(file, "utf8").matchAll(IMPORT)) {
		const target = path.resolve(path.dirname(file), specifier);
		if (!fs.existsSync(target)) problems.push(`${path.basename(file)} imports ${specifier}, which does not exist`);
		else problems.push(...walkImports(target, seen).problems);
	}
	return { problems, files: [...seen] };
}

/**
 * Validate the whole module.
 * @param {string} [root]   The project directory.
 * @returns {{errors: string[], summary: string}}
 */
export function validate(root = ROOT) {
	const errors = [];
	const relative = (file) => path.relative(root, file);

	const manifest = JSON.parse(fs.readFileSync(path.join(root, "module.json"), "utf8"));
	if (manifest.id !== MODULE_ID) errors.push(`module.json: id is ${manifest.id}, expected ${MODULE_ID}`);
	if (manifest.relationships?.systems?.length) {
		errors.push("module.json: VOID 1680 AM works in any system, so relationships.systems must stay empty");
	}

	const scripts = [];
	for (const file of manifest.esmodules ?? []) {
		const full = path.join(root, file);
		if (!fs.existsSync(full)) errors.push(`module.json: ${file} does not exist`);
		else {
			const { problems, files } = walkImports(full);
			errors.push(...problems.map((problem) => `esmodules: ${problem}`));
			scripts.push(...files);
		}
	}
	const translations = {};
	for (const language of manifest.languages ?? []) {
		const full = path.join(root, language.path);
		if (!fs.existsSync(full)) errors.push(`module.json: ${language.path} does not exist`);
		else translations[language.lang] = JSON.parse(fs.readFileSync(full, "utf8"));
	}
	for (const file of new Set(scripts)) {
		for (const [, key] of fs.readFileSync(file, "utf8").matchAll(I18N)) {
			const value = key.split(".").reduce((node, part) => node?.[part], translations.en);
			if (typeof value !== "string") errors.push(`${relative(file)}: ${key} is not in lang/en.json`);
		}
	}

	const packs = new Map();
	for (const pack of manifest.packs ?? []) {
		const name = path.basename(pack.path);
		if (pack.type === "Adventure") {
			if (name !== ADVENTURE_PACK) errors.push(`module.json: adventure pack path should end ${ADVENTURE_PACK}`);
			continue;
		}
		const dir = path.join(root, "json-packs", name);
		if (!fs.existsSync(dir)) errors.push(`module.json: pack ${pack.name} has no source in ${relative(dir)}`);
		else packs.set(pack.name, { type: pack.type, entries: readPack(dir) });
	}
	for (const entry of fs.readdirSync(path.join(root, "json-packs"), { withFileTypes: true })) {
		const listed = (manifest.packs ?? []).some((pack) => path.basename(pack.path) === entry.name);
		if (entry.isDirectory() && !listed) errors.push(`json-packs/${entry.name} is not a pack in module.json`);
	}

	const ids = new Map();
	const tablesByName = new Map();
	for (const [name, { entries }] of packs) {
		const set = new Set();
		for (const { doc } of entries) {
			set.add(doc._id);
			for (const page of doc.pages ?? []) set.add(page._id);
			if (doc.results) tablesByName.set(doc.name, doc._id);
		}
		ids.set(name, set);
	}

	let tables = 0;
	let macros = 0;
	let links = 0;
	let files = 0;
	const used = new Set();
	const ownPrefix = `modules/${MODULE_ID}/`;

	for (const [packName, { type, entries }] of packs) {
		const seen = new Set();
		const folderDocs = entries.filter(({ doc }) => doc._key?.startsWith("!folders!"));
		const folders = new Map(folderDocs.map(({ doc }) => [doc._id, doc]));
		for (const { file, doc } of entries) {
			const where = relative(file);
			const report = (problems) => problems.forEach((problem) => errors.push(`${where}: ${problem}`));
			const isFolder = doc._key?.startsWith("!folders!");
			if (seen.has(doc._id)) report([`_id ${doc._id} is used twice in ${packName}`]);
			seen.add(doc._id);
			const expectedKey = isFolder ? `!folders!${doc._id}` : `!${KEY_PREFIX[type]}!${doc._id}`;
			if (doc._key !== expectedKey) report([`_key is ${doc._key}, expected ${expectedKey}`]);
			report(checkPersonalIds(doc));
			if (doc.folder && folders.get(doc.folder)?.type !== (isFolder ? doc.type : type)) {
				report([`is in folder ${doc.folder}, which is not a ${type} folder in ${packName}`]);
			}
			if (isFolder) continue;

			if (type === "RollTable") {
				tables++;
				report(checkTable(doc));
			}
			if (type === "Macro") {
				macros++;
				if (doc.type !== "script") report(["is not a script macro"]);
				report(checkMacro(doc.command ?? ""));
			}

			for (const target of linkTargets(doc)) {
				const [packageId, linkPack] = target.replace(/^Compendium\./, "").split(".");
				links++;
				if (packageId !== MODULE_ID) report([`links to ${target}, outside this module`]);
				else if (!ids.get(linkPack)?.has(target.split(".").at(-1))) {
					report([`links to ${target}, which does not exist`]);
				}
			}
			for (const src of filePaths(doc)) {
				if (!src.startsWith(ownPrefix)) {
					if (!src.startsWith("icons/")) report([`${src} is not in this module or core`]);
					continue;
				}
				files++;
				const local = src.slice(ownPrefix.length);
				used.add(local);
				if (!fs.existsSync(path.join(root, local))) report([`${src} does not exist`]);
			}
		}
	}

	// The constants name each table by id and by name; both have to match the pack, or the lookups disagree.
	for (const [key, ref] of Object.entries(TABLES)) {
		const id = tablesByName.get(ref.name);
		if (!id) errors.push(`esmodules/constants.js: TABLES.${key} names "${ref.name}", which is not a table`);
		else if (id !== ref.id) {
			errors.push(`esmodules/constants.js: TABLES.${key} has id ${ref.id}, but the table is ${id}`);
		}
	}

	const adventure = buildAdventure(root);
	used.add(adventure.img.slice(ownPrefix.length));
	errors.push(...checkAdventure(adventure).map((problem) => `adventure: ${problem}`));
	errors.push(...checkPersonalIds(adventure).map((problem) => `adventure: ${problem}`));

	// Everything in assets/ and docs/ ships in every release, so it has to be used.
	for (const dir of ["assets/icons", "docs"]) {
		const full = path.join(root, dir);
		for (const name of fs.existsSync(full) ? fs.readdirSync(full) : []) {
			const file = `${dir}/${name}`;
			if (!name.startsWith(".") && !used.has(file)) errors.push(`${file} is not used; remove it`);
		}
	}

	const summary = `${tables} tables, ${macros} macros, ${links} links, ${files} files checked`;
	return { errors, summary };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const { errors, summary } = validate();
	if (errors.length) {
		for (const line of errors) console.error(`error: ${line}`);
		console.error(`Validation failed with ${errors.length} error(s) (${summary}).`);
		process.exit(1);
	}
	console.log(`Validation passed (${summary}).`);
}
