# VOID 1680 AM for FoundryVTT

![GitHub all releases](https://img.shields.io/github/downloads/jendave/void-1680-am/total)
[![Latest Version](https://img.shields.io/github/v/release/jendave/void-1680-am?display_name=tag&sort=semver&label=Latest%20Version)](https://github.com/jendave/void-1680-am/releases/latest)
![Foundry Version](https://img.shields.io/endpoint?url=https://foundryshields.com/version?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjendave%2Fvoid-1680-am%2Fmain%2Fmodule.json)
[![License](https://img.shields.io/github/license/jendave/void-1680-am)](LICENSE)

## About

Unofficial FoundryVTT compendiums of rolltables and macros for [VOID 1680 AM](https://bannerlessgames.itch.io/void-1680-am) by [Ken Lowery](https://bannerlessgames.itch.io).

[VOID 1680 AM](https://bannerlessgames.itch.io/void-1680-am) can also be found at the following links:

* [Bannerless Games Shop](https://bannerlessgames.bigcartel.com/product/void-1680-am)
* [Drive Thru RPG](https://www.drivethrurpg.com/en/product/429839/void-1680-am)

## Features and Notes

* [VOID 1680 AM](https://bannerlessgames.itch.io/void-1680-am) is a single-player tabletop roleplaying game. In it, you will take on the persona of a radio broadcaster and use tools of chance to build your playlist and sketch out the identities and concerns of people who call in to talk to you.
* The FoundryVTT module includes roll tables and macros for the tables in the RPG.
* Includes the *Voices in the Void* expansion.
* The resources are presented as compendiums in a module instead of a complete RPG system. The compendiums can be pulled into any system as desired.
  * The [Simple World-Building system](https://foundryvtt.com/packages/worldbuilding) can serve as a default, if needed.

## Module Installation

To install the module, click on `Install Module` and search for `1680` in the `Add-On Modules` tab of the Foundry VTT game setup screen. Then click on `Install`.

Or use this URL and click on `Install`:

```bash
https://github.com/jendave/void-1680-am/releases/latest/download/module.json
```

### Quick Start

* **Foundry v14:** in the `Game Worlds` tab, click `Create World`, choose `VOID 1680 AM` from the adventures on the left, and any system on the right (the [Simple World-Building system](https://foundryvtt.com/packages/worldbuilding) works well). The world starts with every roll table, macro and journal entry in place.
* **Any world:** enable the module, open the *VOID 1680 AM Quick Start* compendium and click `Import Adventure`.

Then open the *Gameplay* journal entry and run the *Beginning Your Broadcast* macro.

### Install Resources by Hand

Instead of the Quick Start adventure, you can copy the resources into a world yourself. The macros draw from the roll tables in the world, not the compendium, so copy the roll tables too.

#### List of Compendiums

* *VOID 1680 AM Quick Start* (an adventure holding everything below)
* *VOID 1680 AM Roll Tables Compendium*
* *VOID 1680 AM Macros Compendium*
* *VOID 1680 AM Gameplay Compendium*

![Compendiums](https://github.com/jendave/void-1680-am/blob/main/docs/compendium-list.jpg?raw=true)

#### From the *VOID 1680 AM Roll Tables Compendium*

* Copy all roll tables from the Compendium into the Rollable Tables tab.

![Roll Tables](https://github.com/jendave/void-1680-am/blob/main/docs/rolltables-list.jpg?raw=true)

#### From the *VOID 1680 AM Macros Compendium*

* Copy all the macros from the Compendium to the Macros tab.
* Individual macros can be dragged onto the Macro bar as needed.

![Macros](https://github.com/jendave/void-1680-am/blob/main/docs/macros-list.jpg?raw=true)

#### From the *VOID 1680 AM Gameplay Compendium*

* Copy all of the entries from the Compendium into the Journal tab for easy reference.
* The *Gameplay* journal entry describes how to play the game using the macros and roll tables.
* The *Caller Cards Journal* can be used to keep track of your Callers for *Continuing Your Broadcast*.

![Gameplay Documents](https://github.com/jendave/void-1680-am/blob/main/docs/journal-entries-list.jpg?raw=true)

### Gameplay

* Use the macros to step through each stage of the game.
* The macros call the module's broadcast steps, so the module must stay enabled. Macros can call them too:

```js
const api = game.modules.get("void-1680-am").api;
await api.beginBroadcast();                         // reset the song block and Caller ID tables
await api.songBlock(2, { songs: 2 });               // song block 1-4, with 3 songs or 2 after a request
await api.songBlock(3, { songs: 3, voices: true }); // with the Voices in the Void Caller tables
await api.call(2, { voices: true });                // a Caller's second, third or fourth call
await api.concludeBroadcast();
```

![Beginning your Broadcast](https://github.com/jendave/void-1680-am/blob/main/docs/beginning-broadcast.jpg?raw=true)

![Concluding Your Broadcast](https://github.com/jendave/void-1680-am/blob/main/docs/concluding-broadcast.jpg?raw=true)

## Development

* `npm test` runs the unit tests (Vitest).
* `npm run validate` checks the manifest, scripts and translations, and every compendium source: table ranges (a song block's `1d9+1` and a Caller ID card's text paired with its suit link are allowed), links, images, unused files in `assets/` and `docs/`, exported user ids, and the macros (they parse and call the module's API without deprecated v13/v14 calls). It also checks the table ids and names in `esmodules/constants.js` and the generated Quick Start adventure.
* `npm run build` validates, then assembles the module under `dist/` and compiles `json-packs/` into `dist/packs/`. The Quick Start adventure is generated from the other three packs by `script/build-adventure.mjs`, so edit those, not the adventure. Close Foundry first if it has the packs open.
* `npm run check` runs the tests and the build, as CI does.
* `npm run unpack` extracts the packs from `dist/packs/` back into `json-packs/` after editing them in Foundry (it skips the adventure). It brings back the user ids, so clear `ownership` and `_stats.lastModifiedBy` before committing (`npm run validate` lists them).

## Contact

* [Ironsworn/Starforged Discord Server - FoundryVTT Channel](https://discord.com/channels/437120373436186625/867434336201605160) (jendave)
* [FoundryVTT Discord Server - Module Discussion Channel](https://discord.com/channels/170995199584108546/513918036919713802) (jendave)
* [VOID Affiliate Network Discord Server - Game Hacks Channel](https://discord.com/channels/1222986351272787990/1222986351792619687) (jendave)
* [GitHub Repository](https://github.com/jendave/void-1680-am)
* [Itch.io](https://jendave.itch.io/)

## Credits

[VOID 1680 AM](https://www.drivethrurpg.com/en/product/429839/void-1680-am) by [Ken Lowery](https://bannerlessgames.itch.io) is used under the [Creative Comrades License Agreement 1.0](https://creativecomrades.org/).

Module by David Hudson and licensed for use under the [MIT license](https://opensource.org/license/mit/).

Licenses and permissions for the macros are listed in the source code.

## Acknowledgements

### Modules

The following modules were used in the development process

* [foundryvtt-importer module](https://github.com/EthanJWright/foundryvtt-importer)
* [DF Manual Rolls](https://foundryvtt.com/packages/df-manual-rolls)

## FoundryVTT Modules and Other Resources

Please check out my other modules and resources for Ironsworn, Ironsworn: Starforged and other systems.

### [FoundryVTT](https://foundryvtt.com/community/david-hudson/packages) Modules

* [Starforged Custom Compendiums](https://foundryvtt.com/packages/starforged-custom-oracles)
* [Starsmith Compendiums for Ironsworn: Starforged](https://foundryvtt.com/packages/starsmith-expanded-oracles)
* [Ironsmith Expanded Oracles for Ironsworn](https://foundryvtt.com/packages/ironsmith-expanded-oracles)
* [Augmented Reality Cyberpunk City Kit](https://foundryvtt.com/packages/augmented-reality-foundry)
* [Token Note Hover](https://github.com/jendave/token-note-hover)
* [Token Action HUD Ironsworn](https://foundryvtt.com/packages/token-action-hud-ironsworn)
* [VOID 1680 AM for FoundryVTT](https://foundryvtt.com/packages/void-1680-am)
* [Ancient Wonders](https://foundryvtt.com/packages/ancient-wonders)
* [Starforged Adventures](https://foundryvtt.com/packages/rise-and-shining-star)
* [Roll Table Importer](https://foundryvtt.com/packages/roll-table-importer)
* [Ironsworn Impacts](https://foundryvtt.com/packages/ironsworn-impacts)

### [Itch.io](https://jendave.itch.io/) Resources

* [The City on the Breeze - Cyberpunk-inspired Oracle arrays](https://jendave.itch.io/the-city-on-the-breeze)
* [I'll Be Home for Life Day! - Star Wars Life Day Oracle](https://jendave.itch.io/ill-be-home-for-life-day)
* [Critical Success Oracles](https://jendave.itch.io/critical-success-oracles)
* [I Owe My Soul to the Company Planet Oracles](https://jendave.itch.io/i-owe-my-soul-to-the-company-planet)
* [Creature Rank Generator](https://jendave.itch.io/creature-rank-generator)
