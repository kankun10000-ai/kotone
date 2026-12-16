// 食生活アドバイザー コトネ（3級）
// 流れ：節ごとに ①まなぶ → ②たしかめ(4択・8割で節クリア)、章ごとに ③単元テスト(5択・7割)、最後に ④模擬テスト(5択50問・6割)
// 土台はエイミーのアプリ（セーブ・設定・ゲージ・物語の仕組み）

// ---------- 人物（絵は data/cast.json にあるものだけ使い、無ければ仮の絵） ----------
const CAST = {
  'コトネ': { emoji: '🐹', color: '#ffe9ef', dark: '#d9603b', cls: 'kotone', base: 'KT01' },
  '肉山先生': { emoji: '🐱', color: '#e8eef6', dark: '#3d5a80', cls: 'shima', base: 'SM01' },
  'コメオ': { emoji: '🐕', color: '#fff6d6', dark: '#b08900', cls: 'komeo', base: 'KM01' },
  'マコト': { emoji: '🦉', color: '#e6f4ef', dark: '#2f7d68', cls: 'makoto', base: 'MK01' },
  'ハルト': { emoji: '🦝', color: '#eef3e2', dark: '#6b8e23', cls: 'haruto', base: 'HR01' },
};
const WHO = { k: 'コトネ', s: '肉山先生', m: 'コメオ', o: 'マコト' };
const castImg = id => id && D.cast[id] ? (D.cast[id].startsWith('data:') ? D.cast[id] : `../images/${D.cast[id]}`) : null;
// 表情の番号：01ふつう 02大喜び 03怒る 04悲しむ 05楽しい 06びっくり 07はてな 08照れ 09やる気 10困る
function moodFace(who, text = '') {
  const c = CAST[who]; if (!c?.base) return null;
  const t = String(text).replace(/<[^>]+>/g, ''), p = c.base.slice(0, 2);
  let n = '01';
  if (/虫|[!！][?？]|[?？][!！]|えっ|ええ|うわ|びっくり|……っ/.test(t)) n = '06';
  else if (/[?？]/.test(t)) n = '07';
  else if (/どうせ|無理|不安|ついていけ|落ち|泣|しょんぼり|わからない|わかんない/.test(t)) n = who === 'コトネ' ? '04' : '10';
  else if (/ありがとう|うれし|照れ|はずかし|先生みたい/.test(t)) n = '08';
  else if (/よし|がんば|合格|つかみに|いける|やる/.test(t)) n = '09';
  else if (/おめでとう|すごい|おお|完璧|やった|正解/.test(t)) n = '02';
  else if (/[!！]/.test(t)) n = '05';
  else if (/…|苦笑|困/.test(t)) n = '10';
  return D.cast[p + n] ? p + n : null;
}
function portrait(who, id) {
  const c = CAST[who] ?? { emoji: '👥', color: '#eee' };
  const src = castImg(id) ?? castImg(c.base);
  return src ? `<img src="${src}" alt="${who}">` : `<div class="ph" style="--pc:${c.color}" role="img" aria-label="${who}（仮の絵）">${c.emoji}</div>`;
}
// ---------- 煮込み鍋メーター ----------
// ポイントがたまるほど鍋が煮える：1 しずか → 2 湯気 → 3 ことこと → 4 ぐつぐつ（ふたガタガタ）→ 5 できあがり（100pt：食材ガチャの合図）
// Gemini の絵（images/pot/PT01〜05.jpg → cast の PT01〜PT05）があればそれを使い、なければ下の仮の絵を描く
// 鍋はポイントで煮える：100pt（D.dish.potGoal）たまると「できあがり」。ポイントで食材ガチャ（1回 D.dish.cost）を引き、キッチンで料理を作る
function potStage(v, max) { const r = v / max; return r >= 1 ? 5 : r >= .8 ? 4 : r >= .45 ? 3 : r >= .15 ? 2 : 1; }
function potArt(st, svg) {
  const img = !svg && castImg('PT0' + st);  // svg＝ガチャの演出用（ふただけ飛ばすので、絵ではなく図形で描く）
  if (img) return `<img class="pot-img" src="${img}" alt="">`;
  const flame = (x, k) => `<path class="flame" style="animation-delay:${k * .15}s" d="M${x} 98Q${x - 5} 92 ${x - 1} 86Q${x} 90 ${x + 2} 84Q${x + 6} 92 ${x} 98Z" fill="#ff9a3c" stroke="#e8483b" stroke-width=".8"/>`;
  const steam = (x, k) => `<path class="steam" style="animation-delay:${k * .5}s" d="M${x} 34Q${x - 5} 28 ${x} 22Q${x + 5} 16 ${x} 10" fill="none" stroke="#b9b2a8" stroke-width="3" stroke-linecap="round"/>`;
  const bub = (x, y, r, k) => `<circle class="bubble" style="animation-delay:${k * .25}s" cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#e7d9c2" stroke-width=".6"/>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true" style="overflow:visible">
    <g class="flames">${[40, 50, 60].slice(0, st >= 4 ? 3 : st >= 2 ? 2 : 1).map((x, k) => flame(st >= 4 ? x : st >= 2 ? x + 5 : 50, k)).join('')}</g>
    <path d="M10 56H18M82 56H90" stroke="#5a2a1c" stroke-width="5" stroke-linecap="round"/>
    <path d="M18 50H82V78Q82 86 74 86H26Q18 86 18 78Z" fill="#d1493a" stroke="#5a2a1c" stroke-width="1.8"/>
    <path d="M24 58H76" stroke="#fff" stroke-width="2.4" opacity=".45" stroke-linecap="round"/>
    ${st >= 5 ? '<path d="M18 51Q22 60 24 54Q27 66 30 55Q34 52 50 51Q66 52 70 56Q73 64 76 54Q79 60 82 51Z" fill="#fffdf6" stroke="#e7d9c2" stroke-width=".8"/>' : ''}
    <g class="lid"><path d="M15 50Q50 33 85 50Z" fill="#e0624d" stroke="#5a2a1c" stroke-width="1.8" stroke-linejoin="round"/><circle cx="50" cy="38" r="4.5" fill="#5a2a1c"/></g>
    ${st >= 3 ? bub(22, 49, 2.4, 0) + bub(78, 49, 2, 1) + bub(30, 47, 1.6, 2) + (st >= 4 ? bub(70, 47, 2.2, 3) + bub(50, 33, 1.8, 1) : '') : ''}
    ${st >= 2 ? [[38, 0], [62, 1], [50, 2]].slice(0, st >= 4 ? 3 : st >= 3 ? 2 : 1).map(([x, k]) => steam(x, k)).join('') : ''}
  </svg>`;
}
function potHtml(v, max, click, svg) {
  const st = potStage(v, max);
  const word = st >= 5 ? 'できあがり！' : st >= 4 ? 'ぐつぐつ' : st >= 3 ? 'ことこと' : '';
  const tag = click ? 'button' : 'div';
  return `<${tag} class="pot st${st}" ${click ? 'onclick="gachaScreen()"' : 'role="img"'} aria-label="お料理ポイント ${v}pt（${max}ptで鍋ができあがり）。たまると食材ガチャが引ける">${potArt(st, svg)}${word ? `<span class="pot-word">${word}</span>` : ''}<span class="pot-pts">${v >= max ? `${v}pt` : `${v}/${max}pt`}</span></${tag}>`;
}
// ---------- ポイント ----------
const PTS = { correct: 3, learned: 10, secClear: 20, okawari: 30, okawariForced: 10, examCorrect: 2, testPass: 50, mockPass: 100, mockTry: 20, daily: 10, drill: 1 };
const DRILL_DAY_MAX = 60;   // ドリルのポイントは1日この点まで（ガチャのペースを守る）
function addPts(n, why) {
  if (!n) return;
  S.gacha.pts += n; S.gacha.total += n; if (run) run.pts = (run.pts ?? 0) + n;
  toast(`🍲 +${n}pt${why ? `　${why}` : ''}`);
}
function toast(msg) {
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
  document.body.appendChild(el); setTimeout(() => el.remove(), 1900);
}
const KEYS = ['A', 'B', 'C', 'D', 'E'];
const PASS = { check: 80, test: 70, mock: 60 };
const MOCK = { count: 50, minutes: 90 };

// ---------- セーブ（3スロット）と環境設定 ----------
const SLOTS = 3;
const SLOT_KEY = i => `kotone-slot-${i}`;
const LAST_SLOT_KEY = 'kotone-last-slot';
const SETTINGS_KEY = 'kotone-settings-v1';
const DEFAULT_SETTINGS = { fontScale: 1, motion: true, meterMax: 10, debug: false };
const SETTING_ROWS = [
  { key: 'meterMax', label: '復習', note: '何回まちがえたら自動で復習するか', options: [[15, 'ゆるい'], [10, 'ふつう'], [7, 'きつい']] },
  { key: 'fontScale', label: '文字の大きさ', options: [[0.9, '小'], [1, '標準'], [1.12, '大']] },
  { key: 'motion', label: '動きの演出', options: [[true, 'あり'], [false, 'なし']] },
  { key: 'debug', label: '開発用ボタン', options: [[false, '隠す'], [true, '表示']] },
];
let D, S, CFG, slot = null, run = null;
const $view = document.getElementById('view');

// ---------- 画面に収める（エイミーと同じ） ----------
function fitAll() {
  document.querySelectorAll('.fit').forEach(el => {
    el.style.fontSize = '';
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollHeight > el.clientHeight + 1 && size > 8) { size -= 0.5; el.style.fontSize = size + 'px'; }
  });
}
function fitPane() {
  const w = $view.querySelector('.qpane-wrap'), p = w?.querySelector('.qpane');
  if (!p) return;
  const mark = () => w.classList.toggle('more', p.scrollHeight - p.clientHeight - p.scrollTop > 8);
  p.onscroll = mark;
  mark();
}
let inPlay = false;
function render(html) {
  document.body.classList.toggle('in-play', inPlay); inPlay = false;
  $view.innerHTML = html;
  requestAnimationFrame(() => { fitAll(); fitPane(); requestAnimationFrame(animateMeter); });
}
window.addEventListener('resize', () => requestAnimationFrame(() => { fitAll(); fitPane(); }));
document.fonts?.ready.then(() => requestAnimationFrame(() => { fitAll(); fitPane(); }));
document.addEventListener('touchmove', e => { const p = e.target.closest?.('.qpane, .res-list, .scroll'); if (!p || p.scrollHeight <= p.clientHeight + 1) e.preventDefault(); }, { passive: false });

// ---------- 便利関数 ----------
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const qtext = s => esc(s).replace(/&lt;(\/?)b&gt;/g, '<$1b>');   // 問題文は <b> だけ通す
const strip = s => String(s ?? '').replace(/<[^>]+>/g, '');
const today = () => new Date().toISOString().slice(0, 10);
const stars = n => '★'.repeat(n);
const unitOf = id => D.units.find(u => u.id === id);
const secOf = id => D.secs[id];
const stat = id => S.questionStats[id] ??= { attempts: 0, correct: 0, lastCorrect: null, lastChoice: null };

// ---------- 読み込み ----------
async function load() {
  try {
    const get = n => fetch(`../data/${n}`).then(r => { if (!r.ok) throw new Error(n); return r.json(); });
    const [u, story, cast, dish, food] = await Promise.all(['units.json', 'story.json', 'cast.json', 'dishes.json', 'foods.json'].map(get));
    D = { units: u.units, story: story.episodes, cast: cast.images ?? {}, dish, food, secs: {}, q: {} };
    for (const unit of D.units) {
      const L = unit.file ? await get(unit.file).catch(() => null) : null;
      unit.ready = !!L;
      unit.test = [];
      for (const s of unit.sections) {
        s.unit = unit.id;
        const src = L?.sections?.[s.id];
        s.cards = src?.cards ?? []; s.maxim = src?.maxim ?? '';
        s.questions = (src?.questions ?? []).map(q => normQ(q, unit.id, s.id, 'check'));
        D.secs[s.id] = s;
      }
      unit.test = (L?.test ?? []).map(q => normQ(q, unit.id, q.sec, 'test'));
    }
    // 模擬テスト第1〜3回（data/mock/chN.json。問題の r が回）
    D.mock = {};
    for (const unit of D.units) {
      const M = await get(`mock/${unit.id}.json`).catch(() => null);
      for (const q of M?.questions ?? []) (D.mock[q.r] ??= []).push(normQ(q, unit.id, q.sec, 'mock'));
    }
    // ドリルの追加問題（data/drill/chN.json）。ドリルの部屋では、ほかの全部の問題といっしょに出る
    for (const unit of D.units) {
      const R = await get(`drill/${unit.id}.json`).catch(() => null);
      for (const q of R?.questions ?? []) normQ(q, unit.id, q.sec, 'drill');
    }
  } catch (e) {
    render(`<div class="err">データを読み込めませんでした（${esc(e.message)}）。<br><b>kotone\\start.bat</b> をダブルクリックして起動してください。</div>`);
    return;
  }
  CFG = loadSettings(); applySettings();
  titleScreen();
}
// データの短い形 → 画面で使う形（選択肢の id は a〜e）
function normQ(q, unit, sec, kind) {
  const o = { id: q.id, unit, sec, kind, question: q.q, point: q.pt ?? '',
    choices: q.c.map((c, i) => ({ id: 'abcde'[i], text: c[0], explanation: c[1] ?? '' })), answer: 'abcde'[q.a] };
  D.q[o.id] = o;
  return o;
}

