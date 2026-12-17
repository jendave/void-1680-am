/**
 * Stand-ins for the parts of Foundry the broadcast steps touch: world roll tables, chat messages, notifications and
 * translations.
 */

import { vi } from "vitest";

/**
 * A world roll table whose draws return the given results in turn, repeating the last once they run out.
 * @param {object} ref                 `{id, name}`, as in esmodules/constants.js.
 * @param {object[][]} [draws]         The results of each draw, in order.
 */
export function fakeTable(ref, draws = [[]]) {
	let next = 0;
	const table = {
		id: ref.id,
		name: ref.name,
		_stats: {},
		draws: [],
		resetResults: vi.fn(async () => {}),
		draw: vi.fn(async (options) => {
			table.draws.push({ count: 1, options });
			return { results: draws[Math.min(next++, draws.length - 1)] };
		}),
		drawMany: vi.fn(async (count, options) => {
			table.draws.push({ count, options });
			return { results: draws[Math.min(next++, draws.length - 1)] };
		})
	};
	return table;
}

/**
 * Install the Foundry globals with the given world tables. Chat messages are collected in `messages`.
 * @param {object[]} tables
 * @param {object} [options]
 * @param {boolean} [options.v14]   Offer ChatMessage.applyMode, as v14 does.
 */
export function stubFoundry(tables, { v14 = true } = {}) {
	const messages = [];
	const collection = {
		get: (id) => tables.find((t) => t.id === id),
		find: (fn) => tables.find(fn),
		getName: (name) => tables.find((t) => t.name === name)
	};
	const ChatMessage = {
		create: vi.fn(async (data) => messages.push(data)),
		applyRollMode: vi.fn((data, mode) => (data.rollMode = mode))
	};
	if (v14) ChatMessage.applyMode = vi.fn((data) => (data.mode = "public"));
	vi.stubGlobal("ChatMessage", ChatMessage);
	vi.stubGlobal("ui", { notifications: { error: vi.fn() } });
	vi.stubGlobal("game", {
		tables: collection,
		modules: new Map([["void-1680-am", { id: "void-1680-am" }]]),
		settings: { get: () => "publicroll" },
		i18n: { format: (key, data) => `${key} ${JSON.stringify(data)}` }
	});
	return { messages, ChatMessage };
}

/**
 * A drawn song prompt.
 * @param {number} card   The card value, 2 to 10.
 */
export const song = (card) => ({ range: [card, card], description: `Song ${card}` });

/**
 * The results of a Caller ID draw: the card, then the result from its suit's table.
 * @param {object} callerTable
 * @param {string} suitTableName   Such as "Clubs (Mellow, introspective)".
 */
export const caller = (callerTable, suitTableName) => [
	{ parent: callerTable, description: "A young Caller" },
	{ parent: { name: suitTableName }, description: "Isolation, sudden" }
];
