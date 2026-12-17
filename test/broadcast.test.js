import { describe, expect, it, vi } from "vitest";

import {
	MissingTableError,
	callerIntent,
	callerSuit,
	findTable,
	followUpCall,
	highestSong,
	post,
	resetTables,
	run,
	songBlock
} from "../esmodules/broadcast.js";
import { RESET_TABLES, TABLES } from "../esmodules/constants.js";
import { caller, fakeTable, song, stubFoundry } from "./helpers.js";

describe("findTable", () => {
	it("finds a table by id, then by its compendium source, then by name", () => {
		const byId = fakeTable(TABLES.callerId);
		const copied = { ...fakeTable({ id: "new", name: "x" }) };
		const source = `Compendium.void-1680-am.void1680amrolltables.RollTable.${TABLES.secondCall.id}`;
		copied._stats = { compendiumSource: source };
		const byName = fakeTable({ id: "other", name: TABLES.thirdCall.name });
		stubFoundry([byId, copied, byName]);
		expect(findTable(TABLES.callerId)).toBe(byId);
		expect(findTable(TABLES.secondCall)).toBe(copied);
		expect(findTable(TABLES.thirdCall)).toBe(byName);
	});

	it("throws a MissingTableError naming the table", () => {
		stubFoundry([]);
		expect(() => findTable(TABLES.callerId)).toThrow(MissingTableError);
	});
});

describe("post", () => {
	it("uses ChatMessage.applyMode in v14 and applyRollMode in v13", async () => {
		let { ChatMessage } = stubFoundry([]);
		await post("hi");
		expect(ChatMessage.applyMode).toHaveBeenCalled();
		expect(ChatMessage.applyRollMode).not.toHaveBeenCalled();
		({ ChatMessage } = stubFoundry([], { v14: false }));
		await post("hi");
		expect(ChatMessage.applyRollMode).toHaveBeenCalledWith({ content: "hi", rollMode: "publicroll" }, "publicroll");
	});
});

describe("callerSuit", () => {
	it("reads the suit from the result of the card's suit table", () => {
		const table = fakeTable(TABLES.callerId);
		expect(callerSuit(caller(table, "Spades (Quiet, melancholy)"), table)).toBe("Spades");
	});

	it("does not depend on the order of the results", () => {
		const table = fakeTable(TABLES.callerId);
		expect(callerSuit(caller(table, "Hearts (Intense, desperate)").reverse(), table)).toBe("Hearts");
	});

	it("is undefined when no suit table was drawn", () => {
		const table = fakeTable(TABLES.callerId);
		expect(callerSuit([{ parent: table }], table)).toBeUndefined();
	});
});

describe("highestSong", () => {
	it("picks the highest card, from two songs or three", () => {
		expect(highestSong([song(4), song(9), song(2)]).description).toBe("Song 9");
		expect(highestSong([song(4), song(3)]).description).toBe("Song 4");
	});
});

describe("callerIntent", () => {
	it.each([
		[1, "Clubs", "song"],
		[1, "Diamonds", "request"],
		[1, "Spades", "talk"],
		[2, "Diamonds", "song"],
		[2, "Spades", "request"],
		[3, "Spades", "song"],
		[3, "Hearts", "request"],
		[3, "Clubs", "talk"],
		[4, "Hearts", "song"],
		[4, "Clubs", "talk"],
		[2, undefined, "talk"]
	])("block %i, %s: %s", (block, suit, intent) => {
		expect(callerIntent(block, suit)).toBe(intent);
	});
});

/** World tables for a song block, with the songs and Caller to draw. */
function world({ songs, suit, voices = false, block = TABLES.firstSongBlock }) {
	const songTable = fakeTable(block, [songs]);
	const callerTable = fakeTable(voices ? TABLES.callerIdVoices : TABLES.callerId);
	callerTable.draw.mockImplementation(async () => ({ results: suit ? caller(callerTable, `${suit} (x)`) : [] }));
	const request = fakeTable(TABLES.callerRequest, [[{ description: "request" }]]);
	const requestVoices = fakeTable(TABLES.callerRequestVoices, [[{ description: "request" }]]);
	const { messages } = stubFoundry([songTable, callerTable, request, requestVoices]);
	return { songTable, callerTable, request, requestVoices, messages };
}