// ---------- 環境設定 ----------
function loadSettings() { try { return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) }; } catch { return { ...DEFAULT_SETTINGS }; } }
function applySettings() {
  document.querySelector('.app').style.setProperty('--fs', CFG.fontScale);
  document.body.classList.toggle('no-motion', !CFG.motion);
}
function setSetting(key, value) { CFG[key] = value; localStorage.setItem(SETTINGS_KEY, JSON.stringify(CFG)); applySettings(); }

// ---------- セーブ ----------
function defaultSave() {
  return { version: 1, sec: {}, test: {}, mock: { best: null, count: 0, passed: false }, meter: { value: 0, streak: 0 },
    questionStats: {}, story: { open: ['prologue'], read: [] }, examDate: null, records: { okawari: 0, okawariClear: 0 }, open: false,
    gacha: { pts: 0, total: 0, pulls: 0, got: {}, inv: {}, seen: {}, cooked: 0, lastDay: null } };
}
const readSlot = i => { try { const s = JSON.parse(localStorage.getItem(SLOT_KEY(i))); if (s?.version === 1) return s; } catch {} return null; };
function writeSlot(i, data) { data.meta = { savedAt: new Date().toISOString() }; localStorage.setItem(SLOT_KEY(i), JSON.stringify(data)); }
function save() { if (slot == null) return; writeSlot(slot, S); localStorage.setItem(LAST_SLOT_KEY, String(slot)); }
function lastSlot() {
  const i = Number(localStorage.getItem(LAST_SLOT_KEY));
  if (i && readSlot(i)) return i;
  for (let k = 1; k <= SLOTS; k++) if (readSlot(k)) return k;
  return null;
}
function startSlot(i, data) {
  slot = i; S = { ...defaultSave(), ...data }; run = null; lastMeterShown = null;
  S.gacha = { ...defaultSave().gacha, ...S.gacha };
  S.mock.rounds ??= {};
  if (S.gacha.lastDay !== today() && S.story.read.includes('prologue')) { S.gacha.lastDay = today(); addPts(PTS.daily, '今日のまかない'); }
  storySync(); save();
  if (!S.story.read.includes('prologue')) playStory('prologue'); else home();
}

