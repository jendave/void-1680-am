/**
 * The steps of a VOID 1680 AM broadcast, which the module's macros call through `game.modules.get("void-1680-am").api`.
 *
 * Every step draws from roll tables in the world rather than the compendium: the song blocks and Caller ID cards are
 * drawn without replacement, and a locked compendium cannot record which results have been drawn.
 */

import { CALLS, MODULE_ID, RESETS, RESET_TABLES, SONG_BLOCKS, STRANGER_CALLS, SUITS, TABLES } from "./constants.js";

/** Thrown when a step needs a roll table the world does not have. */
export class MissingTableError extends Error {
	/** @param {string} name   The name of the missing table. */
	constructor(name) {
		super(`No roll table named "${name}" in this world`);
		this.tableName = name;
	}
}

/**
 * Find a world roll table: by id, which importing the adventure keeps; then by the compendium table it was copied
 * from; then by name.
 * @param {import("./constants.js").TableRef} ref
 * @returns {RollTable}
 * @throws {MissingTableError}
 */
export function findTable(ref) {
	const source = `Compendium.${MODULE_ID}.void1680amrolltables.RollTable.${ref.id}`;
	const table =
		game.tables.get(ref.id) ??
		game.tables.find((t) => t._stats?.compendiumSource === source) ??
		game.tables.getName(ref.name);
	if (!table) throw new MissingTableError(ref.name);
	return table;
}

/**
 * Post a message to chat in the user's current roll mode.
 * @param {string} content   HTML content.
 * @returns {Promise<ChatMessage>}
 */
export async function post(content) {
	const chatData = { content };
	if (ChatMessage.applyMode) ChatMessage.applyMode(chatData);
	else ChatMessage.applyRollMode(chatData, game.settings.get("core", "rollMode"));
	return ChatMessage.create(chatData);
}

/**
 * The suit of a drawn Caller ID card. A card links to its suit's table, and the recursive draw returns that table's
 * result alongside the card, so the suit is the name of the table that result came from.
 * @param {TableResult[]} results   The results of a Caller ID draw.
 * @param {RollTable} callerTable   The Caller ID table, whose own results are skipped.
 * @returns {string|undefined}
 */
export function callerSuit(results, callerTable) {
	for (const result of results) {
		const name = result.parent?.name ?? "";
		if (result.parent === callerTable) continue;
		const suit = SUITS.find((s) => name.startsWith(s));
		if (suit) return suit;
	}
	return undefined;
}

/**
 * The song a Caller is calling about: the highest card drawn in the block.
 * @param {TableResult[]} songs
 * @returns {TableResult|undefined}
 */
export function highestSong(songs) {
	return songs.reduce((best, song) => (!best || song.range[0] > best.range[0] ? song : best), undefined);
}

/**
 * What a Caller does, from their card's suit: a card of this block's suit calls about a song, a card of the next
 * block's suit makes a request for it, and any other card just wants to talk.
 * @param {number} block    The song block, 1 to 4.
 * @param {string} [suit]
 * @returns {"song"|"request"|"talk"}
 */
export function callerIntent(block, suit) {
	if (suit === SUITS[block - 1]) return "song";
	if (block < SUITS.length && suit === SUITS[block]) return "request";
	return "talk";
}

/**
 * Reset the tables drawn without replacement and announce it.
 * @param {"begin"|"conclude"|"reset"} [kind]
 * @returns {Promise<void>}
 */
export async function resetTables(kind = "reset") {
	const { title, sign } = RESETS[kind];
	const tables = RESET_TABLES.map(findTable);
	await post(`<h3>${title}</h3>Resetting Roll Tables.<p><h4>${sign}</h4>`);
	for (const table of tables) await table.resetResults();
}

/**
 * Program a song block: draw its songs, then a Caller, and say what the Caller wants.
 * @param {number} block                  The song block, 1 to 4.
 * @param {object} [options]
 * @param {number} [options.songs=3]      How many songs to draw: 3, or 2 when a Caller requested a song last block.
 * @param {boolean} [options.voices]      Use the Voices in the Void Caller tables.
 * @returns {Promise<{songs: TableResult[], suit?: string, intent?: string}>}
 */
export async function songBlock(block, { songs = 3, voices = false } = {}) {
	const config = SONG_BLOCKS[block - 1];
	if (!config) throw new RangeError(`There is no song block ${block}; use 1 to 4`);
	const songTable = findTable(config.table);
	const callerTable = findTable(voices ? TABLES.callerIdVoices : TABLES.callerId);
	const requestTable = findTable(voices ? TABLES.callerRequestVoices : TABLES.callerRequest);

	await post(`<h2>${config.title}</h2>${config.intro}`);
	const drawn = (await songTable.drawMany(songs, { recursive: true })).results;
	if (!drawn.length) return { songs: drawn };

	await post(`<h3>${STRANGER_CALLS.title}</h3>${STRANGER_CALLS.intro}`);
	const call = await callerTable.draw({ recursive: true });
	if (!call.results.length) return { songs: drawn };
	const suit = callerSuit(call.results, callerTable);
	const intent = callerIntent(block, suit);

	if (intent === "song") {
		await post(`<h6>The Caller is calling about the song you played for "${highestSong(drawn).description}"</h6>`);
	} else if (intent === "request") {
		await post("<h6>The Caller is making a request</h6>");
		await requestTable.draw({ recursive: true });
	} else {
		await post("<h6>The Caller has no attachment to the music. They just want to talk to someone.</h6>");
	}
	return { songs: drawn, suit, intent };
}

/**
 * Draw a Caller's follow-up call.
 * @param {number} number               The call, 2 to 4.
 * @param {object} [options]
 * @param {boolean} [options.voices]    Use the Voices in the Void tables.
 * @returns {Promise<void>}
 */
export async function followUpCall(number, { voices = false } = {}) {
	const config = CALLS[number];
	if (!config) throw new RangeError(`There is no call ${number}; use 2 to 4`);
	const ref = voices ? config.voices : config.table;
	const table = findTable(ref);
	const intro =
		`On a Caller’s ${config.ordinal} call, generate a follow-up to the previous call – a twist or turn in ` +
		"their story.";
	await post(`<h2>${ref.name}</h2>${intro}`);
	await table.draw({ recursive: true });
}

/**
 * Run a step, reporting failures to the user instead of only the console.
 * @template T
 * @param {() => Promise<T>} step
 * @returns {Promise<T|undefined>}
 */
export async function run(step) {
	try {
		return await step();
	} catch (error) {
		const message =
			error instanceof MissingTableError
				? game.i18n.format("VOID1680AM.ErrorMissingTable", { name: error.tableName })
				: game.i18n.format("VOID1680AM.ErrorStep", { message: error.message });
		ui.notifications.error(message);
		console.error(`${MODULE_ID} |`, error);
		return undefined;
	}
}