describe("songBlock", () => {
	it("names the song a Caller of the block's suit is calling about, with two songs too", async () => {
		const { songTable, messages } = world({ songs: [song(3), song(8)], suit: "Clubs" });
		const result = await songBlock(1, { songs: 2 });
		expect(songTable.drawMany).toHaveBeenCalledWith(2, { recursive: true });
		expect(result.intent).toBe("song");
		expect(messages.map((m) => m.content)).toEqual([
			expect.stringContaining("<h2>The First Song Block</h2>"),
			expect.stringContaining("<h3>When a Stranger Calls</h3>"),
			'<h6>The Caller is calling about the song you played for "Song 8"</h6>'
		]);
	});

	it("draws a request for a Caller of the next block's suit", async () => {
		const { request, messages } = world({ songs: [song(3)], suit: "Diamonds" });
		await songBlock(1);
		expect(request.draw).toHaveBeenCalled();
		expect(messages.at(-1).content).toBe("<h6>The Caller is making a request</h6>");
	});

	it("draws Voices in the Void requests from the Voices in the Void table", async () => {
		const { request, requestVoices, callerTable } = world({ songs: [song(3)], suit: "Diamonds", voices: true });
		await songBlock(1, { voices: true });
		expect(callerTable.name).toBe(TABLES.callerIdVoices.name);
		expect(requestVoices.draw).toHaveBeenCalled();
		expect(request.draw).not.toHaveBeenCalled();
	});

	it("never makes a request in the fourth block", async () => {
		const { request, messages } = world({ songs: [song(3)], suit: "Clubs", block: TABLES.fourthSongBlock });
		await songBlock(4);
		expect(request.draw).not.toHaveBeenCalled();
		expect(messages.at(-1).content).toMatch(/just want to talk/);
	});

	it("stops when the song block has no songs left", async () => {
		const { callerTable, messages } = world({ songs: [], suit: "Clubs" });
		await songBlock(1);
		expect(callerTable.draw).not.toHaveBeenCalled();
		expect(messages).toHaveLength(1);
	});

	it("checks every table exists before posting anything", async () => {
		const { messages } = stubFoundry([fakeTable(TABLES.firstSongBlock)]);
		await expect(songBlock(1)).rejects.toThrow(MissingTableError);
		expect(messages).toHaveLength(0);
	});

	it("rejects a block that does not exist", async () => {
		stubFoundry([]);
		await expect(songBlock(5)).rejects.toThrow(RangeError);
	});
});

describe("followUpCall", () => {
	it("draws from the call's table, or its Voices in the Void table", async () => {
		const plain = fakeTable(TABLES.thirdCall);
		const voices = fakeTable(TABLES.thirdCallVoices);
		const { messages } = stubFoundry([plain, voices]);
		await followUpCall(3);
		await followUpCall(3, { voices: true });
		expect(plain.draw).toHaveBeenCalledTimes(1);
		expect(voices.draw).toHaveBeenCalledTimes(1);
		expect(messages[0].content).toMatch(/^<h2>Third Call<\/h2>On a Caller’s third call/);
		expect(messages[1].content).toMatch(/^<h2>Third Call - Voices in the Void<\/h2>/);
	});
});

describe("resetTables", () => {
	it("resets the song blocks and both Caller ID tables", async () => {
		const tables = RESET_TABLES.map((ref) => fakeTable(ref));
		const { messages } = stubFoundry(tables);
		await resetTables("conclude");
		expect(tables.every((t) => t.resetResults.mock.calls.length === 1)).toBe(true);
		expect(messages[0].content).toMatch(/Concluding Your Broadcast.*Goodnight and Good Luck!/);
	});
});

describe("run", () => {
	it("shows a missing table to the user, and returns the step's result otherwise", async () => {
		stubFoundry([]);
		vi.spyOn(console, "error").mockImplementation(() => {});
		await run(() => songBlock(1));
		expect(ui.notifications.error).toHaveBeenCalledWith(expect.stringContaining("VOID1680AM.ErrorMissingTable"));
		await expect(run(async () => 7)).resolves.toBe(7);
	});
});