// ---------- 進み具合 ----------
const secState = id => S.sec[id] ??= { learned: false, best: null };
const secCleared = id => (S.sec[id]?.best ?? 0) >= PASS.check;
const unitSecsCleared = u => u.sections.every(s => secCleared(s.id));
const testPassed = id => !!S.test[id]?.passed;
const clearedCount = () => Object.keys(D.secs).filter(secCleared).length;
// 章の点数（0〜100）：節の学習60点分＋単元テスト40点分
function unitScore(u) {
  const per = u.sections.map(s => { const st = S.sec[s.id]; return (st?.learned ? 20 : 0) + (st?.best ?? 0) * 0.8; });
  const secAvg = per.reduce((a, b) => a + b, 0) / u.sections.length;
  return Math.round(secAvg * 0.6 + (S.test[u.id]?.best ?? 0) * 0.4);
}
const allScores = () => Object.fromEntries(D.units.map(u => [u.id, unitScore(u)]));
const mockOpen = () => S.open || D.units.every(u => testPassed(u.id));
const testOpen = u => S.open || unitSecsCleared(u);
// つぎにやること
function nextStep() {
  for (const u of D.units) {
    if (!u.ready) return { kind: 'soon', unit: u, label: `第${u.no}章は準備中`, sub: 'テキストのデータを作成中です' };
    for (const s of u.sections) {
      if (!S.sec[s.id]?.learned) return { kind: 'learn', sec: s, label: `${s.id} をまなぶ`, sub: s.name };
      if (!secCleared(s.id)) return { kind: 'check', sec: s, label: `${s.id} をたしかめる`, sub: `8割で節クリア（今 ${S.sec[s.id]?.best ?? 0}%）` };
    }
    if (!testPassed(u.id)) return { kind: 'test', unit: u, label: `第${u.no}章 単元テスト`, sub: `${PASS.test}%で合格` };
  }
  return { kind: 'mock', label: '模擬テスト', sub: `本番と同じ${MOCK.count}問・${MOCK.minutes}分` };
}
function goNext() {
  const n = nextStep();
  if (n.kind === 'learn') return learn(n.sec.id, 0);
  if (n.kind === 'check') return startCheck(n.sec.id);
  if (n.kind === 'test') return startTest(n.unit.id);
  if (n.kind === 'mock') return mockIntro();
  showMessage('この章は、まだ準備中です。できている章をくり返して、合格力を上げておこう。');
}
const RANKS = ['受講生', 'ウエルネス上手', 'もてなし上手', '買い物上手', '段取り上手', '生き方上手', 'ライフスタイル上手'];
const rankName = () => S.mock.passed ? '合格圏！' : RANKS[D.units.filter(u => testPassed(u.id)).length];
function daysLeft() {
  if (!S.examDate) return null;
  return Math.ceil((new Date(S.examDate + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000);
}

// ---------- 6角形のバロメーター ----------
function hexagon(values, prev) {
  const W = 340, H = 330, cx = W / 2, cy = H / 2 + 4, R = 122, N = D.units.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / N; return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v]; };
  const poly = vals => D.units.map((u, i) => pt(i, Math.max(0.03, (vals[u.id] ?? 0) / 100)).join(',')).join(' ');
  let g = '';
  [0.25, 0.5, 0.75, 1].forEach(s => g += `<polygon points="${D.units.map((_, i) => pt(i, s).join(',')).join(' ')}" fill="none" stroke="#efdfd0"/>`);
  D.units.forEach((_, i) => { const [x, y] = pt(i, 1); g += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#efdfd0"/>`; });
  if (prev) g += `<polygon points="${poly(prev)}" fill="none" stroke="#c9b8a8" stroke-dasharray="4 4" stroke-width="1.5"/>`;
  g += `<polygon points="${poly(values)}" fill="rgba(217,96,59,.22)" stroke="#d9603b" stroke-width="2.5" stroke-linejoin="round"/>`;
  D.units.forEach((u, i) => {
    const [px, py] = pt(i, 1.2), half = [...u.name].length * 8.5 + 4;
    const x = Math.min(W - half, Math.max(half, px)), y = Math.min(H - 18, Math.max(22, py));
    g += `<text x="${x}" y="${y - 4}" text-anchor="middle" font-size="16" font-weight="bold" fill="${u.ready ? '#2b2b33' : '#b5a89b'}" stroke="#fff" stroke-width="4" paint-order="stroke">${esc(u.name)}</text>`;
    g += `<text x="${x}" y="${y + 13}" text-anchor="middle" font-size="13" fill="#6b6b78" stroke="#fff" stroke-width="4" paint-order="stroke">${testPassed(u.id) ? '✔ ' : ''}${values[u.id] ?? 0}</text>`;
  });
  return `<svg class="hex" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="章ごとの進み具合">${g}</svg>`;
}

// ---------- 鍋メーター（人物の表情） ----------
let lastMeterShown = null;
// 鍋メーター（まちがいがたまる）に合わせた表情：コトネは だんだん困る→満タンで気合い、肉山先生は おなかが鳴る→満タンで「おかわり！」
const KOTONE_FACES = [{ from: 0, face: 'KT01' }, { from: .4, face: 'KT10' }, { from: .7, face: 'KT04' }, { from: 1, face: 'KT09' }];
const SHIMA_FACES = [{ from: 0, face: 'SM01' }, { from: .4, face: 'SM07' }, { from: .7, face: 'SM10' }, { from: 1, face: 'SM02' }];
function meterHtml(shake, mood, click) {
  const max = CFG.meterMax, v = S.meter.value, r = v / max;
  const from = lastMeterShown ?? v; lastMeterShown = v;
  // 答えた直後は、正解なら喜ぶ・まちがいなら驚く（画像がなければゲージの表情）
  const REACT = { ok: { KT: 'KT02', SM: 'SM05' }, ng: { KT: 'KT06', SM: 'SM10' } };
  const f = list => { const p = list[0].face.slice(0, 2), m = mood && REACT[mood][p]; return m && D.cast[m] ? m : [...list].reverse().find(x => r >= x.from).face; };
  return `<div class="meter-card"><div class="meter">
    <div class="chara-wrap"><div class="chara kotone ${shake ? 'shake' : ''}">${portrait('コトネ', f(KOTONE_FACES))}</div><div class="chara-name kotone">コトネ</div></div>
    ${potHtml(S.gacha.pts, D.dish.potGoal, click)}
    <div class="chara-wrap"><div class="chara ${shake ? 'shake' : ''}">${portrait('肉山先生', f(SHIMA_FACES))}</div><div class="chara-name">肉山先生</div></div>
  </div></div>`;
}
function animateMeter() { document.querySelectorAll('.gu[data-p]').forEach(el => el.style.setProperty('--p', el.dataset.p)); }

// ---------- せりふ ----------
const say = (who, text) => `<div class="say"><span class="who ${CAST[who]?.cls ?? ''}">${who}</span><p>${text}</p></div>`;
const KOTONE_HOME = [
  ['どうせわたしなんて…って、言わないようにがんばる。', 'テキスト、1ページずつなら…読めるかな。', 'わからないことは、すぐ先生に聞こう。'],
  ['わかると、ちょっと楽しいかも。', '栄養素の表、前より覚えてきた！', 'コメオくんに教えたら、わたしも覚えられた。'],
  ['わたし、合格したい。ちゃんと、自分の力で！', '背は低くても、目標は高く！', '誰かの食事を支えられる人になるんだ。'],
];
const SHIMA_HOME = ['今日も一歩ずつ。料理も勉強も、下ごしらえが大事だぞ。', 'わからないところは、何回聞いてもいい。', '先生は今日、3回おかわりした。…勉強の話もしよう。', '覚えたら、だれかに話してみよう。それが一番の復習だ。'];
const KOMEO_HOME = ['コトネ〜、ノート見せて！ …いや、自分でやる！', '筋トレしながら覚えると、体に入る気がする！', 'おれ、体力だけはあるから、問題いっぱい解くぞ！'];
const SHIMA_OK = ['正解！ ', 'そのとおり！ ', 'いいぞ、', 'ばっちりだ。'];
const SHIMA_NG = ['おしい！ ここは試験に出るぞ。', 'まちがえたところが、伸びしろだ。', 'あせらなくていい。解説を読もう。', 'ここで覚えれば、本番で取れる。'];

// ---------- 物語 ----------
function storySync() {
  let n = 0;
  for (const e of D.story) {
    if (S.story.open.includes(e.id)) continue;
    const w = e.when;
    if (w.start || (w.test && testPassed(w.test)) || (w.sections && clearedCount() >= w.sections)) { S.story.open.push(e.id); n++; }
  }
  return n;
}
const storyNew = () => S.story.open.filter(id => !S.story.read.includes(id));
const condText = e => e.when.test ? `第${unitOf(e.when.test)?.no}章の単元テスト合格で開く` : e.when.sections ? `節クリア${e.when.sections}つで開く` : '';
function storyScreen() {
  if (storySync()) save();
  const fresh = storyNew();
  render(`
    <div class="card note-head"><b>📖 物語　${S.story.read.length} / ${D.story.length}</b></div>
    <div class="ep-list">${D.story.map(e => S.story.open.includes(e.id)
      ? `<button class="ep-btn" onclick="playStory('${e.id}')"><span class="lb">${e.label}</span><b>${esc(e.title)}</b>${fresh.includes(e.id) ? '<i class="new-dot">NEW</i>' : ''}</button>`
      : `<button class="ep-btn" disabled><span class="lb">${e.label}</span><span>🔒 ${condText(e)}</span></button>`).join('')}</div>
    <button class="btn" onclick="home()">ホームに戻る</button>`);
}
let play = null;
function playStory(id) {
  play = { ep: D.story.find(e => e.id === id), i: -1, first: !S.story.read.includes(id) };
  document.body.classList.remove('training');
  render(`<div class="card"><b>${play.ep.label}　${esc(play.ep.title)}</b></div>
    <div class="scene" onclick="stepStory()"><div class="stage" id="stage"></div><div class="card talk" id="talk"></div></div>
    <div class="btn-row"><button class="btn sub-btn" onclick="stepStory(-1)">◀ 前へ</button><button class="btn sub-btn" onclick="endStory()">スキップ</button><button class="btn" onclick="stepStory()">次へ ▶</button></div>`);
  stepStory();
}
const placeClass = p => /夜|放課後/.test(p) ? 'yugata' : /会場|イベント/.test(p) ? 'butai' : '';
function stepStory(d = 1) {
  const L = play.ep.lines;
  let i = play.i + d;
  while (L[i]?.place != null && d < 0) i--;
  while (L[i]?.place != null) i++;
  if (i >= L.length) return endStory();
  if (i < 0) return;
  play.i = i;
  const x = L[i], before = L.slice(0, i + 1);
  const place = before.filter(y => y.place != null).pop()?.place ?? '';
  // 絵を出すのは「今の場面」でしゃべった人だけ（場面が変わったら前の場面の人は消す）
  const sceneStart = before.map(y => y.place != null).lastIndexOf(true);
  const talker = before.slice(sceneStart + 1).filter(y => y.who).pop();
  const stage = document.getElementById('stage'), talk = document.getElementById('talk');
  if (!stage) return;
  stage.className = 'stage ' + placeClass(place);
  const actor = talker && CAST[talker.who] ? `<div class="actor">${portrait(talker.who, talker.face ?? moodFace(talker.who, talker.text))}</div>` : '';
  stage.innerHTML = (place ? `<span class="place">${esc(place)}</span>` : '') + (x.get ? `<div class="kakera"><b>✨ ${esc(x.get)}</b><br>${esc(x.text)}</div>` : actor);
  talk.innerHTML = (x.who ? `<span class="name" style="--pc2:${CAST[x.who]?.dark ?? '#555'}">${esc(x.who)}${x.note ? `（${esc(x.note)}）` : ''}</span>` : '')
    + `<p class="fit ${x.who ? '' : 'narr'}">${x.get ? '' : esc(x.text)}</p><span class="nexta">${i + 1 >= L.length ? 'おわり ▶' : '▶'}</span>`;
  requestAnimationFrame(fitAll);
}
function endStory() {
  const id = play.ep.id, intro = id === 'prologue' && play.first;
  if (!S.story.read.includes(id)) S.story.read.push(id);
  storySync(); save(); play = null;
  if (intro) home(); else storyScreen();
}

// ---------- ホーム ----------
function home() {
  document.body.classList.remove('training');
  document.getElementById('rank').textContent = rankName();
  storySync();
  const n = nextStep(), freshStory = storyNew().length, days = daysLeft();
  const c = clearedCount(), stage = c < 4 ? 0 : c < 13 ? 1 : 2;
  const hot = S.meter.value >= CFG.meterMax - 2;
  const r = Math.random();
  const canPull = S.gacha.pts >= D.dish.potGoal, cookN = cookables().length;
  const talk = freshStory ? say('コトネ', `新しいお話が${freshStory}話あるみたい！`)
    : canPull ? say('肉山先生', '鍋が煮えたぞ！ 鍋をタップして、食材ガチャを引いてみよう。')
    : cookN ? say('コトネ', `材料がそろってる料理が${cookN}品あるよ！ キッチンで作ってみよう。`)
    : hot ? say('肉山先生', 'まちがいがたまってきたな。もう少しで「おかわり復習」が始まるぞ。')
    : r < .45 ? say('コトネ', pick(KOTONE_HOME[stage])) : r < .8 ? say('肉山先生', pick(SHIMA_HOME)) : say('コメオ', pick(KOMEO_HOME));
  render(`
    <div class="card grow hex-card">${hexagon(allScores())}
      <div class="center muted">${days != null ? `本番まで <span class="exam-days">あと${days}日</span>　` : ''}節クリア ${c} / ${Object.keys(D.secs).length}</div></div>
    <div class="row stat-row">
      <button class="stat stat-btn" onclick="roadmap()"><b>${D.units.filter(u => testPassed(u.id)).length}<small>/6章</small></b><span>📚 テキスト</span></button>
      <button class="stat stat-btn" onclick="storyScreen()">${freshStory ? '<i class="new-dot">NEW</i>' : ''}<b>${S.story.read.length}<small>/${D.story.length}</small></b><span>📖 物語</span></button>
      <button class="stat stat-btn" onclick="noteScreen()"><b>${weakList().length}</b><span>📓 ノート</span></button>
      <button class="stat stat-btn" onclick="${cookN ? 'kitchenScreen()' : 'zukanScreen()'}">${cookN ? '<i class="new-dot">つくれる</i>' : canPull ? '<i class="new-dot">引ける</i>' : ''}<b>${Object.keys(S.gacha.got).length}<small>/${D.dish.dishes.length}</small></b><span>🍽️ 料理図鑑</span></button>
    </div>
    <div class="card home-meter">${meterHtml(false, null, true)}</div>
    <div class="card fit home-talk" style="max-height:12dvh">${talk}</div>
    <div class="btn-row">
      <button class="btn sub-btn menu-btn" onclick="menuScreen()">☰ メニュー</button>
      <button class="btn big-btn next-btn" onclick="goNext()">つぎはここ！ ${esc(n.label)}<small>${esc(n.sub)}</small></button>
    </div>`);
}

// ---------- テキスト（目次） ----------
function roadmap(unitId) {
  document.body.classList.remove('training');
  if (unitId) return chapterScreen(unitId);
  const now = nextStep();
  const rows = D.units.map(u => {
    const done = u.sections.filter(s => secCleared(s.id)).length;
    const st = !u.ready ? '準備中' : testPassed(u.id) ? `合格 ${S.test[u.id].best}%` : `${done}/${u.sections.length}節`;
    return `<button class="road-ch ${testPassed(u.id) ? 'pass' : ''} ${now.unit === u || now.sec?.unit === u.id ? 'now' : ''}" onclick="roadmap('${u.id}')" ${u.ready ? '' : 'disabled'}>
      <span class="no">${u.no}</span><span class="nm"><b>${esc(u.name)}</b><span>${esc(u.theme)}</span></span><span class="st">${st}</span></button>`;
  }).join('');
  render(`
    <div class="card"><div class="say"><span class="who shima">肉山先生</span><p>テキストの順に進もう。まなぶ → たしかめ → 単元テスト。全部の章に合格したら、模擬テストだ。</p></div></div>
    <div class="road">${rows}
      <button class="road-ch road-mock" onclick="mockIntro()" ${mockOpen() ? '' : 'disabled'}><span class="no">模</span><span class="nm"><b>模擬テスト</b><span>${MOCK.count}問・${MOCK.minutes}分・${PASS.mock}%で合格</span></span><span class="st">${S.mock.best != null ? `最高 ${S.mock.best}%` : mockOpen() ? '' : '🔒'}</span></button>
      <button class="road-ch road-drill" onclick="drillScreen()"><span class="no">ド</span><span class="nm"><b>ドリルの部屋</b><span>全部の問題を好きなだけ（${Object.keys(D.q).length}問）</span></span><span class="st"></span></button>
    </div>
    <div class="btn-row">${CFG.debug ? `<button class="btn sub-btn" onclick="S.open=!S.open;save();roadmap()">${S.open ? '鍵を戻す' : '全部ひらく'}</button>` : ''}<button class="btn" onclick="home()">ホームに戻る</button></div>`);
}
function chapterScreen(unitId) {
  const u = unitOf(unitId);
  const rows = u.sections.map(s => {
    const st = S.sec[s.id], learned = st?.learned, best = st?.best, clear = secCleared(s.id);
    return `<div class="sec-row ${clear ? 'clear' : ''}">
      <div class="nm"><b>${s.id} ${esc(s.name)}</b><span>${stars(s.stars)}${clear ? '　<span style="color:var(--ok)">クリア</span>' : ''}</span></div>
      <button class="${learned ? 'done' : 'go'}" onclick="learn('${s.id}',0)">${learned ? '✓ ' : ''}まなぶ</button>
      <button class="${clear ? 'done' : learned ? 'go' : ''}" onclick="startCheck('${s.id}')" ${learned || S.open ? '' : 'disabled'}>たしかめ${best != null ? ` ${best}%` : ''}</button>
    </div>`;
  }).join('');
  const t = S.test[u.id];
  render(`
    <div class="card"><b>第${u.no}章 ${esc(u.name)}</b><div class="muted">${esc(u.theme)}　★が多いほど試験によく出る</div></div>
    <div class="sec-list">${rows}</div>
    <button class="btn ${testOpen(u) ? '' : 'sub-btn'}" onclick="startTest('${u.id}')" ${testOpen(u) ? '' : 'disabled'}>📝 単元テスト（5択・${PASS.test}%で合格）${t?.best != null ? `　最高 ${t.best}%` : testOpen(u) ? '' : '　🔒 全部の節をクリアすると開く'}</button>
    <button class="btn sub-btn" onclick="roadmap()">目次に戻る</button>`);
}

// ---------- ① まなぶ ----------
function figHtml(f) {
  if (!f) return '';
  const br = s => esc(s).replace(/\n/g, '<br>');
  let h = '';
  if (f.type === 'table') h = `<table class="ftab"><tr>${f.head.map(x => `<th>${esc(x)}</th>`).join('')}</tr>${f.rows.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table>`;
  else if (f.type === 'compare') h = `<div class="fcmp">${f.items.map(x => `<div><h4>${esc(x.h)}</h4>${br(x.b)}</div>`).join('')}</div>`;
  else if (f.type === 'flow') h = `<div class="fflow">${f.items.map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('<i>▼</i>')}</div>`;
  else if (f.type === 'steps') h = `<div class="fsteps">${f.items.map(x => `<span>${esc(x)}</span>`).join(`<em>${esc(f.sep ?? '→')}</em>`)}</div>`;
  else if (f.type === 'formula') h = `<div class="fform">${f.items.map(x => `<p>${esc(x)}</p>`).join('')}</div>`;
  else if (f.type === 'koma') h = KOMA_SVG;
  return `<div class="fig">${h}${f.note ? `<p class="fnote">${esc(f.note)}</p>` : ''}</div>`;
}
// 食事バランスガイドのコマ（簡単な図）
const KOMA_SVG = `<svg viewBox="0 0 300 230" role="img" aria-label="食事バランスガイドのコマ"><g font-family="Zen Maru Gothic, sans-serif" font-weight="bold" text-anchor="middle">
  <line x1="150" y1="4" x2="150" y2="28" stroke="#6bb6e8" stroke-width="6"/><text x="196" y="20" font-size="12" fill="#3a7fb0">水・お茶（軸）</text>
  <path d="M56 30H244L226 72H74Z" fill="#f5d58a"/><text x="150" y="57" font-size="15" fill="#6b4a12">主食　ごはん・パン・めん</text>
  <path d="M74 74H226L210 112H90Z" fill="#b9e0a5"/><text x="150" y="99" font-size="15" fill="#2f6b2a">副菜　野菜・きのこ・海藻</text>
  <path d="M90 114H210L196 150H104Z" fill="#f4b49a"/><text x="150" y="137" font-size="15" fill="#8a3a22">主菜　肉・魚・卵・大豆</text>
  <path d="M104 152H150V184H118Z" fill="#cfe0f7"/><text x="129" y="173" font-size="11" fill="#2f4f7a">牛乳・乳製品</text>
  <path d="M150 152H196L182 184H150Z" fill="#f9c6d4"/><text x="170" y="173" font-size="11" fill="#9a2f52">果物</text>
  <path d="M118 186H182L150 222Z" fill="#e8ddd2"/>
  <path d="M222 50Q262 40 284 64" fill="none" stroke="#c9a" stroke-width="2" stroke-dasharray="4 3"/><text x="262" y="86" font-size="11" fill="#a06080">ひも＝菓子・嗜好飲料</text>
  <text x="50" y="200" font-size="12" fill="#2f7d68">🏃 回る＝運動</text>
  <text x="250" y="210" font-size="11" fill="#777">単位：SV（つ）</text></g></svg>`;
let lrn = null;
function learn(secId, i) {
  const s = secOf(secId);
  if (!s.cards.length) return showMessage('この節は準備中です。');
  lrn = { s, i }; run = null;
  const last = i >= s.cards.length - 1;
  if (last && !secState(secId).learned) { secState(secId).learned = true; addPts(PTS.learned, '節を読んだ'); storySync(); save(); }
  const c = s.cards[i];
  const talk = c.talk.map(([w, t]) => { const who = WHO[w]; return `<div class="talk-row" style="--pc2:${CAST[who].dark}"><div class="mini">${portrait(who, moodFace(who, t))}</div><div class="bub"><span class="nm">${who}</span>${t}</div></div>`; }).join('');
  inPlay = true;
  render(`
    <div class="card learn-head"><b>${s.id} ${esc(s.name)}</b><span class="dots">${s.cards.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span></div>
    <div class="qpane-wrap"><div class="qpane"><div class="card lcard">
      <h2>${esc(c.t)}</h2>${talk}
      ${c.pts?.length ? `<div class="points-h">📌 ここがポイント</div><ul class="points">${c.pts.map(p => `<li>${p}</li>`).join('')}</ul>` : ''}
      ${figHtml(c.fig)}
      ${last && s.maxim ? `<div class="maxim"><b>マコトのひとこと</b><br>${esc(s.maxim)}</div>` : ''}
    </div></div><span class="more-hint">▼ 続きがあります</span></div>
    <div class="btn-row">
      <button class="btn sub-btn" onclick="${i ? `learn('${secId}',${i - 1})` : `roadmap('${s.unit}')`}">◀ ${i ? '前へ' : '目次'}</button>
      <button class="btn" onclick="${last ? `startCheck('${secId}')` : `learn('${secId}',${i + 1})`}">${last ? 'たしかめへ ▶' : `次へ ▶（${i + 1}/${s.cards.length}）`}</button>
    </div>`);
}

// ---------- 問題を解く（たしかめ・復習・おかわり特訓・単元テスト・模擬テスト） ----------
// run.mode: check（節の4択）/ review（にがて復習）/ test（単元テスト）/ mock（模擬テスト）
const withMeter = m => m === 'check' || m === 'review';
const examMode = m => m === 'test' || m === 'mock';
const item = q => ({ q, order: shuffle(q.choices.map((_, i) => i)), prev: S.questionStats[q.id]?.lastCorrect === false });
function startCheck(secId) {
  const s = secOf(secId);
  if (!s.questions.length) return showMessage('この節の問題は準備中です。');
  lrn = null;
  run = { mode: 'check', sec: secId, unit: s.unit, items: shuffle(s.questions).map(item), idx: 0, correct: 0, mistakes: [], before: allScores() };
  showQ();
}
function startReview() {
  const list = weakList();
  if (!list.length) return showMessage('にがてな問題はありません。');
  run = { mode: 'review', items: shuffle(list).slice(0, 10).map(item), idx: 0, correct: 0, mistakes: [], before: allScores() };
  showQ();
}
function startTest(unitId) {
  const u = unitOf(unitId);
  // 単元テストは20問：5択のテスト問題を全部＋足りない分は節の4択から
  const extra = shuffle(u.sections.flatMap(s => s.questions)).slice(0, Math.max(0, 20 - u.test.length));
  run = { mode: 'test', unit: unitId, items: shuffle([...u.test, ...extra]).map(item), idx: 0, answers: [], before: allScores() };
  showQ();
}
function mockIntro() {
  if (!mockOpen()) return showMessage('6つの章の単元テストにすべて合格すると、模擬テストが開きます。');
  render(`
    <div class="card train-banner"><div class="big" style="color:var(--accent)">模擬テスト</div><p>本番と同じ形で力を試そう</p></div>
    <div class="card grow scroll">
      ${say('肉山先生', `${MOCK.count}問・5択・制限時間${MOCK.minutes}分。正答率${PASS.mock}%以上で合格ラインだ。`)}
      ${say('肉山先生', '途中で答えは出ない。最後にまとめて採点するぞ。')}
      ${say('コトネ', 'き、緊張する…。でも、ここまでやってきたんだ。')}
      ${say('マコト', '本番は、練習のようにやればいい。練習を、本番のようにやってきたのなら。')}
      <div class="mock-rounds">${mockRounds().map(r => { const b = S.mock.rounds[r]?.best;
        return `<button class="road-ch road-mock ${b >= PASS.mock ? 'pass' : ''}" onclick="startMock(${r})"><span class="no">${r}</span><span class="nm"><b>第${r}回</b><span>${D.mock[r].length}問・章の順に出題</span></span><span class="st">${b != null ? `最高 ${b}%` : ''}</span></button>`; }).join('')}
        <button class="road-ch road-mock" onclick="startMock(0)"><span class="no">混</span><span class="nm"><b>ミックス</b><span>全部の問題からランダムに${MOCK.count}問</span></span><span class="st">${S.mock.rounds[0]?.best != null ? `最高 ${S.mock.rounds[0].best}%` : ''}</span></button></div>
    </div>
    <div class="btn-row"><button class="btn sub-btn" onclick="home()">やめる</button></div>`);
}
// ---------- ドリルの部屋（お話・節クリア・おかわり復習とは関係なく、全部の問題を好きなだけ解く） ----------
let drillSel = { unit: '', sec: '', filter: 'all', n: 10 };
const DRILL_KIND = { check: 'たしかめ', test: '単元テスト', mock: '模擬テスト', drill: '追加問題' };
const drillPool = (sel = drillSel) => Object.values(D.q).filter(q => (!sel.unit || q.unit === sel.unit) && (!sel.sec || q.sec === sel.sec));
const drillCount = list => ({ all: list.length, done: list.filter(q => S.questionStats[q.id]?.attempts).length, weak: list.filter(q => S.questionStats[q.id]?.lastCorrect === false).length,
  ok: list.filter(q => S.questionStats[q.id]?.lastCorrect === true).length });
const drillFiltered = (sel = drillSel) => { const l = drillPool(sel);
  return sel.filter === 'new' ? l.filter(q => !S.questionStats[q.id]?.attempts) : sel.filter === 'weak' ? l.filter(q => S.questionStats[q.id]?.lastCorrect === false) : l; };
const drillLabel = sel => !sel ? '' : sel.retry ? 'まちがいの解き直し' : sel.sec ? sel.sec : sel.unit ? `第${unitOf(sel.unit)?.no}章` : '全範囲';
function drillProgress(sel = drillSel) {
  const k = drillCount(drillPool(sel)), pct = v => k.all ? Math.round(v / k.all * 100) : 0;
  return `<div class="drill-prog"><b>${esc(drillLabel(sel))}</b>　全${k.all}問
    <div class="dp-bar"><i class="ok" style="width:${pct(k.ok)}%"></i><i class="ng" style="width:${pct(k.weak)}%"></i></div>
    <div class="dp-legend"><span><i class="ok"></i>前回正解 ${k.ok}</span><span><i class="ng"></i>前回まちがい ${k.weak}</span><span><i></i>まだ ${k.all - k.done}</span></div></div>`;
}
function drillScreen(patch) {
  document.body.classList.remove('training');
  Object.assign(drillSel, patch ?? {});
  if (patch && 'unit' in patch && !('sec' in patch)) drillSel.sec = '';
  const sel = drillSel, u = sel.unit ? unitOf(sel.unit) : null;
  const chBtn = (id, no, name) => { const k = drillCount(drillPool({ unit: id })); return `<button class="road-ch ${sel.unit === id ? 'now' : ''}" onclick="drillScreen({unit:'${id}'})"><span class="no">${no}</span><span class="nm"><b>${esc(name)}</b><span>${k.all}問・解いた${k.done}</span></span><span class="st">${k.weak ? `×${k.weak}` : ''}</span></button>`; };
  const secs = u ? `<div class="drill-label">節をしぼる</div><div class="drill-secs"><button class="${sel.sec ? '' : 'on'}" onclick="drillScreen({sec:''})">章全体</button>${u.sections.map(s => `<button class="${sel.sec === s.id ? 'on' : ''}" onclick="drillScreen({sec:'${s.id}'})">${s.id}<small>${esc(s.name)}</small></button>`).join('')}</div>` : '';
  const k = drillCount(drillPool());
  const fl = [['all', `ぜんぶ ${k.all}`], ['new', `未解答 ${k.all - k.done}`], ['weak', `まちがい ${k.weak}`]].map(([v, t]) => `<button class="${sel.filter === v ? 'on' : ''}" onclick="drillScreen({filter:'${v}'})">${t}</button>`).join('');
  const nb = [[10, '10問'], [20, '20問'], [0, '全部']].map(([v, t]) => `<button class="${sel.n === v ? 'on' : ''}" onclick="drillScreen({n:${v}})">${t}</button>`).join('');
  const avail = drillFiltered().length, n = sel.n ? Math.min(sel.n, avail) : avail;
  const dd = S.drillDay?.d === today() ? S.drillDay.pts : 0;
  render(`
    <div class="card train-banner"><div class="big" style="color:var(--accent)">ドリルの部屋</div><p>全部の問題を、好きなだけ</p></div>
    <div class="card grow scroll drill-room">
      <div class="drill-label">範囲</div>
      <div class="drill-chs">${chBtn('', '全', '全範囲')}${D.units.map(x => chBtn(x.id, x.no, x.name)).join('')}</div>
      ${secs}
      <div class="drill-label">出し方</div><div class="seg drill-seg">${fl}</div>
      <div class="drill-label">問題数</div><div class="seg drill-seg">${nb}</div>
      ${drillProgress()}
      ${say('肉山先生', `ここは自由練習の部屋だ。たしかめ・単元テスト・模擬テスト・追加問題が全部入っている。節クリアやお話には関係ないから、気楽にいこう。正解1問で${PTS.drill}pt（1日${DRILL_DAY_MAX}ptまで。今日 ${dd}pt）。`)}
    </div>
    <div class="btn-row"><button class="btn sub-btn" onclick="home()">ホームに戻る</button><button class="btn" onclick="startDrill()" ${n ? '' : 'disabled'}>${n ? `始める（${n}問）` : '問題がありません'}</button></div>`);
}
function startDrill(ids) {
  let list, sel = { ...drillSel };
  if (ids?.length) { list = shuffle([...new Set(ids)].map(id => D.q[id])); sel.retry = true; }
  else {
    // まだ解いていない問題 → 前回まちがい → 前回正解 の順に優先（同じ中はランダム）
    const rank = q => { const s = S.questionStats[q.id]; return !s?.attempts ? 0 : s.lastCorrect === false ? 1 : 2; };
    list = shuffle(drillFiltered()).sort((a, b) => rank(a) - rank(b));
    if (drillSel.n) list = list.slice(0, drillSel.n);
    list = shuffle(list);
  }
  if (!list.length) return showMessage('この条件の問題はありません。');
  lrn = null;
  run = { mode: 'drill', sel, items: list.map(item), idx: 0, correct: 0, mistakes: [], before: allScores() };
  showQ();
}
const mockRounds = () => Object.keys(D.mock).map(Number).filter(r => D.mock[r].length).sort();
function startMock(r = 0) {
  let list;
  if (r) list = [...D.mock[r]].sort((a, b) => a.unit.localeCompare(b.unit));   // 本番と同じく章の順
  else {
    // ミックス：章ごとの本番の割合で、模擬・テスト問題から選ぶ（足りなければ4択も使う）
    const share = { ch1: 9, ch2: 8, ch3: 7, ch4: 11, ch5: 8, ch6: 7 };
    const mockAll = Object.values(D.mock).flat();
    list = [];
    for (const u of D.units.filter(u => u.ready)) {
      const per = share[u.id] ?? Math.ceil(MOCK.count / 6);
      const pool = shuffle([...mockAll.filter(q => q.unit === u.id), ...u.test]);
      list.push(...pool.slice(0, per), ...shuffle(u.sections.flatMap(s => s.questions)).slice(0, Math.max(0, per - pool.length)));
    }
    list = shuffle(list).slice(0, MOCK.count);
  }
  run = { mode: 'mock', round: r, items: list.map(item), idx: 0, answers: [], before: allScores(), endAt: Date.now() + MOCK.minutes * 60000 };
  showQ(); tick();
}
let timerId = null;
function tick() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    if (run?.mode !== 'mock') return clearInterval(timerId);
    const left = Math.max(0, run.endAt - Date.now()), el = document.getElementById('timer');
    if (el) { el.textContent = `残り ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`; el.classList.toggle('low', left < 300000); }
    if (!left) { clearInterval(timerId); showMessage('時間です。採点します。').then(examResult); }
  }, 1000);
}
const modeName = () => ({ drill: `ドリル ${drillLabel(run.sel)}`, check: `たしかめ ${run.sec}`, review: 'にがて復習', test: `第${unitOf(run.unit)?.no}章 単元テスト`, mock: run.round ? `模擬テスト 第${run.round}回` : '模擬テスト ミックス', okawari: 'おかわり復習' })[run.training ? 'okawari' : run.mode];

