/* 掉率試算（估算值，非官方）
 *
 * 公式口径（自寫，經官方掉落資料與競品 _tmp_drop-math.js 交叉核對，Q6）：
 *   1. 卡片/裝備的「掉落分數」product = ∏(各乘區係數)，6 個乘區。
 *   2. 等效等級 mean = product ** (1/6)。
 *   3. 分段錨點 [[1, 0.1], [5, 2], [10, 5], [20, 7.5]] 之間線性插值得到單人基礎掉率 drop(%)。
 *   4. 個人掉率 p = drop × (隱藏王 ? 0.1 : 1) / 隊伍人數（百分比）。
 *   5. n 次擊殺至少命中一次：cum = -expm1(n × log1p(-p / 100))。
 * 頁面顯式標註「估算值，非官方」。
 */
import { el, local } from '../ui.js';

const STYLE_ID = 'tools-css';
function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const link = document.createElement('link');
  link.id = STYLE_ID;
  link.rel = 'stylesheet';
  link.href = new URL('./tools.css', import.meta.url).href;
  document.head.append(link);
}

const ANCHORS = [[1, 0.1], [5, 2], [10, 5], [20, 7.5]];
const MAX_LV = 20;

/** mean = product ** (1/6)，在 anchors 的 level^6 之間按 mean 線性插值 */
export function dropRateForProduct(product) {
  const p = Math.max(1, Math.min(MAX_LV ** 6, Number(product) || 1));
  const mean = p ** (1 / 6);
  const exact = ANCHORS.find(([lv]) => Math.abs(lv - mean) < 1e-9);
  if (exact) return { mean, rate: exact[1], exact: true };
  let i = 0;
  while (i < ANCHORS.length - 1 && ANCHORS[i + 1][0] < mean) i++;
  const [lo, a] = ANCHORS[i];
  const [hi, b] = ANCHORS[Math.min(i + 1, ANCHORS.length - 1)];
  const rate = a + ((b - a) * (mean - lo)) / Math.max(1e-9, hi - lo);
  return { mean, rate, exact: false };
}

/** 個人掉率（百分比）＝ drop × (隱藏王 ? 0.1 : 1) / 隊伍 */
export function personalRate(drop, teamSize, hiddenBoss) {
  const n = Math.max(1, Math.min(8, Math.trunc(Number(teamSize) || 1)));
  return (Number(drop) || 0) * (hiddenBoss ? 0.1 : 1) / n;
}

/** n 次擊殺至少命中一次（機率 0..1） */
export function cumulativeChance(pPercent, n) {
  const p = Math.max(0, Math.min(100, Number(pPercent) || 0));
  const k = Math.max(0, Math.trunc(Number(n) || 0));
  if (p <= 0 || k <= 0) return 0;
  if (p >= 100) return 1;
  return -Math.expm1(k * Math.log1p(-p / 100));
}

