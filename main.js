// The one place to change when the game file moves.
const APK = 'https://github.com/YangHuang2204/ThanBiPhucTo-site/releases/latest/download/ThanBiPhucTo.apk';
const $ = s => document.querySelector(s);
const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

document.querySelectorAll('[data-apk]').forEach(a => { a.href = APK; });
$('#chapters').append(...CHAPTERS.map(c => el('li', { textContent: c })));

// cast
function show(h) {
  $('#c-portrait').src = `img/hero/${h.id}.webp`;
  $('#c-portrait').alt = `Chân dung ${h.name}`;
  $('#c-idle').style.backgroundImage = `url(img/idle/${h.id}.webp)`;
  $('#c-idle').ariaLabel = `${h.name} trong trận đấu`;
  $('#c-name').textContent = h.name;
  $('#c-rarity').textContent = h.rarity;
  $('#c-rarity').className = h.rarity;
  $('#c-role').textContent = h.role.join(', ');
  $('#c-skills').replaceChildren(...h.skills.map(([name, text]) => el('div', {}, el('dt', { textContent: name }), el('dd', { textContent: text }))));
  document.querySelectorAll('#roster button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === h.id));
}
for (const rarity of ['UR', 'SSR', 'SR', 'R']) {
  const row = el('div', { className: 'row' }, el('b', { className: rarity, textContent: rarity }));
  for (const h of CAST.filter(h => h.rarity === rarity)) {
    const b = el('button', { type: 'button', ariaLabel: h.name, title: h.name, onclick: () => show(h) },
      el('img', { src: `img/hero/${h.id}.webp`, alt: '', loading: 'lazy', width: 64, height: 64 }));
    b.dataset.id = h.id;
    row.append(b);
  }
  $('#roster').append(row);
}
show(CAST.find(h => h.id === 'duong_gian'));

// places
const RULES = [
  'Nghe thấy tiếng gõ cửa là đủ chết, kể cả nghe qua bản ghi âm.',
  'Nhận thư thì phải đưa. Xé thư, lệ quỷ tới ngay.',
  'Canh linh cữu bảy ngày. Đừng làm đổ bát cơm máu.',
  'Đừng chạm vào nước. Ai bị ngấm sẽ thối rữa rồi chết dần.',
];
const tabs = [...document.querySelectorAll('.place-tabs button')], arts = [...document.querySelectorAll('.place-art img')];
function place(i) {
  tabs.forEach((t, n) => { t.setAttribute('aria-selected', n === i); t.tabIndex = n === i ? 0 : -1; });
  arts.forEach((a, n) => a.classList.toggle('on', n === i));
  $('#place-rule').textContent = RULES[i];
  $('#place-rule').setAttribute('aria-labelledby', tabs[i].id);
}
tabs.forEach((t, i) => {
  t.onclick = () => place(i);
  t.onkeydown = e => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const n = (i + step + tabs.length) % tabs.length;
    place(n); tabs[n].focus();
  };
});

const video = $('video');
$('#play').onclick = () => { video.play(); video.focus(); };
video.onplay = () => $('#play').remove();