function showQ(shake) {
  const t = run.training, it = t ? t.items[t.idx] : run.items[run.idx], q = it.q;
  const n = t ? t.items.length : run.items.length, k = (t ? t.idx : run.idx) + 1;
  const ans = it.chosen != null && !examMode(run.mode);
  const exam = examMode(run.mode);
  const tag = `${unitOf(q.unit)?.name ?? ''} ${q.sec ?? ''}`;
  const choices = it.order.map((ci, pos) => {
    const c = q.choices[ci];
    const cls = ans ? (c.id === q.answer ? 'correct' : c.id === it.chosen ? 'wrong' : '') : exam && it.chosen === c.id ? 'sel' : '';
    return `<button class="choice ${cls}" ${ans ? 'disabled' : ''} onclick="answerQ('${c.id}')"><span class="key">${KEYS[pos]}</span><span>${esc(c.text)}</span></button>`;
  }).join('');
  const prog = t ? `<div class="train-progress">${t.items.map((_, i) => `<i class="${i < t.results.length ? (t.results[i] ? 'ok' : 'ng') : i === t.idx ? 'now' : ''}"></i>`).join('')}</div>` : '';
  const btn = exam ? `<div class="btn-row">${run.idx ? '<button class="btn sub-btn" onclick="moveQ(-1)">◀ 前の問題</button>' : ''}<button class="btn" ${it.chosen ? '' : 'disabled'} onclick="moveQ(1)">${run.idx + 1 < n ? '次の問題 ▶' : '採点する ▶'}</button></div>`
    : ans ? `<button class="btn" onclick="nextQ()">${it.btn}</button>` : '';
  inPlay = true;
  render(`
    ${withMeter(run.mode) || t ? `<div class="card" id="meter">${meterHtml(shake, ans && !exam ? (it.chosen === q.answer ? 'ok' : 'ng') : null)}</div>` : ''}${prog}
    <div class="qpane-wrap"><div class="qpane">
      <div class="card qcard">
        <div class="qmeta"><span>${modeName()}　第 ${k} 問 / ${n}</span><span class="tag">${esc(tag)}</span>${run.mode === 'drill' ? `<span class="tag">${DRILL_KIND[q.kind] ?? ''}</span>` : ''}${it.prev ? '<span class="tag karte">前回×</span>' : ''}${run.mode === 'mock' ? '<span class="timer" id="timer"></span>' : ''}</div>
        <div class="question">${qtext(q.question)}</div>
      </div>
      ${ans ? it.feedback : ''}
      ${exam || q.choices.length > 4 ? `<div class="choices test-choices">${choices}</div>` : ''}
    </div><span class="more-hint">▼ 続きがあります</span></div>
    ${!exam && q.choices.length <= 4 && !ans ? `<div class="choices">${choices}</div>` : ''}
    ${btn}`);
  if (ans) requestAnimationFrame(() => { const p = $view.querySelector('.qpane'), fb = p?.querySelector('.feedback'); if (p && fb) p.scrollTop = fb.offsetTop - p.offsetTop - 8; });
}
function recordAnswer(q, chosen, ok) {
  const st = stat(q.id), wasWrong = st.lastCorrect === false;
  st.attempts++; if (ok) st.correct++; st.lastCorrect = ok; st.lastChoice = chosen; st.lastAt = today();
  return wasWrong;
}
function answerQ(id) {
  const t = run.training, it = t ? t.items[t.idx] : run.items[run.idx], q = it.q;
  if (examMode(run.mode)) {   // テストは選ぶだけ（あとで採点）。見ていた位置はそのまま
    it.chosen = id;
    const top = $view.querySelector('.qpane')?.scrollTop ?? 0;
    showQ();
    const p = $view.querySelector('.qpane'); if (p) p.scrollTop = top;
    return;
  }
  if (it.chosen != null) return;
  it.chosen = id;
  const ok = id === q.answer, wasWrong = recordAnswer(q, id, ok);
  const max = CFG.meterMax, m = S.meter;
  let gain = 0, decayed = false;
  // まちがいは見えないカウンター（S.meter）にたまり、いっぱいになると自動で「おかわり復習」
  const meterOn = withMeter(run.mode);   // ドリルは鍋メーター（おかわり復習）を動かさない
  if (t) { t.results.push(ok); }
  else if (!meterOn) { if (ok) run.correct++; else run.mistakes.push(q.id); }
  else if (ok) { run.correct++; if (++m.streak >= 3) { m.streak = 0; if (m.value > 0) { m.value--; decayed = true; } } }
  else { run.mistakes.push(q.id); m.streak = 0; gain = wasWrong ? 2 : 1; m.value = Math.min(max, m.value + gain); }
  const before = S.gacha.pts;
  if (ok && run.mode === 'drill') {
    const dd = S.drillDay?.d === today() ? S.drillDay : (S.drillDay = { d: today(), pts: 0 });
    if (dd.pts < DRILL_DAY_MAX) { dd.pts += PTS.drill; addPts(PTS.drill); }
  } else if (ok) addPts(PTS.correct);
  const ready = before < D.dish.potGoal && S.gacha.pts >= D.dish.potGoal;
  save();
  const cc = q.choices.find(c => c.id === q.answer), ch = q.choices.find(c => c.id === id);
  const full = !t && meterOn && m.value >= max;
  const gainPt = run.mode === 'drill' ? (S.gacha.pts > before ? PTS.drill : 0) : PTS.correct;
  it.feedback = `<div class="feedback ${ok ? 'ok' : 'ng'}">
    <h3>${ok ? `⭕ 正解${gainPt ? ` <span class="pt-gain">+${gainPt}pt</span>` : ''}` : '❌ 不正解'}</h3>
    ${ok ? say('肉山先生', esc(pick(SHIMA_OK) + cc.text + '。' + cc.explanation) + (ready ? '<br>🍲 鍋が煮えたぞ！ あとで食材ガチャを引こう。' : ''))
      : `<b>あなたの答え：</b>${esc(ch.explanation)}<br><b>正解（${esc(cc.text)}）：</b>${esc(cc.explanation)}${say('肉山先生', esc(full ? 'まちがいがたまってきた。次は自動で「おかわり復習」をはさむぞ。' : wasWrong ? '前にもまちがえた問題だ。ここは、しっかり覚えよう。' : pick(SHIMA_NG)))}`}
    ${q.point ? say('ポイント', esc(q.point)).replace('class="who "', 'class="who point"') : ''}
  </div>`;
  const last = t ? t.idx + 1 >= t.items.length : run.idx + 1 >= run.items.length;
  it.btn = full ? 'おかわり復習へ ▶' : t ? (last ? '判定 ▶' : '次へ ▶') : last ? '結果を見る ▶' : '次の問題 ▶';
  if (!ok) lastMeterShown = Math.max(0, m.value - gain);
  showQ(!ok);
}
function nextQ() {
  if (run.training) {
    const t = run.training;
    if (t.idx + 1 < t.items.length) { t.idx++; return showQ(); }
    return okawariEnd();
  }
  if (withMeter(run.mode) && S.meter.value >= CFG.meterMax) return okawariIntro();
  run.idx++;
  if (run.idx < run.items.length) showQ(); else practiceResult();
}
function moveQ(d) {
  run.idx += d;
  if (run.idx >= run.items.length) { run.idx = run.items.length - 1; return confirmGrade(); }
  showQ();
}
async function confirmGrade() {
  if (!await askConfirm('採点しますか？（前の問題に戻って見直すこともできます）', '採点する', false, '見直す')) return;
  examResult();
}
async function quitPlay() {
  if (document.querySelector('.modal')) return;
  if (lrn && !run) { lrn = null; return home(); }
  const msg = run?.mode === 'mock' || run?.mode === 'test' ? 'テストをやめてホームに戻りますか？（このテストの結果は残りません）' : 'やめてホームに戻りますか？（ここまでに解いた分は残ります）';
  if (!await askConfirm(msg, 'ホームに戻る', false, '続ける')) return;
  clearInterval(timerId); save(); run = null; lrn = null; home();
}

