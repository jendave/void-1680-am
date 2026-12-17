import { describe, expect, it } from "vitest";

import {
	checkAdventure,
	checkMacro,
	checkPersonalIds,
	checkTable,
	filePaths,
	formatRanges,
	formulaBounds,
	linkTargets,
	validate
} from "../script/validate.mjs";

const text = (low, high) => ({ _id: `t${low}`, type: "text", range: [low, high], description: "x" });
const link = (low, high) => ({ _id: `d${low}`, type: "document", range: [low, high], documentUuid: "RollTable.x" });

describe("formatRanges and formulaBounds", () => {
	it("collapses runs", () => {
		expect(formatRanges([7, 1, 2, 3, 9, 10])).toBe("1-3,7,9-10");
	});

	it("reads NdM and NdM+K formulas", () => {
		expect(formulaBounds("1d12")).toEqual({ low: 1, high: 12 });
		expect(formulaBounds("1d9+1")).toEqual({ low: 2, high: 10 });
		expect(formulaBounds("2d6 - 1")).toEqual({ low: 1, high: 11 });
		expect(formulaBounds("")).toBeNull();
	});
});

describe("checkTable", () => {
	it("accepts a song block's 1d9+1 cards", () => {
		const results = [2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => text(n, n));
		expect(checkTable({ formula: "1d9+1", results })).toEqual([]);
	});

	it("accepts a Caller ID card's text paired with its suit table link", () => {
		expect(checkTable({ formula: "1d2", results: [text(1, 1), link(1, 1), text(2, 2), link(2, 2)] })).toEqual([]);
	});

	it("reports two text results at the same range, gaps and results outside the formula", () => {
		const table = { formula: "1d4", results: [text(1, 1), text(1, 1), text(3, 6)] };
		expect(checkTable(table)).toEqual([
			"no result for 2",
			"more than one result for 1",
			"results outside 1d4: 5-6"
		]);
	});

	it("reports pre-v13 results and a bad formula", () => {
		const table = { formula: "d", results: [{ _id: "a", type: 0, text: "x", range: [1, 1] }] };
		expect(checkTable(table)).toEqual([
			'formula "d" is not NdM or NdM+K',
			"result a has type 0",
			"result a uses pre-v13 fields"
		]);
	});
});

describe("checkMacro", () => {
	const good = 'const api = game.modules.get("void-1680-am")?.api;\nif (!api) return;\nawait api.songBlock(1);';

	it("accepts a macro that calls the API", () => {
		expect(checkMacro(good)).toEqual([]);
	});

	it.each([
		["await table.draw(options = { recursive: true }); api.call(2);", /creates a global/],
		['api.call(2, { rollMode: "gmroll" });', /rollMode/],
		['ChatMessage.applyRollMode(d, "x"); api.call(2);', /applyMode/],
		["api.call(2); items[0].text", /TableResult#description/],
		["api.dance();", /api.dance/],
		["ChatMessage.create({});", /does not call the module's API/],
		["api.call(2", /does not parse/]
	])("reports %s", (command, message) => {
		expect(checkMacro(command)).toEqual(expect.arrayContaining([expect.stringMatching(message)]));
	});
});

describe("checkPersonalIds", () => {
	it("finds user ids in a document and its embedded documents", () => {
		const doc = { ownership: { default: 0, u1: 3 }, results: [{ _id: "r1", _stats: { lastModifiedBy: "u1" } }] };
		expect(checkPersonalIds(doc)).toEqual([
			'document ownership names user u1; keep only "default"',
			"results[r1] _stats.lastModifiedBy is u1"
		]);
	});
});

describe("links and files", () => {
	it("finds enricher links, document results and images", () => {
		const doc = {
			img: "modules/void-1680-am/a.svg",
			pages: [{ text: { content: '@UUID[JournalEntry.j]{J}<img src="modules/void-1680-am/docs/b.jpg" />' } }],
			results: [{ type: "document", documentUuid: "RollTable.t" }]
		};
		expect(linkTargets(doc)).toEqual(["JournalEntry.j", "RollTable.t"]);
		expect(filePaths(doc).sort()).toEqual(["modules/void-1680-am/a.svg", "modules/void-1680-am/docs/b.jpg"]);
	});
});

describe("checkAdventure", () => {
	it("reports links out of the adventure, missing folders and folders of the wrong type", () => {
		const adventure = {
			folders: [{ _id: "f1", name: "Macros", type: "Macro" }],
			tables: [
				{ _id: "t1", name: "T", folder: "f1", results: [{ type: "document", documentUuid: "RollTable.gone" }] }
			],
			macros: [{ _id: "m1", name: "M", folder: "f2" }],
			journal: [{ _id: "j1", pages: [{ text: { content: "@UUID[Compendium.void-1680-am.p.RollTable.t1]{T}" } }] }]
		};
		expect(checkAdventure(adventure)).toEqual([
			"RollTable T is in Macro folder Macros",
			"Macro M is in folder f2, which is not in the adventure",
			"links to Compendium.void-1680-am.p.RollTable.t1 in a compendium; link the imported document",
			"links to RollTable.gone, which is not in the adventure"
		]);
	});
});

describe("the module", () => {
	it("passes validation", () => {
		expect(validate().errors).toEqual([]);
	});
});
