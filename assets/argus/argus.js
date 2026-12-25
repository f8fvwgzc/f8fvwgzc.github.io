// The page works without this file. It adds: any place on the map can be asked about, the link of the part in view,
// a place in the Tab order for boxes that scroll, the way to the install part after a click on Download, and Copy.
// On a narrow window the long list of features starts with only its first group open.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // 1. The map. The answers are the real ones of `argus ask`, saved in one file that is loaded at first use.
  const map = $('.map'), form = $('.any'), place = $('#place'), out = $('[data-line="0"]');
  const key = $$('.key p span'), asked = $$('button', form), nodes = $$('.t[data-n]', map), lines = $$('.l', map), radios = $$('[name=line]', map);
  const file = new URL('answers.json', document.currentScript?.src || $('script[src*="argus.js"]').src);
  const KINDS = [['fn', 'Functions'], ['type', 'Types'], ['door', 'Web routes'], ['queue', 'Queue'], ['table', 'Tables'], ['test', 'Tests']];
  const SURE = { c: ['certain', 'Certain'], m: ['maybe', 'Maybe'], u: ['unknown', 'Unknown'] };
  let answers, q = 0;
  const el = (tag, text, cls) => { const x = document.createElement(tag); if (text) x.append(...text.split(/`([^`]+)`/).map((t, i) => { if (i % 2 === 0) return t; const c = document.createElement('code'); c.textContent = t; return c; })); if (cls) x.className = cls; return x; };
  const say = (a, b) => { key[0].textContent = a; key[1].textContent = b; };
  const clear = () => { [...nodes, ...lines].forEach(n => n.classList.remove('is-a', 'is-b', 'is-l')); asked.forEach(b => b.setAttribute('aria-pressed', 'false')); };

  const show = async name => {
    if (!name) return;
    try { answers ??= await (await fetch(file)).json(); } catch { answers = undefined; }
    if (place.value !== name) return; // another place was chosen meanwhile
    radios.forEach(r => { r.checked = false; });
    clear();
    if (!answers) { $('#said').textContent = 'The answers could not be loaded.'; out.replaceChildren(el('p', 'The answers could not be loaded. Try it again in a moment.')); return; }
    const all = answers[name];
    asked.forEach((b, i) => { b.disabled = !all[i]; });
    if (!all[q]) q = all.findIndex(Boolean);
    asked[q].setAttribute('aria-pressed', 'true');
    const [headline, groups, on, links] = all[q];
    say('The place you chose', 'In the answer');
    nodes.forEach(n => { n.classList.toggle('is-a', n.dataset.n === name); n.classList.toggle('is-b', n.dataset.n !== name && on.includes(n.dataset.n)); });
    const lit = new Set(links.map(l => l.join('\n')));
    lines.forEach(l => l.classList.toggle('is-l', lit.has(l.dataset.a + '\n' + l.dataset.b)));

    const first = document.createElement('div'); first.append(el('h2', headline), el('p', 'The answer of Argus to this question, saved for this page without its steps and notes.'));
    if (all[3]) first.append(el('p', all[3]));
    const cols = [document.createElement('div'), document.createElement('div')];
    groups.forEach(([title, sure, rows], i) => {
      const box = cols[groups.length > 1 && i >= Math.ceil(groups.length / 2) ? 1 : 0], h = el('h3', title + ' '), ul = document.createElement('ul');
      h.append(el('i', SURE[sure][1], SURE[sure][0]));
      rows.forEach(([text, at]) => { const li = el('li', text); if (at) li.append(el('span', '`' + at + '`', 'at')); ul.append(li); });
      box.append(h, ul);
    });
    out.replaceChildren(first, ...cols);
    $('#said').textContent = headline.replaceAll('`', '');
  };

  if (form && window.fetch && CSS.supports('selector(:has(a))')) {
    KINDS.forEach(([cls, label]) => {
      const g = document.createElement('optgroup'); g.label = label;
      nodes.filter(n => n.classList.contains(cls)).map(n => n.dataset.n).sort((a, b) => a.localeCompare(b)).forEach(n => g.append(new Option(n, n)));
      place.append(g);
    });
    const pick = name => { place.value = name; show(name); };
    $('.map__svg').addEventListener('click', e => { const n = e.target.closest('.t[data-n]'); if (n) pick(n.dataset.n); });
    place.onchange = () => show(place.value);
    asked.forEach((b, i) => { b.onclick = () => { q = i; place.value ? show(place.value) : pick('save_return'); }; });
    form.onsubmit = e => e.preventDefault();
    radios.forEach(r => r.addEventListener('change', () => { clear(); say('In the answer', 'Linked to it'); $('#said').textContent = ''; place.value = ''; asked.forEach(b => { b.disabled = false; }); }));
    // The browser may bring a chosen place back with the page: show it again, or the first line
    addEventListener('pageshow', () => { if (!radios.some(r => r.checked)) place.value ? show(place.value) : radios[0].click(); });
    clear(); form.hidden = false; map.classList.add('is-live');
  }

  // 2. The link of the part in view
  const toc = $$('.toc a'), parts = toc.map(a => $(a.hash));
  if ('IntersectionObserver' in window) {
    const mark = () => {
      const y = innerHeight * .35; let here = -1;
      parts.forEach((p, i) => { if (p.getBoundingClientRect().top <= y) here = i; });
      toc.forEach((a, i) => { a.classList.toggle('is-here', i === here); i === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
      if (here > -1) toc[here].parentElement.scrollTo({ left: toc[here].offsetLeft - 24 });
    };
    const io = new IntersectionObserver(mark, { rootMargin: '-35% 0px -64% 0px' });
    $$('main > section').forEach(s => io.observe(s));
  }

  if (innerWidth < 700) $$('.all details').forEach((d, i) => { d.open = i === 0; });

  // 3. A box gets a place in the Tab order only while it scrolls
  const boxes = $$('main pre');
  const keys = () => boxes.forEach(b => { b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1 ? b.tabIndex = 0 : b.removeAttribute('tabindex'); });
  addEventListener('resize', keys);
  $$('details').forEach(d => d.addEventListener('toggle', keys));
  keys();

  // 4. After a click on Download, macOS asks a question. The answer is in the install part, so go there
  $$('[data-download]').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    setTimeout(() => { const i = $('#install'); i.focus({ preventScroll: true }); i.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); }, 400);
  }));

  // 5. Copy
  const copy = $('.copy');
  if (navigator.clipboard) {
    copy.hidden = false;
    copy.onclick = () => navigator.clipboard.writeText($('.cmd code').textContent).then(() => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy'; }, 1600); }, () => {});
  }
})();