// ---------- おかわり特訓（ゲージ満タンで復習） ----------
function okawariIntro() {
  document.body.classList.add('training');
  if (!run.training) {
    S.records.okawari++; save();
    const unit = run.unit;
    let base = [...new Set(run.mistakes)].map(id => D.q[id]);
    const past = weakList().filter(q => !unit || q.unit === unit);
    base = shuffle([...new Set([...base, ...past])]);
    const same = shuffle(Object.values(D.q).filter(q => q.kind === 'check' && (!unit || q.unit === unit)));
    for (const q of same) if (base.length < 5 && !base.includes(q)) base.push(q);
    run.training = { loop: 1, items: base.slice(0, 5).map(item), idx: 0, results: [] };
  }
  const t = run.training;
  inPlay = true;
  // 自動で始まる（数秒で問題へ。ボタンを押せばすぐ始まる）
  render(`
    <div class="card train-banner"><div class="big">おかわり復習</div><p>${t.loop === 1 ? 'まちがえた問題を、もう一杯！（自動で始まります）' : `${t.loop}杯目`}</p></div>
    <div class="card grow fit">
      ${t.loop === 1 ? `${say('肉山先生', 'まちがいがたまってきたな。ここで、まちがえた問題をおかわりしよう。')}
        ${say('コトネ', 'うう…わたし、やっぱりダメかも…')}
        ${say('肉山先生', 'ダメじゃない。まちがえた問題がわかったんだから、むしろチャンスだ。')}
        ${say('肉山先生', `5問中4問正解でクリア。クリアすると ${PTS.okawari}pt もらえるぞ。いただきます！`)}`
      : t.loop >= 3 ? say('肉山先生', 'これで最後の一杯だ。結果がどうでも、今日はここまで。') : say('肉山先生', 'もう一杯いこう。さっきの解説を思い出して。')}
    </div>
    <button class="btn review-btn auto-go" onclick="clearTimeout(autoGo);showQ()">すぐ始める</button>`);
  clearTimeout(autoGo); autoGo = setTimeout(() => { if (run?.training && document.querySelector('.auto-go')) showQ(); }, t.loop === 1 ? 4000 : 2000);
}
let autoGo = null;
function okawariEnd() {
  const t = run.training, score = t.results.filter(Boolean).length, passed = score >= 4, forced = !passed && t.loop >= 3;
  if (!passed && !forced) {
    t.loop++; t.items = shuffle(t.items.map(x => x.q)).map(item); t.idx = 0; t.results = [];
    render(`<div class="card train-banner grow" style="justify-content:center"><div class="big">${score} / 5</div><p>もう一杯！</p></div>`);
    return setTimeout(okawariIntro, 1200);
  }
  S.meter.value = 0; S.meter.streak = 0; lastMeterShown = 0; S.records.okawariClear++;
  addPts(forced ? PTS.okawariForced : PTS.okawari, 'おかわり復習'); save();
  render(`
    <div class="card train-banner"><div class="big">ごちそうさま！</div><p>${score} / 5 正解${forced ? '（今日はここまで）' : ''}　🍲 +${forced ? PTS.okawariForced : PTS.okawari}pt</p></div>
    <div class="card grow fit">
      ${say('肉山先生', forced ? '今日はここまで。よく休むのも勉強のうちだ。' : 'おかわり完食！ ごほうびのポイントで、鍋がまた煮えてきたぞ。')}
      ${say('コトネ', 'まちがえた問題、ちょっと覚えられたかも！')}
      ${say('肉山先生', 'まちがえた問題はレシピノートに残っている。あとで見直そう。')}
    </div>
    <div class="card">${meterHtml()}</div>
    <button class="btn" onclick="run.training=null;document.body.classList.remove('training');nextQ()">続きに戻る</button>`);
}