export function mountDrop(root) {
  ensureStyle();
  const saved = local.get('drop-calc', {});
  const state = {
    product: Number(saved.product) > 0 ? Number(saved.product) : 1,
    team: Math.max(1, Math.min(8, Math.trunc(Number(saved.team) || 1))),
    hidden: !!saved.hidden,
    kills: Math.max(0, Math.min(100000, Math.trunc(Number(saved.kills) || 100))),
  };
  const fmtPct = (x, d = 3) => `${Number(x).toFixed(d)}%`;

  const wrap = el('div', { class: 'tools-wrap' });
  root.append(wrap);
  wrap.append(el('div', { class: 'tools-card' },
    el('h2', {}, '掉率試算', el('span', { class: 'tools-badge' }, '估算值，非官方')),
    el('p', { class: 'tools-sub' }, '以掉落分數（product）推估單人基礎掉率，再依隊伍人數與隱藏王減半係數換算個人掉率與累積命中率。'),
    el('p', { class: 'tools-src' }, '資料來源：HANS 官方掉落資料（6 乘區係數）＋參考站 ro-hans-calculator 公式交叉核對 · 快照時間：2026-12-15 · 估算值，非官方。'),
  ));

  const inputsCard = el('div', { class: 'tools-card' });
  const grid = el('div', { class: 'tools-grid' });
  const fProduct = el('label', { class: 'tools-field' }, '掉落分數 product',
    el('input', { type: 'number', min: '1', max: String(MAX_LV ** 6), step: '1', value: String(state.product), inputmode: 'numeric' }),
    el('small', {}, '乘區係數相乘，1 為基準'));
  const fTeam = el('label', { class: 'tools-field' }, '隊伍人數',
    el('select', {}, ...[1, 2, 3, 4, 5, 6, 7, 8].map(n => {
      const o = el('option', { value: String(n) }, `${n} 人`);
      if (n === state.team) o.selected = true;
      return o;
    })),
    el('small', {}, '個人掉率按人數平均'));
  const fKills = el('label', { class: 'tools-field' }, '擊殺次數 n',
    el('input', { type: 'number', min: '0', max: '100000', step: '1', value: String(state.kills), inputmode: 'numeric' }),
    el('small', {}, '計算「至少命中一次」機率'));
  const fHidden = el('label', { class: 'tools-field tools-check' },
    el('input', { type: 'checkbox' }),
    el('span', {}, '隱藏王（×0.1）'));
  fHidden.querySelector('input').checked = state.hidden;
  grid.append(fProduct, fTeam, fKills, fHidden);
  inputsCard.append(grid);

  // 快捷預設（等效等級）
  const quick = el('div', { class: 'tools-actions' });
  for (const lv of [1, 5, 10, 20]) {
    quick.append(el('button', { type: 'button', 'data-lv': String(lv) }, `等效 Lv ${lv}（分數 ${lv ** 6}）`));
  }
  inputsCard.append(quick);

  const out = el('div', { class: 'tools-out' });
  const stat = (label, extra = '') => {
    const box = el('div', { class: 'tools-stat' });
    const b = el('b', {}, label);
    const s = el('strong', {}, '—');
    box.append(b, s);
    if (extra) box.append(el('small', {}, extra));
    out.append(box);
    return s;
  };
  const sMean = stat('等效等級 mean', 'product 的 6 次方根');
  const sDrop = stat('單人基礎掉率 drop', '依錨點分段線性插值');
  const sPersonal = stat('個人掉率 p', 'drop × 隱藏王係數 ÷ 隊伍');
  const sCum = stat('累積機率', 'n 次擊殺至少命中一次');
  const sKills = stat('期望擊殺次數', '1 / p（期望值）');
  inputsCard.append(out);

  const note = el('div', { class: 'tools-note' });
  inputsCard.append(note);
  wrap.append(inputsCard);

  function render() {
    local.set('drop-calc', state);
    const { mean, rate, exact } = dropRateForProduct(state.product);
    const p = personalRate(rate, state.team, state.hidden);
    const cum = cumulativeChance(p, state.kills);
    sMean.textContent = mean.toFixed(4);
    sDrop.textContent = fmtPct(rate, 4) + (exact ? '（錨點）' : '');
    sPersonal.textContent = fmtPct(p, 4);
    sCum.textContent = fmtPct(cum * 100, 3);
    const expected = p > 0 ? (100 / p) : Infinity;
    sKills.textContent = Number.isFinite(expected) ? `${expected.toFixed(2)} 次` : '—';
    note.innerHTML =
      `乘區：<code>mean = product^(1/6)</code>；錨點 <code>[[1,0.1],[5,2],[10,5],[20,7.5]]</code>；` +
      `<code>p = drop × (隱藏王?0.1:1) ÷ 隊伍</code>；` +
      `<code>累積 = -expm1(n × log1p(-p/100))</code>。` +
      `<span class="tools-warn">以上為估算值，非官方。</span>`;
  }

  fProduct.querySelector('input').addEventListener('input', e => {
    const v = Math.max(1, Math.min(MAX_LV ** 6, Math.trunc(Number(e.target.value) || 1)));
    state.product = v;
    render();
  });
  fTeam.querySelector('select').addEventListener('change', e => { state.team = Number(e.target.value) || 1; render(); });
  fKills.querySelector('input').addEventListener('input', e => {
    state.kills = Math.max(0, Math.min(100000, Math.trunc(Number(e.target.value) || 0)));
    render();
  });
  fHidden.querySelector('input').addEventListener('change', e => { state.hidden = e.target.checked; render(); });
  quick.addEventListener('click', e => {
    const b = e.target.closest('button[data-lv]');
    if (!b) return;
    state.product = Number(b.dataset.lv) ** 6;
    fProduct.querySelector('input').value = String(state.product);
    render();
  });
  render();
}
