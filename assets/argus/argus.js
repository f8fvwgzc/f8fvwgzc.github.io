// The film and a few small helpers. The page can be read without any of this.
(() => {
  const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const film = $('.film'), beats = $$('.beat'), tabs = $$('.bar .tab'), run = $('.bar .run'), motion = $('.bar .motion');
  const fits = matchMedia('(min-width:900px) and (min-height:620px)'), reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const moves = () => !reduce.matches || root.dataset.motion === 'on';
  const STEP = .8, DWELL = [5000, 7500, 7000, 5000, 8500, 7000]; // 40 s in all
  let now = 0, last = 0, shut = 0, late = 0, next = 0, frame = 0;

  // Show one scene. Some scenes have a second picture: it comes after 900 ms.
  const show = i => {
    now = i;
    beats.forEach((b, n) => { b.classList.toggle('is-on', n === i); if (n !== i) b.classList.remove('is-late'); });
    tabs.forEach((t, n) => { t.classList.toggle('is-on', n === i); n === i ? t.setAttribute('aria-current', 'step') : t.removeAttribute('aria-current'); });
    clearTimeout(late);
    late = setTimeout(() => beats[i].classList.add('is-late'), 900);
  };
  // A cut is a blink. Never two blinks within 600 ms.
  const cut = i => {
    if (i === now) return;
    const t = performance.now(), plain = !moves() || t - last < 600;
    last = t; clearTimeout(shut); film.classList.remove('is-shut');
    if (plain) return show(i);
    now = i; film.classList.add('is-shut');
    shut = setTimeout(() => { show(i); void film.offsetWidth; film.classList.remove('is-shut'); }, 140);
  };
  const at = () => {
    frame = 0;
    if (!root.classList.contains('has-film')) return;
    const y = -film.getBoundingClientRect().top, h = innerHeight;
    film.classList.toggle('is-wide', y > -h * .18);
    cut(Math.max(0, Math.min(5, Math.floor(y / (h * STEP) + .35))));
  };
  const soon = () => { frame = frame || requestAnimationFrame(at); };
  const top = i => film.getBoundingClientRect().top + scrollY + i * innerHeight * STEP + 2;
  const go = i => scrollTo({ top: top(i), behavior: moves() ? 'smooth' : 'auto' });

  // Play scrolls from scene to scene. Any input stops it, apart from a press on its own button.
  const stop = () => { clearTimeout(next); next = 0; run.textContent = 'Play'; };
  const play = i => { go(i); run.textContent = 'Pause'; next = setTimeout(() => i < 5 ? play(i + 1) : stop(), DWELL[i]); };
  const mode = () => { stop(); root.classList.toggle('has-film', fits.matches); at(); };

  tabs.forEach((t, i) => { t.onclick = () => { stop(); go(i); }; });
  run.onclick = () => next ? stop() : play(now === 5 ? 0 : now);
  $('.play').onclick = () => { play(0); run.focus({ preventScroll: true }); };
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(e => addEventListener(e, ev => {
    const own = e !== 'wheel' && ev.target.closest?.('.run') && (e !== 'keydown' || ev.key === ' ' || ev.key === 'Enter');
    if (next && !own) stop();
  }, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (document.hidden && next) stop(); });
  addEventListener('scroll', soon, { passive: true });
  addEventListener('resize', soon);
  fits.addEventListener('change', mode);
  addEventListener('beforeprint', () => root.classList.remove('has-film'));
  addEventListener('afterprint', mode);

  // "Turn motion on" is for people with Reduce Motion who want to see the blinks.
  const label = () => { motion.hidden = !reduce.matches; motion.textContent = root.dataset.motion === 'on' ? 'Turn motion off' : 'Turn motion on'; };
  motion.onclick = () => {
    const on = root.dataset.motion !== 'on';
    on ? root.dataset.motion = 'on' : delete root.dataset.motion;
    try { on ? localStorage.setItem('argus-motion', 'on') : localStorage.removeItem('argus-motion'); } catch { /* private window */ }
    label();
  };
  reduce.addEventListener('change', label);
  label(); mode(); show(now);

  // The other pictures open like an eye, once, when a third of them is in view.
  if (moves() && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(all => all.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { threshold: .33 });
    $$('.beat:not(:first-child) .shot, .start .shot').forEach(s => { if (s.getBoundingClientRect().top > innerHeight) { s.classList.add('peek'); io.observe(s); } });
  }

  // A box gets a place in the Tab order only while it scrolls.
  const boxes = $$('.rules, main pre');
  const keys = () => boxes.forEach(b => { b.scrollWidth > b.clientWidth || b.scrollHeight > b.clientHeight ? b.tabIndex = 0 : b.removeAttribute('tabindex'); });
  addEventListener('resize', keys);
  $$('details').forEach(d => d.addEventListener('toggle', keys));
  keys();

  // After a click on Download, macOS asks a question. The answer is in the install part, so go there.
  $$('[data-download]').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    setTimeout(() => $('#install').scrollIntoView({ behavior: moves() ? 'smooth' : 'auto' }), 400);
  }));

  const share = $('.share');
  if (navigator.share) { share.hidden = false; share.onclick = () => navigator.share({ title: document.title, url: location.origin + location.pathname }).catch(() => {}); }

  const copy = $('.copy');
  if (navigator.clipboard) {
    copy.hidden = false;
    copy.onclick = () => navigator.clipboard.writeText($('.cmd code').textContent).then(() => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy'; }, 1600); }, () => {});
  }
})();
