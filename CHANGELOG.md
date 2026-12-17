# Changelog

[VOID 1680 AM for FoundryVTT](https://foundryvtt.com/packages/void-1680-am)

## [1.4.0](https://github.com/jendave/void-1680-am/blob/main/CHANGELOG.md) (2026-12-17)

* Added the *VOID 1680 AM Quick Start* adventure, which imports every roll table, macro and journal entry in one step. In Foundry v14 it can also start a new world.
* The macros now call shared broadcast steps in the module (`game.modules.get("void-1680-am").api`) instead of each carrying its own copy. Re-import the macros to pick up the fixes below; the module must stay enabled for them to work.
  * The two-song blocks no longer fail when the Caller is calling about a song.
  * The *Voices in the Void* song blocks draw requests from the *Caller Request Table - Voices in the Void*.
  * A missing or exhausted table is reported on screen instead of only in the console.
  * No more deprecation warnings in Foundry v14, and the macros no longer leave a global `options` variable behind.
  * Tables are found by id first, so a renamed or duplicated table no longer confuses the macros.
* Journal: fixed typos, linked the contact page, explained the Quick Start and the missing-table error, and gave *Beginning* and *Concluding Your Broadcast* their own descriptions.
* Removed the exporting user's id from the ownership and last-modified fields of every compendium entry.
* Removed an unused icon.
* Added `npm run validate` to the build, unit tests (Vitest), and a CI workflow that runs them and the build on every push and pull request.

## [1.3.0](https://github.com/jendave/void-1680-am/blob/main/CHANGELOG.md) (2026-07-05)

* Created build process.
* Put packs into JSON.

## [1.2.1](https://github.com/jendave/void-1680-am/blob/main/CHANGELOG.md) (2026-02-25)

* Verified for Foundry v14.
* Fixed broken images in journal entries.

## [1.2.0](https://github.com/jendave/void-1680-am/blob/main/CHANGELOG.md) (2025-11-18)

* Requires v13.

## [1.1.0](https://github.com/jendave/void-1680-am/blob/main/CHANGELOG.md) (2025-03-20)

* Backported to v12.

## [1.0.0](https://github.com/jendave/void-1680-am/blob/main/CHANGELOG.md) (2025-03-17)

* Initial release.
