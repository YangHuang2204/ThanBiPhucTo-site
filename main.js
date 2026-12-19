const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const vars = (e, v) => { for (const k in v) e.style.setProperty(`--${k}`, v[k]); return e; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const wait = ms => new Promise(r => setTimeout(r, ms));
const load = src => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// runs fn once, shortly before the element scrolls into view
const near = (e, fn) => new IntersectionObserver((hits, io) => { if (hits.some(h => h.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '700px 0px' }).observe(e);
const press = (buttons, on) => buttons.forEach(b => b.setAttribute('aria-pressed', on(b)));
const playSvg = () => {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const p = document.createElementNS(ns, 'path');
  svg.setAttribute('width', '12');
  svg.setAttribute('height', '12');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', 'M7 4v16l13-8z');
  svg.append(p);
  return svg;
};


// a new picture soaks in over the old one through the ink mask
function soak(box, src, alt = '') {
  const want = box.want = src, img = el('img', { src, alt, draggable: false });
  return img.decode().catch(() => {}).then(() => {
    if (box.want !== want) return;
    const old = [...box.querySelectorAll('img')], done = () => { old.forEach(o => o.remove()); img.classList.remove('wet'); };
    box.append(img);
    if (calm || !old.length) return done();
    img.classList.add('wet');
    old.forEach(o => { o.alt = ''; });
    img.onanimationend = done;
  });
}

// ---- sprites: every clip is a strip of 18 frames, every effect a 4x4 sheet ----
class Unit {
  constructor(field, data, x, y, dir = 1) {
    Object.assign(this, { field, x, y, dir });
    this.body = el('i', { className: 'body' });
    this.node = vars(el('div', { className: 'unit' }, el('i', { className: 'shadow' }), this.body), { x, y, dir });
    this.node.style.zIndex = Math.round(100 - y);
    field.append(this.node);
    if (data) this.become(data);
  }
  become(data) { this.run = null; this.data = data; this.node.getAnimations({ subtree: true }).forEach(a => a instanceof CSSAnimation || a.cancel()); this.pose('idle'); }
  pose(clip) {
    const [side, dx, dy, t] = this.data.clips[clip];
    vars(this.body, { side, dx, dy, t: `${t}s` }).style.backgroundImage = `url(img/${clip}/${this.data.id}.webp)`;
    this.play?.cancel();
    this.body.style.backgroundPositionX = calm && clip !== 'idle' ? '47.06%' : '';
    if (clip !== 'idle' && !calm) this.play = this.body.animate([{ backgroundPositionX: '0%' }, { backgroundPositionX: '105.88235%' }], { duration: t * 1000, easing: 'steps(18)' });
  }
}
const size = field => parseFloat(getComputedStyle(field).getPropertyValue('--u'));
async function burst(field, vfx, x, y, dir, scale) {
  const fx = vars(el('i', { className: 'fx' }), { x, y, dir, s: scale });
  fx.style.backgroundImage = `url(img/vfx/${vfx}.webp)`;
  field.append(fx);
  const at = i => ({ backgroundPosition: `${i % 4 * 100 / 3}% ${(i >> 2) * 100 / 3}%`, easing: 'steps(1, end)' });
  if (calm) { Object.assign(fx.style, at(7)); await wait(700); }
  else await fx.animate([...Array(17)].map((_, i) => at(Math.min(i, 15))), 900).finished;
  fx.remove();
}
async function act(me, foe, [name, , clip, vfx, hits]) {
  const run = me.run = {}, { field, data } = me, t = data.clips[clip][3] * 1000, ult = clip === 'ultimate', hurt = hits && foe.data?.clips.hit;
  await Promise.all([load(`img/${clip}/${data.id}.webp`), load(`img/vfx/${vfx}.webp`), hurt && load(`img/hit/${foe.data.id}.webp`)]);
  if (me.run !== run) return;
  me.pose(clip);
  field.classList.toggle('ult', ult);
  const shout = field.querySelector('.shout');
  if (shout) { shout.textContent = ult ? name : ''; }
  const u = size(field), gap = foe.x - me.x - me.dir * u * .42;
  if (data.range <= 100 && hits && !calm) me.node.animate([{ translate: '0', easing: 'cubic-bezier(.5, 0, .2, 1)' }, { translate: `${gap}cqw`, offset: .28 },
    { translate: `${gap}cqw`, offset: .72, easing: 'cubic-bezier(.4, 0, .2, 1)' }, { translate: '0' }], t);
  await wait(t * .4);
  if (me.run !== run) return;
  const at = hits ? foe : me;
  burst(field, vfx, at.x, at.y, me.dir, ult ? 1.5 : 1.05);
  if (hits && foe.node) {
    if (hurt) { const mark = foe.run = {}; foe.pose('hit'); wait(foe.data.clips.hit[3] * 600).then(() => foe.run === mark && foe.pose('idle')); }
    if (!calm) foe.node.animate([{ translate: '0' }, { translate: `${me.dir * 1.6}cqw`, easing: 'cubic-bezier(.16, 1, .3, 1)' }, { translate: '0' }], 520);
  }
  await wait(t * .6);
  if (me.run !== run) return;
  field.classList.remove('ult');
  me.pose('idle');
}

// ---- cast and skill theatre ----
const stage = $('#theatre');
let star, rival;
function show(h) {
  soak($('#c-art'), `img/hero/${h.id}.webp`, `Chân dung ${h.name}`);
  $('#c-name').textContent = h.name;
  $('#c-rarity').textContent = h.rarity;
  $('#c-rarity').className = h.rarity;
  $('#c-role').textContent = h.role.join(', ');
  press($$('#roster button'), b => b.dataset.id === h.id);
  const moveBtns = h.skills.map(s => {
    const b = el('button', { type: 'button', onclick() { press(moveBtns, x => x === b); star && act(star, rival, s); } }, el('strong', {}, playSvg(), s[0]), el('span', { textContent: s[1] }));
    return b;
  });
  $('#moves').replaceChildren(...moveBtns);
  if (!star) return;
  stage.classList.remove('ult');
  star.become(h);
  rival.become(GHOSTS[CAST.indexOf(h) % GHOSTS.length]);
}
const face = (h, onclick) => {
  const b = el('button', { type: 'button', ariaLabel: h.name, title: h.name, onclick }, el('img', { src: `img/hero/${h.id}.webp`, alt: '', loading: 'lazy', width: 64, height: 64 }));
  b.dataset.id = h.id;
  return b;
};
for (const rarity of ['UR', 'SSR', 'SR', 'R'])
  $('#roster').append(el('div', { className: 'row' }, el('b', { className: rarity, textContent: rarity }), el('div', { className: 'row-list' }, ...CAST.filter(h => h.rarity === rarity).map(h => face(h, () => show(h))))));
const hero = id => CAST.find(h => h.id === id);
show(hero('duong_gian'));
near(stage, () => {
  const h = hero($('#roster [aria-pressed=true]').dataset.id);
  star = new Unit(stage, h, 30, 7);
  rival = new Unit(stage, GHOSTS[0], 68, 7, -1);
  new IntersectionObserver((hits, io) => {
    if (hits[0].isIntersecting) {
      io.disconnect();
      const btns = $$('#moves button');
      press(btns, b => b === btns.at(-1));
      act(star, rival, star.data.skills.at(-1));
    }
  }, { threshold: .7 }).observe(stage);
});

// ---- places ----
const tabs = $$('.place-tabs button');
let placeAnim;
function place(i) {
  tabs.forEach((t, n) => { t.setAttribute('aria-selected', n === i); t.tabIndex = n === i ? 0 : -1; });
  const [img, alt, text] = PLACES[i], rule = $('#place-rule');
  soak($('#place-art'), `img/scene/${img}.webp`, alt);
  rule.textContent = text;
  rule.setAttribute('aria-labelledby', tabs[i].id);
  if (!calm) {
    placeAnim?.cancel();
    placeAnim = rule.animate([{ opacity: .4, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.16, 1, .3, 1)' });
  }
}
// arrow keys move along a row of buttons and pick the next one
const arrows = (buttons, pick) => buttons.forEach((b, i) => {
  b.onclick = () => pick(i);
  b.onkeydown = e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const n = (i + step + buttons.length) % buttons.length;
    pick(n); buttons[n].focus();
  };
});
arrows(tabs, place);

// ---- 36 chapters ----
const list = $('#chapters'), actsBox = $('#atlas-acts');
const actBtns = ATLAS_ACTS.map(a => {
  const b = el('button', { type: 'button' }, el('small', { textContent: `${a.label} · ${a.range}` }), el('strong', { textContent: a.title }));
  b.dataset.act = a.id;
  return b;
});
actsBox.append(...actBtns);
arrows(actBtns, i => chapter(ATLAS_ACTS[i].start));
CHAPTERS.forEach(([name], i) => {
  const act = ATLAS_ACTS.find(a => a.start === i);
  if (act && i > 0) list.append(el('li', { className: 'act-sep', ariaHidden: 'true', textContent: `${act.label} · ${act.title}` }));
  list.append(el('li', { className: 'ch-item' }, el('button', { type: 'button', textContent: name })));
});
const stops = $$('#chapters button');
let currentChapter = 0, atlasReady = false, nowAnim;
function chapter(i) {
  i = (i + CHAPTERS.length) % CHAPTERS.length;
  currentChapter = i;
  const [name, map, count, boss] = CHAPTERS[i], li = stops[i].parentNode;
  const act = ATLAS_ACTS.find(a => i >= a.start && i <= a.end);
  const num = String(i + 1).padStart(2, '0');
  press(actBtns, b => b.dataset.act === act.id);
  press(stops, b => b === stops[i]);
  soak($('#atlas-map'), `img/map/${map}.webp`, `Bản đồ chương ${i + 1}, ${name}`);
  $('#a-code').textContent = `Hồ sơ ${num} / 36`;
  $('#a-counter').textContent = `${num} / 36`;
  $('#a-grade').hidden = !S_GRADE_CHAPTERS.has(i);
  $('#a-act').textContent = `${act.label} · ${act.title}`;
  $('#a-name').textContent = name;
  $('#a-text').textContent = ARCS[i];
  $('#a-meta').textContent = `${count} ải${boss ? ` · Đối mặt: ${boss}` : ''}`;
  if (!calm && atlasReady) {
    nowAnim?.cancel();
    nowAnim = $('.atlas-now').animate([{ opacity: .45, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.16, 1, .3, 1)' });
  }
  atlasReady = true;
  list.scrollTo({
    top: li.offsetTop - list.clientHeight / 2 + li.offsetHeight / 2,
    left: li.offsetLeft - list.clientWidth / 2 + li.offsetWidth / 2,
    behavior: calm ? 'auto' : 'smooth',
  });
}
$('#a-prev').onclick = () => chapter(currentChapter - 1);
$('#a-next').onclick = () => chapter(currentChapter + 1);
arrows(stops, chapter);
near($('.atlas'), () => chapter(0));

// ---- formation: slot places are the game's own, field 1440 wide, two depth lanes ----
const SLOTS = [620, 520, 445, 345, 255, 155].map((x, i) => [x / 14.4, i % 2 ? 4 : 11]), ROWS = ['Hàng trước', 'Hàng giữa', 'Hàng sau'];
const team = ['truong_tien_quang', 'duong_gian', 'diep_chan', 'la_thien', 'ha_ngan_nhi', 'truong_ba_hoa'].map(hero);
const ground = $('#team'), twin = h => ({ duong_gian: 'duong_tien', duong_tien: 'duong_gian' })[h.id];
let mine = [], foes = [], slot = 0;
const bench = CAST.map(h => face(h, () => put(h)));
$('#bench').append(...bench);
function roll() {
  mine.forEach((m, i) => { if (m.data !== team[i]) m.become(team[i]); });
  mine.forEach((m, i) => { m.spot.ariaLabel = `${ROWS[i >> 1]}, ô ${i + 1}: ${team[i].name}`; m.spot.setAttribute('aria-pressed', i === slot); });
  press(bench, b => team.some(h => h.id === b.dataset.id));
  const close = team.filter(h => h.range <= 100).length, front = team.slice(0, 2).some(h => h.range <= 100);
  $('#team-text').textContent = `${ROWS.map((r, i) => `${r}: ${team[i * 2].name}, ${team[i * 2 + 1].name}`).join('. ')}. `
    + `${close} người đánh gần, ${6 - close} người đánh xa${front ? '' : '; hàng trước chưa có ai đánh gần'}.`;
}
function put(h) { // already on the field: the two trade places; Dương Gian and Dương Tiễn are one person
  const at = team.findIndex(t => t === h || t.id === twin(h));
  if (at >= 0) team[at] = team[slot];
  team[slot] = h;
  slot = (slot + 1) % 6;
  roll();
}
function shuffle() {
  const out = Math.random() < .5 ? 'duong_tien' : 'duong_gian', pool = CAST.filter(h => h.id !== out);
  for (let i = 0; i < 6; i++) team[i] = pool.splice(Math.random() * pool.length | 0, 1)[0];
  roll();
}
$('#shuffle').onclick = shuffle;
$('#clash').onclick = () => mine.forEach((m, i) => wait(i * 260).then(() => act(m, foes[i], m.data.skills[0])));
$('#stages').append(...ARENAS.map(([id, name], i) => el('button', { type: 'button', textContent: name, onclick() { press([...this.parentNode.children], b => b === this); soak($('#team-arena'), `img/arena/${id}.webp`); } })));
near(ground, () => {
  $('#stages').children[1].click();
  mine = SLOTS.map(([x, y], i) => {
    const m = new Unit(ground, null, x, y);
    m.spot = vars(el('button', { type: 'button', className: 'spot', onclick: () => { slot = i; roll(); } }), { x, y });
    ground.append(m.spot);
    return m;
  });
  foes = SLOTS.map(([x, y], i) => new Unit(ground, GHOSTS[[7, 8, 3, 0, 4, 6][i]], 100 - x, y, -1));
  roll();
});

// ---- enemies ----
const lair = $('#lair');
const parade = GHOSTS.map(g => {
  const b = el('button', { type: 'button', ariaLabel: g.name, title: g.name }, el('i'));
  b.firstChild.dataset.bg = `url(img/idle/${g.id}.webp)`;
  return b;
});
$('#parade').append(...parade);
let beast;
function haunt(i) {
  const g = GHOSTS[i];
  press(parade, b => b === parade[i]);
  $('#g-name').textContent = g.name;
  $('#g-text').textContent = LORE[g.id];
  beast.become(g);
  if (!calm) beast.node.animate([{ opacity: 0, filter: 'blur(14px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 700, easing: 'ease-out' });
  const gMoveBtns = g.skills.map(s => {
    const b = el('button', { type: 'button', onclick() { press(gMoveBtns, x => x === b); act(beast, { x: beast.x - size(lair) * .42, y: beast.y }, s); } }, playSvg(), s[0]);
    return b;
  });
  $('#g-moves').replaceChildren(...gMoveBtns);
}
arrows(parade, haunt);
near(lair, () => {
  parade.forEach(b => { b.firstChild.style.backgroundImage = b.firstChild.dataset.bg; });
  beast = new Unit(lair, null, 74, 6, -1);
  haunt(0);
});

// ---- the street ----
const street = $('#street');
near(street, () => {
  const lane = street.firstElementChild, prevBtn = $('#street-prev'), nextBtn = $('#street-next'), chipsBox = $('#street-chips');
  const entries = Object.entries(ZONES), chips = [];
  const selectZone = (id, b, x, w, scrollTo = false) => {
    press(spots, s => s === b);
    press(chips, c => c.dataset.zone === id);
    $('#street-text').replaceChildren(el('strong', { textContent: STREET[id][0] }), ` ${STREET[id][1]}`);
    if (scrollTo) {
      const targetX = (x + w / 2) / 3240 * lane.clientWidth - street.clientWidth / 2;
      street.scrollTo({ left: Math.max(0, targetX), behavior: calm ? 'auto' : 'smooth' });
    }
  };
  const spots = entries.map(([id, [x, y, w, h]]) => {
    const b = el('button', { type: 'button' }, el('img', { src: `img/street/${id}.webp`, alt: '', draggable: false }), el('span', { textContent: STREET[id][0] }));
    b.dataset.zone = id;
    Object.assign(b.style, { left: `${x / 32.4}%`, top: `${y / 10.8}%`, width: `${w / 32.4}%`, height: `${h / 10.8}%` });
    b.onclick = () => selectZone(id, b, x, w, false);
    const chip = el('button', { type: 'button', textContent: STREET[id][0] });
    chip.dataset.zone = id;
    chip.onclick = () => selectZone(id, b, x, w, true);
    chips.push(chip);
    return b;
  });
  chipsBox.append(...chips);
  const layer = n => el('img', { src: `img/street/${n}.webp`, alt: '', draggable: false, className: n });
  lane.append(layer('bg'), layer('clouds'), ...spots, layer('branch_l'), layer('branch_r'));
  press(spots, b => b === spots.at(-1));
  press(chips, c => c === chips.at(-1));
  const slide = () => {
    const max = Math.max(1, street.scrollWidth - street.clientWidth);
    vars(lane, { x: street.scrollLeft / max });
    prevBtn.disabled = street.scrollLeft <= 4;
    nextBtn.disabled = street.scrollLeft >= max - 4;
  };
  street.onscroll = slide;
  addEventListener('resize', slide);
  street.scrollLeft = 1e5; slide();
  prevBtn.onclick = () => street.scrollBy({ left: -420, behavior: calm ? 'auto' : 'smooth' });
  nextBtn.onclick = () => street.scrollBy({ left: 420, behavior: calm ? 'auto' : 'smooth' });
  street.onkeydown = e => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    street.scrollBy({ left: step * 280, behavior: calm ? 'auto' : 'smooth' });
  };
  // mouse drag; touch already scrolls by itself
  let from = null;
  street.onpointerdown = e => { if (e.pointerType === 'mouse') from = e.clientX + street.scrollLeft; };
  window.addEventListener('pointerup', () => { from = null; });
  window.addEventListener('pointermove', e => { if (from !== null) street.scrollLeft = from - e.clientX; });
});

// ---- the 3D stage taken apart ----
near($('.stack'), () => {
  [['duong_gian', 26, 1], ['ha_ngan_nhi', 11, 1], ['quy_sai', 78, -1]].forEach(([id, x, dir]) => new Unit($('#cards'), hero(id) || GHOSTS.find(g => g.id === id), x, 6, dir));
  ['DG_BigSlash', 'HNN_Ability2'].forEach((v, i) => { const f = vars(el('i', { className: 'fx loop' }), { x: [60, 22][i], y: 6, dir: 1, s: 1.1 }); f.style.backgroundImage = `url(img/vfx/${v}.webp)`; $('#inks').append(f); });
});

// ---- drifting embers ----
for (const box of $$('[data-drift]')) for (let i = 0; i < box.dataset.count && !calm; i++) {
  const r = Math.random;
  box.append(vars(el('i', { className: 'bit' }), { x: `${r() * 100}%`, w: `${18 + r() * 30}px`, t: `${9 + r() * 10}s`, d: `${-r() * 19}s`, sway: `${(r() - .5) * 14}vw`, cx: `${(r() * 3 | 0) * 50}%`, cy: `${(r() * 2 | 0) * 100}%` }));
}

// ---- scroll driver: --p runs 0 to 1 while a section crosses the screen; reels pin and soak through their pictures ----
const law = $('#law');
law.ariaLabel = law.textContent;
law.replaceChildren(...law.textContent.split(' ').flatMap((w, i) => [vars(el('span', { textContent: w, ariaHidden: true }), { i }), ' ']));
if (!calm) {
  const passing = $$('[data-p]'), reels = $$('[data-reel]').map(e => {
    const li = [...e.querySelectorAll('li')], dots = li.map(() => el('i'));
    const num = el('span', { className: 'reel-num', textContent: `01 / ${String(li.length).padStart(2, '0')}` });
    e.append(el('div', { className: 'reel-steps', ariaHidden: 'true' }, num, ...dots));
    return { e, li, num, dots, last: -1 };
  });
  let due = false;
  const tick = () => {
    due = false;
    const vh = innerHeight;
    for (const e of passing) {
      const r = e.getBoundingClientRect();
      if (r.bottom > -vh && r.top < vh * 2) vars(e, { p: clamp((vh - r.top) / (vh + r.height)).toFixed(4) });
    }
    for (const reel of reels) {
      const { e, li, num, dots } = reel;
      const r = e.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue;
      const t = clamp(-r.top / (r.height - vh)) * (li.length - .4);
      li.forEach((x, i) => {
        const f = i ? Math.round(clamp((t - i + .55) / .5) * 23) : 23;
        vars(x, { f, z: clamp(t - i + 1, 0, 2).toFixed(3) });
        x.classList.toggle('full', f === 23);
        x.classList.toggle('on', t >= i - .15 && (i === li.length - 1 || t < i + .85));
      });
      const active = clamp(Math.floor(t + .15), 0, li.length - 1);
      if (reel.last !== active) {
        reel.last = active;
        num.textContent = `${String(active + 1).padStart(2, '0')} / ${String(li.length).padStart(2, '0')}`;
        dots.forEach((d, idx) => d.classList.toggle('on', idx === active));
      }
    }
  };
  const ask = () => { if (!due) { due = true; requestAnimationFrame(tick); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  document.documentElement.classList.add('pinned');
  tick();
  if (location.hash) $(location.hash)?.scrollIntoView();
  const top = $('.hero');
  top.onpointermove = e => { if (e.pointerType === 'mouse') vars(top, { mx: (e.clientX / innerWidth - .5).toFixed(3), my: (e.clientY / innerHeight - .5).toFixed(3) }); };
}

// loops rest while off screen; .in marks the first visit
const life = new IntersectionObserver(hits => hits.forEach(h => { h.target.classList.toggle('off', !h.isIntersecting); if (h.intersectionRatio > .2 || h.intersectionRect.height > innerHeight * .4) h.target.classList.add('in'); }), { threshold: [0, .25] });
$$('main > *').forEach(s => life.observe(s));

// the bar marks the section being read
const links = $$('.bar nav a'), marks = links.map(a => $(a.hash));
const spy = () => {
  const n = marks.findLastIndex(m => m.getBoundingClientRect().top < innerHeight * .45);
  if (spy.n === n) return;
  spy.n = n;
  links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  if (n >= 0) links[n].parentNode.scrollTo({ left: links[n].offsetLeft - 80, behavior: calm ? 'auto' : 'smooth' });
};
addEventListener('scroll', spy, { passive: true });
spy();

const videos = $$('.fight-video video');
videos.forEach(video => {
  const box = video.closest('.fight-video'), btn = box.querySelector('.video-play');
  video.controls = false;
  if (btn) btn.onclick = () => { video.controls = true; video.play(); video.focus(); };
  video.onplay = () => {
    videos.forEach(other => { if (other !== video && !other.paused) other.pause(); });
    video.controls = true;
    box.classList.add('playing');
    btn?.remove();
  };
});
