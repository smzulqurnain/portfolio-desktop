// Trash bin in the dock: every version that was "final".
(() => {
  // [file name, what happened to it]
  const FILES = [
    ['final_v1.mp4', 'Perfect. No notes. (There were notes.)'],
    ['final_v2.mp4', 'Made the logo bigger.'],
    ['final_v3.mp4', 'The good one. Remember this one.'],
    ['final_v4.mp4', 'Logo slightly bigger than that.'],
    ['final_v5_final.mp4', 'Says final twice, so it must be.'],
    ['final_v6_FINAL.mp4', 'Now in capitals, for confidence.'],
    ['final_v7_useThis.mp4', 'Nobody used this.'],
    ['final_v8_useTHISone.mp4', 'Nobody used this one either.'],
    ['final_v9_fixed.mp4', 'Fixed the typo. Added a new typo.'],
    ['final_v10_approved.mp4', 'Approved by everyone except the boss.'],
    ['final_v11_bossNotes.mp4', 'The boss would like more energy.'],
    ['final_v12_moreEnergy.mp4', 'The boss would like less energy.'],
    ['final_v13.mp4', 'Skipped for luck. It did not help.'],
    ['final_v14_pop.mp4', 'It pops now.'],
    ['final_v15_lessPop.mp4', 'It popped too much.'],
    ['final_v16_newMusic.mp4', 'New track, same 47 keyframes to move.'],
    ['final_v17_oldMusic.mp4', 'The old track was better after all.'],
    ['final_v18_9x16.mp4', '“Can we also have it vertical?”'],
    ['final_v19_1x1.mp4', '“And square?”'],
    ['final_v20_16x9_again.mp4', '“Where did the normal one go?”'],
    ['final_v21_noAudio.mp4', 'Exported at 2 am. You can tell.'],
    ['final_v22_withAudio.mp4', 'Exported at 2:40 am.'],
    ['final_v23_legalOK.mp4', 'Terms and conditions now have their own scene.'],
    ['final_v24_smallerLogo.mp4', '“Why is the logo so big?”'],
    ['final_v25_likeV3.mp4', '“Can we go back to v3?”'],
    ['final_v26_FINAL_FINAL.mp4', 'We do not talk about v26.'],
    ['final_v27_REAL.mp4', 'Delivered. v28 is rendering.'],
  ];
  const size = i => 180 + (i * 137) % 420; // MB, made up but always the same
  const total = (FILES.reduce((n, _, i) => n + size(i), 0) / 1024).toFixed(1);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HINT = 'Pick a file to see why it is in here.';

  const rows = () => FILES.map(([name], i) => `<li><button data-i="${i}" aria-pressed="false">
    <img src="assets/icons/file-video.svg" alt="" draggable="false">
    <span class="tr-name">${esc(name)}</span><span class="tr-size">${size(i)} MB</span></button></li>`).join('');

  APPS.trash = () => {
    const open = wins.has('trash');
    const el = openWin('trash', {
      title: 'Trash', w: 460, h: 520,
      body: `<div class="trash">
        <div class="tr-top"><span class="tr-count"></span><button class="btn tr-empty">Empty Trash</button></div>
        <ul class="tr-list" aria-label="Files in the Trash"></ul>
        <p class="tr-say" aria-live="polite"></p></div>`,
    });
    if (open) return el;
    const list = el.querySelector('.tr-list'), say = el.querySelector('.tr-say');
    const count = el.querySelector('.tr-count'), empty = el.querySelector('.tr-empty');
    const timers = [];
    const wait = (fn, ms) => timers.push(setTimeout(() => el.isConnected && fn(), ms));

    const fill = line => {
      list.innerHTML = rows(); list.scrollTop = 0;
      count.textContent = `${FILES.length} items, ${total} GB`;
      empty.textContent = 'Empty Trash'; empty.disabled = false;
      say.textContent = line;
    };
    const clear = () => {
      timers.splice(0).forEach(clearTimeout);
      empty.disabled = true; say.textContent = 'Deleting…';
      const top = list.getBoundingClientRect().top, bottom = list.getBoundingClientRect().bottom;
      // only the rows on screen need to fly out
      const seen = calm() ? [] : [...list.children].filter(r => { const b = r.getBoundingClientRect(); return b.bottom > top && b.top < bottom; });
      seen.forEach((r, k) => wait(() => r.classList.add('gone'), k * 45));
      wait(() => {
        list.innerHTML = '<li class="tr-none">Trash is empty.<br>It feels strange.</li>';
        count.textContent = '0 items'; say.textContent = '';
      }, seen.length * 45 + 260);
      wait(() => {
        list.innerHTML = '<li class="tr-none"><span class="tr-msg">“Hi! Can we go back to v3?”</span></li>';
        say.textContent = 'One new message from the client.';
        empty.textContent = 'Restore v3'; empty.disabled = false;
      }, seen.length * 45 + 2100);
    };
    empty.onclick = () => empty.textContent === 'Empty Trash' ? clear() : fill('v3 is back. So are the other 26.');
    list.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      list.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-pressed', 'true');
      say.textContent = FILES[b.dataset.i][1];
    };
    fill(HINT);
    return el;
  };
})();