// ---------- 結果 ----------
function practiceResult() {
  document.body.classList.remove('training');
  const n = run.items.length, c = run.correct, pct = Math.round(c / n * 100);
  let head = '', line = '';
  if (run.mode === 'check') {
    const st = secState(run.sec), wasClear = secCleared(run.sec);
    st.best = Math.max(st.best ?? 0, pct);
    const nowClear = secCleared(run.sec);
    if (nowClear && !wasClear) addPts(PTS.secClear, '節クリア');
    head = nowClear ? `<span class="pass-mark">節クリア</span>` : `<span class="pass-mark ng">あと少し（${PASS.check}%でクリア）</span>`;
    line = nowClear && !wasClear ? '節クリアだ！ この調子で次の節へ進もう。' : nowClear ? 'しっかり身についているな。' : 'まちがえた問題の解説を読んで、もう一度挑戦しよう。';
  } else if (run.mode === 'drill') line = c === n ? '全問正解！ 完璧な下ごしらえだ。' : pct >= 80 ? 'よく身についているな。まちがえた問題はノートに残っているぞ。' : 'くり返すほど、覚えられる。まちがえた問題だけ解き直すのもいいぞ。';
  else line = c === n ? '全問正解！ にがてを克服したな。' : 'くり返すほど、覚えられる。';
  const freshStory = storySync(); save();
  const u = run.unit ? unitOf(run.unit) : null;
  render(`
    <div class="card center"><div class="muted">${modeName()} の結果</div><div class="score">${c} / ${n}（${pct}%）</div>${head}${run.pts ? `<div class="pt-sum">🍲 獲得 +${run.pts}pt</div>` : ''}</div>
    ${run.mode === 'drill' ? `<div class="card grow scroll drill-res">${drillProgress(run.sel)}${run.mistakes.length ? `<div class="drill-label">まちがえた問題（${run.mistakes.length}）</div>${[...new Set(run.mistakes)].map(id => { const q = D.q[id], cc = q.choices.find(x => x.id === q.answer); return `<div class="drill-miss"><span class="nl-q">${qtext(q.question)}</span><span class="dm-a">答え：${esc(cc.text)}</span></div>`; }).join('')}` : ''}</div>` : `<div class="card grow hex-card">${hexagon(allScores(), run.before)}<div class="center muted">点線＝始める前</div></div>`}
    <div class="card fit" style="max-height:22dvh">${say('肉山先生', line)}${freshStory ? say('コトネ', '新しいお話が開いたみたい！') : ''}${u && unitSecsCleared(u) && !testPassed(u.id) ? say('肉山先生', `第${u.no}章の節を全部クリアした。単元テストに挑戦できるぞ！`) : ''}</div>
    ${run.mode === 'drill' ? `<div class="btn-row"><button class="btn sub-btn" onclick="drillScreen()">ドリルの部屋へ</button>${run.mistakes.length ? `<button class="btn sub-btn" onclick="startDrill(run.mistakes)">まちがいを解き直す</button>` : ''}</div>` : ''}
    <div class="btn-row">${run.mode === 'check' ? `<button class="btn sub-btn" onclick="startCheck('${run.sec}')">もう一度</button>` : ''}<button class="btn" onclick="home()">ホームに戻る</button></div>`);
}
function examResult() {
  clearInterval(timerId);
  document.body.classList.remove('training');
  const items = run.items;
  let c = 0;
  for (const it of items) { const ok = it.chosen === it.q.answer; if (ok) c++; if (it.chosen) recordAnswer(it.q, it.chosen, ok); }
  const n = items.length, pct = Math.round(c / n * 100), mock = run.mode === 'mock', pass = pct >= (mock ? PASS.mock : PASS.test);
  const firstPass = pass && !(mock ? S.mock.passed : S.test[run.unit]?.passed);
  if (mock) { S.mock.count++; S.mock.best = Math.max(S.mock.best ?? 0, pct); S.mock.passed ||= pass;
    const R = S.mock.rounds[run.round ?? 0] ??= { best: null, count: 0 }; R.count++; R.best = Math.max(R.best ?? 0, pct); }
  else { const t = S.test[run.unit] ??= { best: 0, passed: false, count: 0 }; t.count++; t.best = Math.max(t.best, pct); t.passed ||= pass; }
  run.pts = 0;
  addPts(c * PTS.examCorrect + (mock ? PTS.mockTry : 0) + (firstPass ? (mock ? PTS.mockPass : PTS.testPass) : 0), firstPass ? '初合格ボーナスつき' : '');
  const fresh = storySync(); save();
  run.graded = { c, n, pct, pass };
  examReview();
  if (fresh) setTimeout(() => showMessage('新しいお話が開きました！ ホームの「物語」から読めます。'), 400);
}
function examReview() {
  const { c, n, pct, pass } = run.graded, mock = run.mode === 'mock';
  // 分野ごとの正答率
  const groups = {};
  for (const it of run.items) { const key = mock ? it.q.unit : it.q.sec; (groups[key] ??= [0, 0])[1]++; if (it.chosen === it.q.answer) groups[key][0]++; }
  const bars = Object.entries(groups).sort(([a], [b]) => a.localeCompare(b)).map(([k, [a, b]]) => `<div class="note-stat"><span class="ns-name">${esc(mock ? unitOf(k).name : `${k} ${secOf(k)?.name ?? ''}`)}</span><span class="ns-bar"><i style="width:${a / b * 100}%"></i></span><span class="ns-num">${a}/${b}</span></div>`).join('');
  const wrong = run.items.map((it, i) => ({ it, i })).filter(x => x.it.chosen !== x.it.q.answer);
  render(`
    <div class="card center"><div class="muted">${modeName()} の結果</div><div class="score">${c} / ${n}（${pct}%）</div>
      <span class="pass-mark ${pass ? '' : 'ng'}">${pass ? '合格！' : `不合格（${mock ? PASS.mock : PASS.test}%で合格）`}</span>${run.pts ? `<div class="pt-sum">🍲 獲得 +${run.pts}pt</div>` : ''}</div>
    <div class="card sec-bars">${bars}</div>
    <div class="card">${say('肉山先生', pass ? (mock ? '合格ラインをこえた！ 本番もこの調子だ。' : '単元テスト合格！ 次の章へ進もう。') : '下の「まちがえた問題」で解説を確かめよう。にがてな節は、たしかめをもう一度。')}</div>
    <div class="res-list">${wrong.length ? wrong.map(({ it, i }) => `<button class="note-row" onclick="examDetail(${i})"><span class="nl-mark ng">×</span><span class="nl-q">${qtext(it.q.question)}</span></button>`).join('') : '<p class="center muted">まちがえた問題はありません。</p>'}</div>
    <button class="btn" onclick="run=null;home()">ホームに戻る</button>`);
}
function examDetail(i) {
  const it = run.items[i], q = it.q, cc = q.choices.find(c => c.id === q.answer), ch = q.choices.find(c => c.id === it.chosen);
  render(`<div class="qpane-wrap"><div class="qpane">
    <div class="card qcard"><div class="qmeta"><span class="tag">${esc(q.sec)}</span></div><div class="question">${qtext(q.question)}</div></div>
    <div class="choices test-choices">${it.order.map((ci, pos) => { const x = q.choices[ci]; return `<div class="choice small ${x.id === q.answer ? 'correct' : x.id === it.chosen ? 'wrong' : ''}"><span class="key">${KEYS[pos]}</span><span>${esc(x.text)}</span></div>`; }).join('')}</div>
    <div class="feedback ng">${ch ? `<b>あなたの答え：</b>${esc(ch.explanation)}<br>` : '<b>未回答</b><br>'}<b>正解（${esc(cc.text)}）：</b>${esc(cc.explanation)}</div>
    </div><span class="more-hint">▼ 続きがあります</span></div>
    <button class="btn" onclick="examReview()">結果に戻る</button>`);
}

