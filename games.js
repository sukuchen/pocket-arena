// The list of games on the console. Used by the launcher page and by sw.js (offline storage).
// To add a game: put it in its own folder, add an entry here listing every file it needs, and bump CONSOLE_CACHE.
self.CONSOLE_CACHE = 'pocket-console-v60';
self.GAMES = [
  { id: 'arena', cat: 'adventure', name: 'Pocket Arena', tag: 'Arena brawler', color: '#3fa7ff', files: ['index.html', 'game.js'],
    desc: 'Fight in teams of three with bot teammates. Five modes, nine fighters, six cups, a boss at the end of each.' },
  { id: 'kingdom', cat: 'adventure', name: 'Pocket Kingdom', tag: 'Turn based strategy', color: '#4caf6a', files: ['index.html', 'game.js', 'sprites3d.js', 'models3d.js', 'lib/three.module.min.js', 'lib/BufferGeometryUtils.js', 'lib/peerjs.min.js'],
    desc: 'Explore a hidden map, build up your land, raise an army and capture every rival king. Saves after every move.' },
  { id: 'dodge', cat: 'adventure', name: 'Pocket Dodgeball', tag: 'Sports action', color: '#e8562a', files: ['index.html'],
    desc: 'Open field dodgeball in six outdoor settings. Run, throw, catch, grab items and revive your teammates.' },
  { id: 'siege', cat: 'adventure', name: 'Pocket Siege', tag: 'Castle defence', color: '#2f7ae5', files: ['index.html', 's3d.js', 'art.js', 'art.bin', 'hero.webp', 'ally.webp', 'bow.webp', 'mage.webp', 'knight.webp', 'grunt.webp', 'runner.webp', 'shield.webp', 'brute.webp', 'shaman.webp', 'rarcher.webp', 'boss.webp', 'b_castle.webp', 'b_archer.webp', 'b_cannon.webp', 'b_barracks.webp', 'b_mine.webp', 'b_range.webp', 'b_hall.webp', 'b_guild.webp', 'b_frost.webp', 'b_shrine.webp', 'b_camp.webp', 'b_spikes.webp', 'b_rubble.webp', 'b_gun.webp'],
    desc: 'Hold your fort against a sea of red raiders. Collect gold, build towers and cannons, and lead your own army.' },
  { id: 'hero', cat: 'adventure', name: 'Banners of Aldmere', tag: 'Action RPG · test build', color: '#b8862b', files: ['index.html', 'art/ren.webp', 'art/tomas.webp', 'art/lin.webp', 'art/edda.webp', 'art/bram.webp', 'art/jory.webp', 'art/ottilie.webp', 'art/pip.webp', 'art/edric.webp', 'art/hulda.webp', 'art/gorran.webp', 'art/wren.webp', 'art/fennick.webp', 'art/mags.webp', 'art/tobin.webp', 'art/ulla.webp', 'art/moss.webp', 'art/brann.webp', 'art/aldric.webp', 'art/kaida.webp', 'art/b_cottage.webp', 'art/b_burned.webp', 'art/b_smithy.webp', 'art/b_camp.webp', 'art/b_tower.webp', 'art/b_shrine.webp', 'art/b_well.webp', 'art/b_bridge.webp', 'art/icons.webp', 'art/parchment.webp', 'art/title.webp', 'art/v_farmer.webp', 'art/v_odda.webp', 'art/v_bel.webp', 'art/v_wynn.webp', 'art/v_corin.webp', 'art/v_ilse.webp', 'art/b_banner.webp', 'art/b_banner_down.webp', 'art/s_smithy.webp', 'art/s_trader.webp', 'art/s_healer.webp', 'art/s_scouts.webp', 'art/s_shrine2.webp', 'art/v_woman.webp', 'art/v_elder.webp', 'art/v_child.webp', 'art/v_merchant.webp', 'art/v_miller.webp', 'art/props.webp', 'art/t_grass.webp', 'art/t_dirt.webp', 'art/t_water.webp', 'art/t_forest.webp', 'art/s_lair.webp', 'art/b_kennel.webp', 'art/beast.webp', 'art/wolf.webp', 'art/alpha.webp', 'art/b_burnedcamp.webp', 'art/s_burnhouse.webp', 'art/s_storeroom.webp', 'art/s_farmhouse.webp', 'art/s_captive.webp', 'art/s_ford.webp', 'art/s_shrine.webp', 'art/s_foundry.webp'],
    desc: 'Chapter 1 test: choose one of six heroes, start alone, help villagers with jobs and gather allies on the road (who joins you changes each adventure), fight with skills of your own, talk raiders down or scare them off, explore a new map each adventure, find the hidden raider camps and burn them. Saves as you play.' },
  { id: 'jewels', cat: 'quick', name: 'Jewel Burst', tag: 'Swap and burst', color: '#ec4899', files: ['index.html'],
    desc: 'Swap jewels to line up three or more. Longer lines and L shapes make bombs, lightning and prisms. Journey, Rush and Zen.' },
  { id: 'arcade', cat: 'quick', name: 'Arcade', tag: 'Twelve classics', color: '#ffcc33', files: ['index.html'],
    desc: 'Sudoku, Solitaire, Poker, Blackjack, Mastermind, Sliding Puzzle, Memory Match, 2048, Minesweeper, Snake, Brick Breaker and Connect Four.' },
  { id: 'bubble', cat: 'quick', name: 'Bubble Arcade', tag: 'Quick timed games', color: '#6ab7ff', files: ['index.html', 'icon-192.png'],
    desc: 'Short timed games for a spare few minutes.' },
  { id: 'sayit', cat: 'learn', name: 'Say It', tag: 'Language practice', color: '#b98cff', files: ['index.html'],
    desc: 'Practise everyday phrases in German, Finnish and Korean, with audio.' },
];
