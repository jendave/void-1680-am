import { describe, expect, it } from "vitest";

import { buildAdventure, embed } from "../script/build-adventure.mjs";
import { apiCall } from "../script/migrations/macros-to-api.mjs";

describe("embed", () => {
	it("drops _keys and points links into this module at the world documents", () => {
		const uuid = "Compendium.void-1680-am.void1680amrolltables.RollTable.abcdefghijklmnop";
		const doc = {
			_key: "!tables!a",
			results: [{ _key: "!tables.results!a.b", documentUuid: uuid }],
			text: "@UUID[Compendium.void-1680-am.void1680ammjournalentries.JournalEntry.ABCDEFGHIJKLMNOP]{Cards}"
		};
		expect(embed(doc)).toEqual({
			results: [{ documentUuid: "RollTable.abcdefghijklmnop" }],
			text: "@UUID[JournalEntry.ABCDEFGHIJKLMNOP]{Cards}"
		});
	});
});

describe("buildAdventure", () => {
	it("holds every table, macro, journal entry and folder from the packs", () => {
		const adventure = buildAdventure();
		expect(adventure.tables).toHaveLength(22);
		expect(adventure.macros).toHaveLength(23);
		expect(adventure.journal).toHaveLength(2);
		const types = adventure.folders.map((f) => f.type);
		expect(types).toEqual(expect.arrayContaining(["RollTable", "Macro", "JournalEntry"]));
		expect(JSON.stringify(adventure)).not.toMatch(/Compendium\.void-1680-am/);
	});
});

describe("apiCall (macro migration)", () => {
	it.each([
		["Beginning Your Broadcast", "api.beginBroadcast()"],
		["Third Song Block (2 Songs) - Voices in the Void", "api.songBlock(3, { songs: 2, voices: true })"],
		["First Song Block (3 Songs)", "api.songBlock(1, { songs: 3 })"],
		["Fourth Call - Voices in the Void", "api.call(4, { voices: true })"]
	])("%s", (name, call) => {
		expect(apiCall(name)).toBe(call);
	});
});
