import { describe, expect, it, vi } from "vitest";

import { API_METHODS } from "../script/validate.mjs";
import { stubFoundry } from "./helpers.js";

describe("void-1680-am.js", () => {
	it("offers every broadcast step the validator lets macros call", async () => {
		const handlers = [];
		vi.stubGlobal("Hooks", { once: (name, fn) => handlers.push([name, fn]) });
		stubFoundry([]);
		vi.resetModules();
		await import("../esmodules/void-1680-am.js");
		for (const [name, fn] of handlers) if (name === "init") fn();
		expect(Object.keys(game.modules.get("void-1680-am").api).sort()).toEqual([...API_METHODS].sort());
	});
});
