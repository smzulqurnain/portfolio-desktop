// Little desktop notifications: three per visit, 2-3 minutes apart, never repeated, none while a project is open.
(() => {
  const FIRST = 45e3, GAP = [120e3, 180e3], STAY = 5500, RETRY = 15e3;

  // icon art: 24x24, drawn on a coloured circle
  const I = {
    check: ['var(--orange)', '<path d="M6.5 12.5l3.5 3.5 7.5-7.5"/>'],
    render: ['var(--mint)', '<path d="M12 5a7 7 0 11-6.6 4.7"/>'],
    clock: ['var(--pink)', '<path d="M12 7v5l3.5 2"/><circle cx="12" cy="12" r="7"/>'],
    file: ['var(--blue-soft)', '<path d="M7.5 5h6l3.5 3.5V19h-9.5z"/><path d="M13.5 5v3.5H17"/>'],
    chat: ['var(--yellow)', '<path d="M5.5 7h13v8.5H11L8 18.5v-3H5.5z"/>'],
    term: ['var(--mint)', '<path d="M6.5 8l4 4-4 4M12.5 16h5"/>'],
    mail: ['var(--orange)', '<path d="M5 7.5h14v9.5H5zM5.5 8l6.5 5 6.5-5"/>'],
    globe: ['var(--yellow)', '<circle cx="12" cy="12" r="7"/><path d="M5 12h14M12 5c-3 3.5-3 10.5 0 14M12 5c3 3.5 3 10.5 0 14"/>'],
  };
  const JOKES = [
    { icon: 'render', text: 'Render complete. Just kidding, 99%.' },
    { icon: 'clock', text: 'After Effects is using 63 GB of your patience.' },
    { icon: 'file', text: 'New file: final_FINAL_v7_useThis.mp4' },
    { icon: 'chat', text: 'Client says: make the logo bigger.' },
    { icon: 'chat', text: 'Feedback received: “Can it pop more?” <em>pop</em>', pop: true },
    { icon: 'clock', text: 'Quick one! (It was not a quick one.)' },
  ];
  // clicking one of these opens a window
  const LINKS = [
    { icon: 'term', text: 'Psst. Some cheat codes still work here.', open: 'terminal' },
    { icon: 'mail', text: 'Your next motion designer is one click away.', open: 'contact' },
    { icon: 'globe', text: () => `${PROJECTS.length} projects, 0 missing fonts.`, open: 'work' },
  ];

  const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
  const jokes = shuffle(JOKES), links = shuffle(LINKS);
  const queue = [jokes[0], jokes[1], links[0]];

  const tray = Object.assign(document.createElement('div'), { className: 'notes' });
  tray.setAttribute('role', 'status');
  document.body.append(tray);

  function show(n) {
    const el = Object.assign(document.createElement('button'), { className: 'note-toast' + (n.pop ? ' pop' : '') });
    const [color, art] = I[n.icon];
    el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="${color}"/><g transform="translate(2.4 2.4) scale(.8)" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${art}</g></svg><span></span>`;
    el.lastChild.innerHTML = typeof n.text === 'function' ? n.text() : n.text;
    if (n.open) el.dataset.open = n.open; // app.js opens the window on click
    let timer;
    const hide = () => { clearTimeout(timer); el.classList.remove('in'); timer = setTimeout(() => el.remove(), 450); };
    const wait = () => { clearTimeout(timer); timer = setTimeout(hide, STAY); };
    el.hide = hide;
    let done = false;
    el.addEventListener('click', () => { done = true; hide(); });
    // stays while the mouse is on it, and slides back if caught on its way out
    el.addEventListener('pointerenter', () => { if (done) return; clearTimeout(timer); el.classList.add('in'); });
    el.addEventListener('pointerleave', () => { if (!done) wait(); });
    tray.append(el); el.offsetWidth; el.classList.add('in'); wait();
    return el;
  }

  window.notify = show; // also used by the game's "Game installed"

  // don't interrupt: tab in the background, typing, the game, a project or the showreel
  const busy = () => document.hidden || !PROJECTS.length
    || !!document.activeElement?.closest?.('input, textarea')
    || [...wins.keys()].some(id => id === 'reel' || id === 'error' || id.startsWith('proj:'))
    || !!document.querySelector('.ri, .ri-story');

  // opening a project clears any note that is still up
  document.addEventListener('click', e => {
    if (e.target.closest('[data-proj]')) tray.querySelectorAll('.note-toast').forEach(n => n.hide());
  });

  function next() {
    if (busy()) return setTimeout(next, RETRY);
    show(queue.shift());
    if (queue.length) setTimeout(next, GAP[0] + Math.random() * (GAP[1] - GAP[0]));
  }
  setTimeout(next, FIRST);
})();
