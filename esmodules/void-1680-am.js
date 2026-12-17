/**
 * Entry point: exposes the broadcast steps to the module's macros as `game.modules.get("void-1680-am").api`.
 */

import { followUpCall, resetTables, run, songBlock } from "./broadcast.js";
import { MODULE_ID } from "./constants.js";

Hooks.once("init", () => {
	game.modules.get(MODULE_ID).api = {
		beginBroadcast: () => run(() => resetTables("begin")),
		concludeBroadcast: () => run(() => resetTables("conclude")),
		resetTables: () => run(() => resetTables("reset")),
		songBlock: (block, options) => run(() => songBlock(block, options)),
		call: (number, options) => run(() => followUpCall(number, options))
	};
});
