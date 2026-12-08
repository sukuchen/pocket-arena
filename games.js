// The list of games on the console. Used by the launcher page and by sw.js (offline storage).
// To add a game: put it in its own folder, add an entry here, and bump CACHE in sw.js.
self.GAMES = [
  { id: 'arena', name: 'Pocket Arena', tag: 'Arena brawler', color: '#3fa7ff', files: ['index.html', 'game.js'],
    desc: 'Fight in teams of three with bot teammates. Five modes, nine fighters, six cups, a boss at the end of each.' },
  { id: 'towers', name: 'Pocket Towers', tag: 'Tower defence', color: '#9be37a', files: ['index.html', 'game.js'],
    desc: 'Build towers beside the road and hold back thirty waves. Three maps.' },
];