// ---------- 食材ガチャ・キッチン（合成）・図鑑 ----------
// ポイントで食材ガチャを引く → 食材を合わせて料理を作る（レアな料理ほど材料が多く、めずらしい食材が要る）
const rankName2 = r => D.dish.rankNames[r];
const foodRank = r => D.dish.foodRankNames[r];
let FOOD = null;
const food = id => (FOOD ??= Object.fromEntries(D.food.foods.map(f => [f.id, f])))[id];
const dishOf = id => D.dish.dishes.find(d => d.id === id);
const dishPic = d => { const src = castImg(d.img); return src ? `<img class="fd-img" src="${src}" alt="">` : d.emoji; };  // 絵がまだなければ絵文字
const foodIcon = (id, cls = '') => { const src = castImg(id); return src ? `<img class="fd-img ${cls}" src="${src}" alt="${esc(food(id).name)}">` : `<span class="fd-img ph ${cls}">🥕</span>`; };
const groupName = g => g == null ? '' : D.food.groups[g];
function needOf(d) { const n = {}; for (const m of d.mat) n[m] = (n[m] ?? 0) + 1; return n; }
function hasMat(id, k) { return id.startsWith('d') ? (S.gacha.got[id] ?? 0) >= 1 : (S.gacha.inv[id] ?? 0) >= k; }
const canCook = d => Object.entries(needOf(d)).every(([id, k]) => hasMat(id, k));
const cookables = () => D.dish.dishes.filter(canCook);
function rollFood(minR = 1) {
  const rates = Object.entries(D.dish.foodRates).filter(([r]) => +r >= minR), total = rates.reduce((a, [, w]) => a + w, 0);
  let x = Math.random() * total, r = +rates[0][0];
  for (const [k, w] of rates) { if ((x -= w) < 0) { r = +k; break; } }
  return pick(D.food.foods.filter(f => f.r === r));
}
function leaveTraining() { document.body.classList.remove('training'); run = null; lrn = null; }
function gachaScreen() {
  leaveTraining();
  const g = S.gacha, c1 = D.dish.cost, c10 = D.dish.cost10, goal = D.dish.potGoal, nc = cookables().length;
  const rates = Object.entries(D.dish.foodRates).reverse().map(([r, w]) => `<span>${stars(+r)} ${w}%</span>`).join('');
  render(`
    <div class="card gacha-head"><b>🥕 食材ガチャ</b><span class="gacha-pts">${g.pts}<small>pt</small></span></div>
    <div class="card grow gacha-stage">
      <div class="gacha-pot">${potHtml(g.pts, goal)}</div>
      ${say('肉山先生', g.pts >= c1 ? `${c1}ptで食材が1つ、${c10}ptなら10こまとめて（★3以上が1つは入る）。集めた食材を合わせると、料理が作れるぞ。` : `あと ${c1 - g.pts}pt で食材ガチャが引ける。問題に正解したり、節をクリアしたり、おかわり復習をがんばると、ポイントがたまるぞ。`)}
      <div class="gacha-rates">出現率　${rates}</div>
    </div>
    <div class="btn-row"><button class="btn" onclick="pullGacha(1)" ${g.pts >= c1 ? '' : 'disabled'}>1回（${c1}pt）</button><button class="btn" onclick="pullGacha(10)" ${g.pts >= c10 ? '' : 'disabled'}>10連（${c10}pt）</button></div>
    <div class="btn-row"><button class="btn sub-btn" onclick="kitchenScreen()">🍳 キッチン${nc ? `<i class="new-dot">${nc}</i>` : ''}</button><button class="btn sub-btn" onclick="zukanScreen()">📖 図鑑</button><button class="btn sub-btn" onclick="home()">ホーム</button></div>`);
}
function pullGacha(n) {
  const g = S.gacha, cost = n === 10 ? D.dish.cost10 : D.dish.cost;
  if (g.pts < cost) return;
  g.pts -= cost; g.pulls += n;
  const list = Array.from({ length: n }, () => rollFood());
  if (n === 10 && !list.some(f => f.r >= 3)) list[9] = rollFood(3);  // 10連は★3以上を1つ保証
  const res = list.map(f => { const isNew = !g.seen[f.id]; g.seen[f.id] = true; g.inv[f.id] = (g.inv[f.id] ?? 0) + 1; return { f, isNew }; });
  save();
  const best = list.reduce((a, f) => f.r > a.r ? f : a, list[0]);
  potShow(best.r, best.r >= 4, foodIcon(best.id), () => foodReveal(res));
}
// ガチャ・料理の演出：①鍋がガタガタ → ②ふたが飛んで光があふれる（光の色＝レア度のヒント）→ ③影がせり上がる → ④ピカッと光って結果へ。画面タップで飛ばせる
const RAY = { 1: '#ffe9a8', 2: '#8fdc8a', 3: '#7fb8ff', 4: '#d39bff', 5: '#ffd23f' };
function potShow(r, gold, pic, done) {
  const fast = document.body.classList.contains('no-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const words = ['ぐつぐつ…', gold ? '✨ 金色の光だ…！' : r >= 3 ? 'まぶしい光が…！' : castImg('PT05') ? 'ふたが開いた！' : 'ふたが飛んだ！', gold ? 'こ、これは…！' : 'なにか出てきた…！'];
  render(`<div class="card grow gacha-stage show" style="--ray:${RAY[r] ?? RAY[1]}" onclick="potSkip()">
    <div class="gacha-pot show-pot"><div class="burst"></div>${castImg('PT04') ? `<div class="pot st5 img-pot"><img class="pot-img" src="${castImg('PT04')}" alt=""></div>` : potHtml(1, 1, false, true)}<div class="rise">${pic}</div></div>
    <p class="center gacha-wait">${words[0]}</p><p class="center muted skip-hint">タップでとばす</p><div class="flash"></div></div>`);
  const st = document.querySelector('.gacha-stage'), msg = st.querySelector('.gacha-wait');
  potCancel?.();  // 前の演出が残っていたら止める
  let ended = false;
  const T = [];
  potCancel = () => { ended = true; T.forEach(clearTimeout); };
  const at = (ms, fn) => T.push(setTimeout(fn, fast ? ms / 4 : ms));
  const finish = () => { if (ended) return; ended = true; T.forEach(clearTimeout); potEnd = null; done(); };
  potEnd = finish;
  st.classList.add('ph1');  // 絵の鍋なら ph2 で ぐつぐつ(PT04) → できあがり(PT05、ふたが開いて光る) に替える
  at(1600, () => { st.classList.replace('ph1', 'ph2'); if (gold) st.classList.add('gold'); const im = st.querySelector('.img-pot img'); if (im) im.src = castImg('PT05'); msg.textContent = words[1]; });
  at(gold ? 3600 : 3000, () => { st.classList.add('ph3'); msg.textContent = words[2]; });
  at(gold ? 5400 : 4400, () => st.classList.add('ph4'));
  at(gold ? 5800 : 4800, finish);
}
let potEnd = null, potCancel = null;
function potSkip() { potEnd?.(); }
function foodCard(f, big) {
  return `<div class="dish-card food-card r${f.r} ${big ? 'big' : ''}"><div class="dish-rank">${stars(f.r)}<span>${foodRank(f.r)}</span></div>
    <div class="fd-big">${foodIcon(f.id)}</div><div class="dish-name">${esc(f.name)}</div>
    ${f.group != null ? `<div class="dish-country">${esc(groupName(f.group))}</div>` : ''}
    <dl class="fd-info"><dt>主な栄養素</dt><dd>${esc(f.nut)}</dd>${f.season ? `<dt>旬</dt><dd>${esc(f.season)}</dd>` : ''}</dl>
    <p class="dish-desc">💡 ${esc(f.tip)}</p></div>`;
}
let lastPull = null;
function foodReveal(res) {
  lastPull = res ?? lastPull; res = lastPull;
  const g = S.gacha, nc = cookables().length;
  const again = n => g.pts >= (n === 10 ? D.dish.cost10 : D.dish.cost);
  const body = res.length === 1
    ? `<div class="card center reveal-head">${res[0].isNew ? '<span class="new-badge">NEW!</span> 食材図鑑に登録しました' : `${esc(res[0].f.name)}（手持ち ${g.inv[res[0].f.id]}こ）`}</div>
       <div class="card grow reveal-card fit">${foodCard(res[0].f, true)}</div>`
    : `<div class="card center reveal-head">10連の結果　<span class="new-badge">NEW!</span> ${res.filter(x => x.isNew).length}種</div>
       <div class="card grow pull10">${res.map(({ f, isNew }) => `<button class="zk-cell fd-cell r${f.r}" onclick="foodDetail('${f.id}','reveal')">${foodIcon(f.id)}<span class="zk-name">${esc(f.name)}</span>${isNew ? '<b class="nb">NEW</b>' : ''}</button>`).join('')}<p class="muted center" style="grid-column:1/-1;margin:0">タップすると栄養のひとことが見られます</p></div>`;
  render(`${body}
    <div class="card">${say('肉山先生', nc ? `いま作れる料理が ${nc}品あるぞ。キッチンへ行こう！` : pick(['食材を知ることは、料理を知ること。栄養もいっしょにおぼえよう。', 'いい食材だ。どの料理に使えるかな？', 'めずらしい食材ほど、ごちそうに化けるぞ。']))}</div>
    <div class="btn-row"><button class="btn sub-btn" onclick="kitchenScreen()">🍳 キッチン${nc ? `<i class="new-dot">${nc}</i>` : ''}</button>${again(res.length) ? `<button class="btn" onclick="pullGacha(${res.length})">もう${res.length === 10 ? '10連' : '1回'}</button>` : '<button class="btn" onclick="gachaScreen()">ガチャに戻る</button>'}</div>`);
  if (res.some(x => x.f.r >= 3)) document.querySelector('.reveal-card,.pull10')?.classList.add('shine');
}
// キッチン：作りたい料理の材料をそろえて「つくる」
let kit = { only: false };
function matSlot(id, k) {
  if (id.startsWith('d')) { const d = dishOf(id), ok = hasMat(id, 1);
    return `<span class="slot dish ${ok ? 'ok' : 'miss'}" title="${esc(d.name)}"><span class="slot-emoji">${ok ? dishPic(d) : '🍽️'}</span><small>${esc(d.name)}</small></span>`; }
  const f = food(id), seen = S.gacha.seen[id], have = S.gacha.inv[id] ?? 0;
  if (!seen) return `<span class="slot unknown"><span class="slot-q">？</span><small>${stars(f.r)}</small></span>`;
  return `<span class="slot ${have >= k ? 'ok' : 'miss'}">${foodIcon(id)}<small>${esc(f.name)}${k > 1 ? `×${k}` : ''}</small><i>${have}/${k}</i></span>`;
}
function kitchenScreen(patch) {
  leaveTraining(); Object.assign(kit, patch ?? {});
  const g = S.gacha, list = D.dish.dishes.map(d => ({ d, ok: canCook(d), made: g.got[d.id] ?? 0 }))
    .filter(x => !kit.only || x.ok).sort((a, b) => b.ok - a.ok || a.d.r - b.d.r || a.d.id.localeCompare(b.d.id));
  const rows = list.map(({ d, ok, made }) => `<div class="kit-row r${d.r} ${ok ? 'can' : ''}">
      <div class="kit-head"><span class="kit-emoji">${made ? dishPic(d) : '？'}</span><b>${esc(d.name)}</b><span class="kit-r">${stars(d.r)}</span>${made ? `<span class="muted">${made}回</span>` : ''}
      ${ok ? `<button class="btn kit-btn" onclick="cook('${d.id}')">つくる</button>` : ''}</div>
      <div class="kit-mat">${Object.entries(needOf(d)).map(([id, k]) => matSlot(id, k)).join('')}</div></div>`).join('');
  render(`
    <div class="card gacha-head"><b>🍳 キッチン</b><span class="muted">作れる料理 ${cookables().length}品</span></div>
    <div class="seg tabs"><button class="tab ${kit.only ? '' : 'on'}" onclick="kitchenScreen({only:false})">すべて</button><button class="tab ${kit.only ? 'on' : ''}" onclick="kitchenScreen({only:true})">作れる料理だけ</button></div>
    <div class="card grow kit-list scroll">${rows || '<p class="muted center">まだ作れる料理がありません。食材ガチャで材料を集めよう。</p>'}
      <p class="muted kit-note">？は、まだ出会っていない食材（★はレア度）。🍽️は、先に作っておく料理です。</p></div>
    <div class="btn-row"><button class="btn sub-btn" onclick="gachaScreen()">🥕 ガチャ</button><button class="btn sub-btn" onclick="zukanScreen()">📖 図鑑</button><button class="btn sub-btn" onclick="home()">ホーム</button></div>`);
}
function cook(id) {
  const g = S.gacha, d = dishOf(id);
  if (!canCook(d)) return;
  for (const [m, k] of Object.entries(needOf(d))) if (!m.startsWith('d')) g.inv[m] -= k;  // 料理（d〜）は「作ったことがある」だけでよい
  const isNew = !g.got[id];
  g.got[id] = (g.got[id] ?? 0) + 1; g.cooked = (g.cooked ?? 0) + 1;
  save();
  potShow(d.r, d.r >= 4, dishPic(d), () => dishReveal(d, isNew));
}
function dishCard(d, big) {
  return `<div class="dish-card r${d.r} ${big ? 'big' : ''}"><div class="dish-rank">${stars(d.r)}<span>${rankName2(d.r)}</span></div>
    <div class="dish-emoji">${dishPic(d)}</div><div class="dish-name">${esc(d.name)}</div><div class="dish-country">${d.flag} ${esc(d.country)}</div>
    <p class="dish-desc">${esc(d.desc)}</p>
    <div class="kit-mat center-mat">${d.mat.filter((m, i) => d.mat.indexOf(m) === i).map(m => m.startsWith('d') ? `<span class="slot dish ok"><span class="slot-emoji">${dishPic(dishOf(m))}</span><small>${esc(dishOf(m).name)}</small></span>` : `<span class="slot ok">${foodIcon(m)}<small>${esc(food(m).name)}</small></span>`).join('')}</div></div>`;
}
function dishReveal(d, isNew) {
  render(`
    <div class="card center reveal-head">${isNew ? '<span class="new-badge">NEW!</span> 料理図鑑に登録しました' : `${S.gacha.got[d.id]}回目の${esc(d.name)}`}</div>
    <div class="card grow reveal-card fit">${dishCard(d, true)}</div>
    <div class="card">${say('肉山先生', d.r >= 5 ? 'で、伝説の一皿だと…！ 先生も初めて見たぞ！' : d.r >= 4 ? 'ごちそうだ！ よくここまで食材を集めたな。' : pick(['うまそうだ！ 先生にもひと口…いや、なんでもない。', 'いい香りだ。世界には、まだまだおいしいものがあるぞ。', '食べることは、その国を知ること。おぼえておこう。']))}</div>
    <div class="btn-row"><button class="btn sub-btn" onclick="zukanScreen()">📖 図鑑</button><button class="btn" onclick="kitchenScreen()">キッチンに戻る</button></div>`);
  if (d.r >= 3) document.querySelector('.reveal-card')?.classList.add('shine');
}
// 図鑑：料理と食材
let zk = { tab: 'dish' };
function zukanScreen(patch) {
  leaveTraining(); Object.assign(zk, patch ?? {});
  const g = S.gacha;
  let head, cells;
  if (zk.tab === 'dish') {
    const all = D.dish.dishes, got = all.filter(d => g.got[d.id]).length;
    head = `<b>🍽️ 料理図鑑　${got} / ${all.length}</b><div class="zk-rates">${[5, 4, 3, 2, 1].map(r => { const l = all.filter(d => d.r === r); return `<span>${stars(r)} ${l.filter(d => g.got[d.id]).length}/${l.length}</span>`; }).join('')}</div>`;
    cells = [...all].sort((a, b) => b.r - a.r || a.id.localeCompare(b.id)).map(d => g.got[d.id]
      ? `<button class="zk-cell r${d.r}" onclick="dishDetail('${d.id}')"><span class="zk-emoji">${dishPic(d)}</span><span class="zk-name">${esc(d.name)}</span>${g.got[d.id] > 1 ? `<i>×${g.got[d.id]}</i>` : ''}</button>`
      : `<button class="zk-cell r${d.r} locked" onclick="kitchenScreen({only:false})"><span class="zk-emoji">？</span><span class="zk-name">${stars(d.r)}</span></button>`).join('');
  } else {
    const all = D.food.foods, seen = all.filter(f => g.seen[f.id]).length;
    head = `<b>🥕 食材図鑑　${seen} / ${all.length}</b><div class="zk-rates">${[4, 3, 2, 1].map(r => { const l = all.filter(f => f.r === r); return `<span>${stars(r)} ${l.filter(f => g.seen[f.id]).length}/${l.length}</span>`; }).join('')}</div>`;
    cells = all.map(f => g.seen[f.id]
      ? `<button class="zk-cell fd-cell r${f.r}" onclick="foodDetail('${f.id}','zukan')">${foodIcon(f.id)}<span class="zk-name">${esc(f.name)}</span><i>×${g.inv[f.id] ?? 0}</i></button>`
      : `<div class="zk-cell fd-cell r${f.r} locked"><span class="zk-emoji">？</span><span class="zk-name">${stars(f.r)}</span></div>`).join('');
  }
  render(`
    <div class="card">${head}<div class="muted">ガチャ ${g.pulls}回　料理 ${g.cooked ?? 0}回　手持ち ${g.pts}pt</div></div>
    <div class="seg tabs"><button class="tab ${zk.tab === 'dish' ? 'on' : ''}" onclick="zukanScreen({tab:'dish'})">🍽️ 料理</button><button class="tab ${zk.tab === 'food' ? 'on' : ''}" onclick="zukanScreen({tab:'food'})">🥕 食材</button></div>
    <div class="card grow zk-grid scroll">${cells}</div>
    <div class="btn-row"><button class="btn sub-btn" onclick="home()">ホーム</button><button class="btn sub-btn" onclick="kitchenScreen()">🍳 キッチン</button><button class="btn" onclick="gachaScreen()">🥕 ガチャ</button></div>`);
}
function foodDetail(id, back) {
  const f = food(id), uses = D.dish.dishes.filter(d => d.mat.includes(id));
  render(`<div class="card grow reveal-card fit">${foodCard(f, true)}
      <p class="center muted">手持ち ${S.gacha.inv[id] ?? 0}こ</p>
      <div class="fd-uses"><b>この食材を使う料理</b><div>${uses.map(d => `<span class="chip ${S.gacha.got[d.id] ? '' : 'muted'}">${S.gacha.got[d.id] ? dishPic(d) : '？'} ${esc(d.name)}</span>`).join('')}</div></div></div>
    <button class="btn" onclick="${back === 'reveal' ? 'foodReveal()' : "zukanScreen({tab:'food'})"}">${back === 'reveal' ? '結果に戻る' : '図鑑に戻る'}</button>`);
}
function dishDetail(id) {
  const d = dishOf(id);
  render(`<div class="card grow reveal-card fit">${dishCard(d, true)}<p class="center muted">${S.gacha.got[id]}回 作った</p></div>
    <button class="btn" onclick="zukanScreen({tab:'dish'})">図鑑に戻る</button>`);
}

// ---------- レシピノート（成績・にがて） ----------
const weakList = () => Object.values(D.q).filter(q => S.questionStats[q.id]?.lastCorrect === false);
let note = { tab: 'stats', page: 0 };
function noteScreen(patch) {
  Object.assign(note, patch ?? {});
  const tabs = [['stats', '成績'], ['weak', 'にがて']].map(([k, t]) => `<button class="${note.tab === k ? 'on' : ''}" onclick="noteScreen({tab:'${k}',page:0})">${t}</button>`).join('');
  let body;
  if (note.tab === 'stats') {
    const all = Object.values(S.questionStats), a = all.reduce((x, s) => x + s.attempts, 0), c = all.reduce((x, s) => x + s.correct, 0);
    body = `<div class="card"><div class="row">
        <div class="stat"><b>${clearedCount()}<small>/${Object.keys(D.secs).length}</small></b><span>節クリア</span></div>
        <div class="stat"><b>${a ? Math.round(c / a * 100) : '—'}<small>${a ? '%' : ''}</small></b><span>正答率</span></div>
        <div class="stat"><b>${S.mock.best ?? '—'}<small>${S.mock.best != null ? '%' : ''}</small></b><span>模擬テスト</span></div></div></div>
      <div class="card grow note-stats">${D.units.map(u => { const v = unitScore(u); return `<div class="note-stat"><span class="ns-name">${u.no} ${esc(u.name)}</span><span class="ns-bar"><i style="width:${v}%"></i></span><span class="ns-num">${v}点<small>${S.test[u.id]?.best != null ? `テスト${S.test[u.id].best}%` : u.ready ? '' : '準備中'}</small></span></div>`; }).join('')}</div>
      <button class="btn sub-btn" onclick="examDateScreen()">📅 試験日を設定${S.examDate ? `（${S.examDate}）` : ''}</button>`;
  } else {
    const list = weakList(), P = 6, pages = Math.max(1, Math.ceil(list.length / P));
    note.page = Math.min(note.page, pages - 1);
    const rows = list.slice(note.page * P, note.page * P + P).map(q => `<button class="note-row" onclick="noteDetail('${q.id}')"><span class="nl-mark ng">×</span><span class="nl-q">${qtext(q.question)}</span><span class="nl-rate">${esc(q.sec)}</span></button>`).join('') || '<div class="note-empty">前回まちがえた問題はありません。</div>';
    body = `<div class="card grow note-list">${rows}</div>
      <div class="pager"><button onclick="noteScreen({page:${note.page - 1}})" ${note.page ? '' : 'disabled'}>◀ 前へ</button><span>${note.page + 1} / ${pages}</span><button onclick="noteScreen({page:${note.page + 1}})" ${note.page + 1 < pages ? '' : 'disabled'}>次へ ▶</button></div>
      <button class="btn pre-btn" onclick="startReview()" ${list.length ? '' : 'disabled'}>🔁 にがてを復習（${Math.min(10, list.length)}問）</button>`;
  }
  render(`<div class="card note-head"><b>📓 レシピノート</b><div class="seg note-tabs">${tabs}</div></div>${body}<button class="btn" onclick="home()">ホームに戻る</button>`);
}
function noteDetail(qid) {
  const q = D.q[qid], s = S.questionStats[qid], cc = q.choices.find(c => c.id === q.answer);
  render(`<div class="qpane-wrap"><div class="qpane">
    <div class="card qcard"><div class="qmeta"><span class="tag">${esc(q.sec)}</span><span>正解 ${s?.correct ?? 0}/${s?.attempts ?? 0}回</span></div><div class="question">${qtext(q.question)}</div></div>
    <div class="choices ${q.choices.length > 4 ? 'test-choices' : ''}">${q.choices.map((c, i) => `<div class="choice small ${c.id === q.answer ? 'correct' : c.id === s?.lastChoice ? 'wrong' : ''}"><span class="key">${KEYS[i]}</span><span>${esc(c.text)}</span></div>`).join('')}</div>
    <div class="feedback ok">${say('肉山先生', esc(`答えは、${cc.text}。${cc.explanation}`))}${q.point ? say('ポイント', esc(q.point)).replace('class="who "', 'class="who point"') : ''}</div>
    </div><span class="more-hint">▼ 続きがあります</span></div>
    <button class="btn" onclick="noteScreen()">リストに戻る</button>`);
}
function examDateScreen() {
  const v = document.createElement('div');
  v.className = 'modal';
  v.innerHTML = `<div class="modal-box"><b>試験日を設定</b><p class="muted">ホームに「本番まであと○日」が出ます。</p>
    <input type="date" id="exam-date" value="${S.examDate ?? ''}" style="font-size:1.1em;padding:.4em">
    <div class="btn-row"><button class="btn sub-btn" data-r="clear">消す</button><button class="btn" data-r="ok">決定</button></div></div>`;
  v.addEventListener('click', e => { const r = e.target.dataset?.r; if (!r) return; S.examDate = r === 'ok' ? v.querySelector('#exam-date').value || null : null; save(); v.remove(); noteScreen(); });
  document.querySelector('.app').appendChild(v);
}

// ---------- タイトル・セーブデータ・メニュー・設定 ----------
const deco = (x, y, w, r, inner) => `<svg class="deco" aria-hidden="true" viewBox="0 0 100 100" style="left:${x}%;top:${y}%;width:${w}%;--r:${r}deg;animation-delay:${-(x + y) % 7 / 3}s"><g stroke="#5a3a1e" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
const TITLE_DECO = [
  deco(1, 4, 22, -14, '<path d="M50 8Q86 52 88 72Q88 92 50 92Q12 92 12 72Q14 52 50 8Z" fill="#fff"/><path d="M26 64H74V92Q50 96 26 92Z" fill="#2b2b33"/>'),
  deco(78, 3, 21, 18, '<path d="M30 30Q50 4 70 30L58 92Q50 98 42 92Z" fill="#ff9a3c"/><path d="M50 30V8M40 26 32 8M60 26 68 8" fill="none" stroke="#4caf50"/><path d="M40 50H52M44 66H56" fill="none"/>'),
  deco(0, 64, 22, 10, '<path d="M8 50Q30 20 66 34L90 20 84 50 90 80 66 66Q30 80 8 50Z" fill="#7fb7e6"/><circle cx="26" cy="46" r="4" fill="#2b2b33" stroke="none"/>'),
  deco(80, 62, 19, -8, '<circle cx="50" cy="58" r="34" fill="#e8483b"/><path d="M50 26Q52 12 60 8M50 26Q36 16 30 22Q40 30 50 26Z" fill="#4caf50"/>'),
  deco(36, 86, 26, 4, '<path d="M8 40H92Q90 76 64 84L66 94H34L36 84Q10 76 8 40Z" fill="#f5e6d3"/><path d="M12 40Q14 16 50 14Q86 16 88 40Z" fill="#fff"/>'),
].join('');
function titleScreen() {
  document.body.classList.remove('training'); document.body.classList.add('on-title');
  const last = lastSlot();
  render(`
    <div class="title-hero">
      <img class="title-cover" src="../images/cover.jpg" alt="コトネ！ 食生活アドバイザーへの道！">
      <div class="title-goal">3級　まなぶ → たしかめ → テスト → 合格！</div>
    </div>
    <div class="title-menu">
      <button class="btn" onclick="continueGame()" ${last ? '' : 'disabled'}>つづきから${last ? `（スロット${last}）` : ''}</button>
      <button class="btn sub-btn" onclick="slotScreen('new')">はじめから</button>
      <div class="btn-row"><button class="btn sub-btn" onclick="slotScreen('manage')">セーブデータ</button><button class="btn sub-btn" onclick="settingsScreen('title')">環境設定</button></div>
    </div>`);
}
const leaveTitle = () => document.body.classList.remove('on-title');
function continueGame() { const i = lastSlot(); if (!i) return; leaveTitle(); startSlot(i, readSlot(i)); }
function slotSummary(s) {
  const secs = Object.values(s.sec ?? {}).filter(x => (x.best ?? 0) >= PASS.check).length;
  const d = s.meta?.savedAt ? new Date(s.meta.savedAt) : null;
  return { secs, tests: Object.values(s.test ?? {}).filter(t => t.passed).length, when: d ? `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '—' };
}
function slotScreen(mode) {
  const heads = { new: 'どのスロットで始める？', load: 'どのデータで再開する？', copy: '今のデータをどこに保存する？', manage: 'セーブデータ' };
  const cards = Array.from({ length: SLOTS }, (_, k) => {
    const i = k + 1, s = readSlot(i), info = s ? slotSummary(s) : null;
    const body = info ? `<b>スロット${i}${i === slot ? '<span class="tag now">プレイ中</span>' : ''}</b><span>節クリア${info.secs}・単元テスト合格${info.tests}</span><span class="muted">最終保存 ${info.when}</span>` : `<b>スロット${i}</b><span class="muted">データなし</span>`;
    const tap = { new: `pickNew(${i})`, load: s ? `pickLoad(${i})` : '', copy: `pickCopy(${i})`, manage: s ? `pickLoad(${i})` : '' }[mode];
    const tools = mode === 'manage' ? `<div class="slot-tools">${s ? `<button onclick="event.stopPropagation();exportSlot(${i})">書き出し</button>` : ''}<button onclick="event.stopPropagation();importSlot(${i})">読み込み</button>${s ? `<button class="danger" onclick="event.stopPropagation();deleteSlot(${i})">削除</button>` : ''}</div>` : '';
    return `<div class="slot-card ${s ? '' : 'empty'} ${tap ? 'tappable' : ''}" ${tap ? `onclick="${tap}"` : ''}><div class="slot-info">${body}</div>${tools}</div>`;
  }).join('');
  const back = slot != null && !document.body.classList.contains('on-title') ? 'menuScreen()' : 'titleScreen()';
  render(`<div class="card"><b>${heads[mode]}</b></div><div class="slot-list">${cards}</div><button class="btn sub-btn" onclick="${back}">戻る</button><input type="file" id="import-file" accept=".json,application/json" hidden>`);
}
function askConfirm(msg, okLabel = 'はい', danger = false, cancelLabel = 'やめる') {
  return new Promise(res => {
    const v = document.createElement('div');
    v.className = 'modal';
    v.innerHTML = `<div class="modal-box"><p>${esc(msg)}</p><div class="btn-row">${okLabel ? `<button class="btn sub-btn" data-r="0">${cancelLabel}</button>` : ''}<button class="btn ${danger ? 'danger-btn' : ''}" data-r="1">${okLabel || 'OK'}</button></div></div>`;
    v.addEventListener('click', e => { const r = e.target.dataset?.r; if (r != null) { v.remove(); res(r === '1'); } });
    document.querySelector('.app').appendChild(v);
  });
}
const showMessage = msg => askConfirm(msg, '');
async function pickNew(i) {
  if (readSlot(i) && !await askConfirm(`スロット${i}のデータを消して、はじめからにしますか？（元に戻せません）`, '消してはじめる', true)) return;
  leaveTitle(); startSlot(i, defaultSave());
}
function pickLoad(i) { if (slot != null && i !== slot && !document.body.classList.contains('on-title')) save(); leaveTitle(); startSlot(i, readSlot(i)); }
async function pickCopy(i) {
  if (i !== slot && readSlot(i) && !await askConfirm(`スロット${i}に上書きしますか？（元のデータは消えます）`, '上書きする', true)) return;
  startSlot(i, JSON.parse(JSON.stringify(S)));
}
async function deleteSlot(i) {
  if (!await askConfirm(`スロット${i}のデータを削除しますか？（元に戻せません）`, '削除する', true)) return;
  localStorage.removeItem(SLOT_KEY(i)); if (slot === i) { slot = null; S = null; } slotScreen('manage');
}
function exportSlot(i) {
  const s = readSlot(i); if (!s) return;
  const text = JSON.stringify(s), v = document.createElement('div');
  v.className = 'modal';
  v.innerHTML = `<div class="modal-box tall"><b>スロット${i}の書き出し</b><p class="muted">この文字をコピーして保存しておけば、別の端末の「読み込み」で続きから使えます。</p><textarea readonly>${esc(text)}</textarea><div class="btn-row"><button class="btn sub-btn" id="ex-copy">コピー</button><button class="btn" id="ex-close">閉じる</button></div></div>`;
  document.querySelector('.app').appendChild(v);
  v.querySelector('#ex-copy').onclick = async e => { try { await navigator.clipboard.writeText(text); e.target.textContent = 'コピーした'; } catch { v.querySelector('textarea').select(); } };
  v.querySelector('#ex-close').onclick = () => v.remove();
}
function importSlot(i) {
  const v = document.createElement('div');
  v.className = 'modal';
  v.innerHTML = `<div class="modal-box tall"><b>スロット${i}に読み込む</b><textarea id="im-text" placeholder="書き出した文字をここに貼り付け"></textarea><div class="btn-row"><button class="btn sub-btn" id="im-cancel">やめる</button><button class="btn" id="im-ok">読み込む</button></div></div>`;
  document.querySelector('.app').appendChild(v);
  v.querySelector('#im-cancel').onclick = () => v.remove();
  v.querySelector('#im-ok').onclick = async () => {
    let data; try { data = JSON.parse(v.querySelector('#im-text').value.trim()); if (data?.version !== 1 || !data.sec) throw 0; } catch { return showMessage('読み込めませんでした。コトネのセーブデータを全部貼り付けてください。'); }
    if (readSlot(i) && !await askConfirm(`スロット${i}に上書きしますか？`, '上書きする', true)) return;
    writeSlot(i, data); if (slot === i) S = { ...defaultSave(), ...data }; v.remove(); slotScreen('manage');
  };
}
function menuScreen() {
  render(`<div class="card"><b>メニュー</b><div class="muted">スロット${slot}で学習中（答えるたびに自動で保存しています）</div></div>
    <div class="menu-list">
      <button class="btn sub-btn" onclick="drillScreen()">✏️ ドリルの部屋</button>
      <button class="btn sub-btn" onclick="examDateScreen()">試験日を設定</button>
      <button class="btn sub-btn" onclick="slotScreen('copy')">別のスロットに保存</button>
      <button class="btn sub-btn" onclick="slotScreen('load')">ほかのデータを読み込む</button>
      <button class="btn sub-btn" onclick="settingsScreen('menu')">環境設定</button>
      <button class="btn sub-btn" onclick="save();titleScreen()">タイトルに戻る</button>
    </div>
    <button class="btn" onclick="home()">ホームに戻る</button>`);
}
function settingsScreen(from) {
  const rows = SETTING_ROWS.map(r => `<div class="set-row"><div class="set-label">${r.label}${r.note ? `<span>${r.note}</span>` : ''}</div><div class="seg">${r.options.map(([v, t]) => `<button class="${CFG[r.key] === v ? 'on' : ''}" onclick="setSetting('${r.key}', ${JSON.stringify(v)});settingsScreen('${from}')">${t}</button>`).join('')}</div></div>`).join('');
  render(`<div class="card"><b>環境設定</b><div class="muted">設定はすべてのセーブデータで共通です。</div></div>
    <div class="card grow set-list fit">${rows}</div>
    <button class="btn" onclick="${from === 'title' ? 'titleScreen()' : 'menuScreen()'}">戻る</button>`);
}

load();
