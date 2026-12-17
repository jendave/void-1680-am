/**
 * The module's ids, the roll tables the broadcast steps draw from, and the text they post to chat.
 *
 * Tables are named by both `_id` and name: importing the adventure keeps the ids, while tables copied from the
 * compendium by hand may get new ids but keep their names.
 */

export const MODULE_ID = "void-1680-am";

/** The suits in song-block order: each block's suit is the one a Caller ID card is checked against. */
export const SUITS = ["Clubs", "Diamonds", "Spades", "Hearts"];

/**
 * A roll table reference.
 * @typedef {{id: string, name: string}} TableRef
 */

/** @type {Record<string, TableRef>} */
export const TABLES = {
	firstSongBlock: { id: "w9ZDSRHkvZINU47p", name: "The First Song Block: Clubs" },
	secondSongBlock: { id: "XB6pMAc7M99L1lof", name: "The Second Song Block: Diamonds" },
	thirdSongBlock: { id: "c81oMppnESx1zsNu", name: "The Third Song Block: Spades" },
	fourthSongBlock: { id: "2cNUlvxo34IZDCkk", name: "The Fourth Song Block: Hearts" },
	callerId: { id: "2REbituk7I6ZGfLF", name: "Caller ID" },
	callerIdVoices: { id: "0Gk00MFfilR6vaaK", name: "Caller ID - Voices in the Void" },
	callerRequest: { id: "xNZDq6P3L9QRTtfA", name: "Caller Request Table" },
	callerRequestVoices: { id: "6nzDihDdP8TxYZvo", name: "Caller Request Table - Voices in the Void" },
	secondCall: { id: "ZNjRmL5xKAly3fCS", name: "Second Call" },
	secondCallVoices: { id: "QWMjEiCgX84IpXpL", name: "Second Call - Voices in the Void" },
	thirdCall: { id: "bcpE02hyqxDZqZR8", name: "Third Call" },
	thirdCallVoices: { id: "yB1Ydtq1wJdkENWP", name: "Third Call - Voices in the Void" },
	fourthCall: { id: "NwzqGW9XhYm7jr2q", name: "Fourth Call" },
	fourthCallVoices: { id: "qEF3OHTZ9hVK81vO", name: "Fourth Call - Voices in the Void" }
};

/** The tables drawn without replacement, which a broadcast resets before it begins and after it ends. */
export const RESET_TABLES = [
	TABLES.firstSongBlock,
	TABLES.secondSongBlock,
	TABLES.thirdSongBlock,
	TABLES.fourthSongBlock,
	TABLES.callerId,
	TABLES.callerIdVoices
];

/** The four song blocks, in order. */
export const SONG_BLOCKS = [
	{
		table: TABLES.firstSongBlock,
		title: "The First Song Block",
		intro:
			"These songs are your thesis statement: a declaration of your show’s tone and depth. They are also " +
			"typically (but not necessarily) higher energy."
	},
	{
		table: TABLES.secondSongBlock,
		title: "The Second Song Block",
		intro:
			"In general, the songs in the second block increase the intensity of the playlist, building toward " +
			"an emotional climax. This doesn’t necessarily mean the songs have to be faster, or louder; think " +
			"emotional intensity, which is not always expressed with volume."
	},
	{
		table: TABLES.thirdSongBlock,
		title: "The Third Song Block",
		intro:
			"The third song block is often a bit of a comedown – a chance to enter a more contemplative state " +
			"or, if you prefer, a hangover. As always, follow your instincts and the momentum of your playlist to " +
			"this point to help determine the tempo and tone of the songs you choose here."
	},
	{
		table: TABLES.fourthSongBlock,
		title: "The Fourth Song Block",
		intro:
			"<p>The fourth song block is the conclusion of your broadcast day. As you pick your songs, consider how " +
			"they respond to or play off of your previous selections. If the first block is a thesis statement, what " +
			"final songs make good on that promise?</p><p>Consider how your favorite musical acts conclude their " +
			"concerts: some like lingering melancholy, or moments of quiet beauty. Others like to blow the roof off " +
			"in one final all-or-nothing push. By now, you likely know how you want to go out.</p>"
	}
];

/** The follow-up calls, keyed by call number. */
export const CALLS = {
	2: { table: TABLES.secondCall, voices: TABLES.secondCallVoices, ordinal: "second" },
	3: { table: TABLES.thirdCall, voices: TABLES.thirdCallVoices, ordinal: "third" },
	4: { table: TABLES.fourthCall, voices: TABLES.fourthCallVoices, ordinal: "fourth" }
};

export const STRANGER_CALLS = {
	title: "When a Stranger Calls",
	intro:
		"During each song block, someone will call in to talk with you – or at the very least, talk at you. People " +
		"who call in to radio shows to talk are acting on a strong, simple need to be heard, no matter by who. In " +
		"that way, you are very alike."
};

/** What a broadcast's opening, closing and plain reset steps post. */
export const RESETS = {
	begin: { title: "Beginning Your Broadcast", sign: "Now, Let's Begin." },
	conclude: { title: "Concluding Your Broadcast", sign: "Goodnight and Good Luck!" },
	reset: { title: "Resetting Roll Tables", sign: "Restarting!" }
};
