# Pocket Arena

An original top down arena brawler for iPad and iPhone that runs with no connection. Teammates and opponents are bots.

## Play offline

1. Open the game link in Safari while online.
2. Share, then Add to Home Screen.
3. Open the game once from the new icon while still online. Wait for the green "Ready for flight mode" message on the home screen of the game.
4. From then on it runs in flight mode. Progress is saved on the device.

## What is in it

- Three modes: Skirmish (3 v 3 takedowns), Zone Control (3 v 3 hold the centre), Last Standing (8 fighters, shrinking ring)
- Six fighters with different attacks and supers, unlocked and upgraded with coins
- Six cups of 8 matches each, rising in difficulty. One cup is about 20 to 30 minutes
- Maps are generated fresh for every match

## Files

- `index.html` page, menus and styles
- `game.js` the whole game: fighters, maps, bot AI, controls, rendering, menus
- `sw.js` stores the game on the device for offline play. Bump `CACHE` when file names change
- `manifest.webmanifest` and `icon-*.png` Home Screen app details

No build step. Serve the folder with any static server, for example `python3 -m http.server`.
Tuning lives at the top of `game.js` (fighter stats in `F`, cup length and difficulty in `CUP_ORDER` and `cupSkill`).
