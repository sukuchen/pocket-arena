// The list of games on the console. Used by the launcher page and by sw.js (offline storage).
// To add a game: put it in its own folder, add an entry here listing every file it needs, and bump CONSOLE_CACHE.
self.CONSOLE_CACHE = 'pocket-console-v3';
self.GAMES = [
  { id: 'arena', name: 'Pocket Arena', tag: 'Arena brawler', color: '#3fa7ff', files: ['index.html', 'game.js'],
    desc: 'Fight in teams of three with bot teammates. Five modes, nine fighters, six cups, a boss at the end of each.' },
  { id: 'towers', name: 'Pocket Towers', tag: 'Tower defence', color: '#9be37a', files: ['index.html', 'game.js'],
    desc: 'Build towers beside the road and hold back thirty waves. Three maps.' },
  { id: 'arcade', name: 'Arcade', tag: 'Twelve classics', color: '#ffcc33', files: ['index.html'],
    desc: 'Sudoku, Solitaire, Poker, Blackjack, Mastermind, Sliding Puzzle, Memory Match, 2048, Minesweeper, Snake, Brick Breaker and Connect Four.' },
  { id: 'bubble', name: 'Bubble Arcade', tag: 'Quick timed games', color: '#6ab7ff', files: ['index.html', 'icon-192.png'],
    desc: 'Short timed games for a spare few minutes.' },
  { id: 'sayit', name: 'Say It', tag: 'Language practice', color: '#b98cff', files: ['index.html'],
    desc: 'Practise everyday phrases in German, Finnish and Korean, with audio.' },
];
