// The list of games on the console. Used by the launcher page and by sw.js (offline storage).
// To add a game: put it in its own folder, add an entry here listing every file it needs, and bump CONSOLE_CACHE.
self.CONSOLE_CACHE = 'pocket-console-v18';
self.GAMES = [
  { id: 'arena', name: 'Pocket Arena', tag: 'Arena brawler', color: '#3fa7ff', files: ['index.html', 'game.js'],
    desc: 'Fight in teams of three with bot teammates. Five modes, nine fighters, six cups, a boss at the end of each.' },
  { id: 'kingdom', name: 'Pocket Kingdom', tag: 'Turn based strategy', color: '#4caf6a', files: ['index.html', 'game.js', '3d.html', 'sprites3d.js', 'models3d.js', 'lib/three.module.min.js', 'lib/OrbitControls.js', 'lib/BufferGeometryUtils.js'],
    desc: 'Explore a hidden map, build up your land, raise an army and capture every rival king. Saves after every move.' },
  { id: 'dodge', name: 'Pocket Dodgeball', tag: 'Sports action', color: '#e8562a', files: ['index.html'],
    desc: 'Open field dodgeball in six outdoor settings. Run, throw, catch, grab items and revive your teammates.' },
  { id: 'siege', name: 'Pocket Siege', tag: 'Castle defence', color: '#2f7ae5', files: ['index.html'],
    desc: 'Hold your fort against a sea of red raiders. Collect gold, build towers and cannons, and lead your own army.' },
  { id: 'arcade', name: 'Arcade', tag: 'Twelve classics', color: '#ffcc33', files: ['index.html'],
    desc: 'Sudoku, Solitaire, Poker, Blackjack, Mastermind, Sliding Puzzle, Memory Match, 2048, Minesweeper, Snake, Brick Breaker and Connect Four.' },
  { id: 'bubble', name: 'Bubble Arcade', tag: 'Quick timed games', color: '#6ab7ff', files: ['index.html', 'icon-192.png'],
    desc: 'Short timed games for a spare few minutes.' },
  { id: 'sayit', name: 'Say It', tag: 'Language practice', color: '#b98cff', files: ['index.html'],
    desc: 'Practise everyday phrases in German, Finnish and Korean, with audio.' },
];
