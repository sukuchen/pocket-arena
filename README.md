# Pocket Console

A small console of original offline games for iPad and iPhone. One Home Screen icon, every game works with no connection.

Live at https://sukuchen.github.io/pocket-arena/ (GitHub Pages, published from `main`). The older Netlify copy at pocket-arena-game.netlify.app is no longer updated.

## Games

- **Pocket Dodgeball** (`dodge/`): open field three a side dodgeball. You control one player, the view follows you. Six sceneries, items to collect, teammates can be revived once. Six team cup, four captains, progress saved between matches (`pocketDodgeSave1`).
- **Pocket Siege** (`siege/`): castle defence against a horde. Walk your hero, collect gold, spend it on build squares (archers, cannon, barracks, gold mine, walls), hold until the last wave. Twelve battles in four settings, crowns buy royal upgrades (`pocketSiegeSave1`).
- **Pocket Kingdom** (`kingdom/`): turn based strategy. Explore a fogged map, build inside your border, train troops and capture every rival king. Three map sizes, three rival strengths, saves after every move (`pocketKingdomSave1`).
- **Pocket Arena** (`arena/`): top down arena brawler with bot teammates and opponents. Five modes (Skirmish, Zone Control, Vault Raid, Last Standing, Boss Fight), nine fighters with perks at level 4 and 7, six cups of 8 matches that each end in a boss.

- **Arcade** (`arcade/`): twelve classics in one page.
- **Bubble Arcade** (`bubble/`): quick timed games.
- **Say It** (`sayit/`): phrase practice in German, Finnish and Korean with audio.

The last three were built separately and dropped in. The only edits were a link back to the console, and Bubble Arcade's own service worker was removed because the console's one covers it.

## Play offline

1. Open the link in Safari while online.
2. Share, then Add to Home Screen.
3. Open it once from the new icon while still online. Wait for the green message on the console page.
4. From then on everything runs in flight mode. Progress is saved on the device.

After an update is published, open the console on wifi, close it, and open it again. The new version shows on the second open.

## Layout

- `index.html` the console launcher
- `games.js` the list of games, read by the launcher and by `sw.js`
- `sw.js` stores every game on the device for offline play
- `arena/`, `kingdom/`, `siege/`, `dodge/`, `arcade/`, `bubble/`, `sayit/` one folder per game
- `manifest.webmanifest`, `icon-*.png`, `_headers` Home Screen and hosting details

## Adding a game

1. Put the game in its own folder with an `index.html`. Use relative paths only, keep its save data under its own localStorage key, and link back to the console with `../`.
2. Add an entry to `games.js` listing every file the game needs.
3. Bump `CONSOLE_CACHE` in `games.js` so devices fetch the new game.
4. Remove any service worker registration from the game itself. A second worker can delete the console's stored files.

No build step. Serve the folder with any static server, for example `python3 -m http.server`.
Tuning lives at the top of each `game.js`.
