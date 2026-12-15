/* 轉生試算（估算參考，非官方）
 *
 * 口徑（自寫，經競品 _tmp_comp_rebirth.js 交叉核對，Q6）：
 *   初始 Base Lv1 48 點；每升 1 級 +(3 + floor(n/5))；
 *   每次轉生額外 +75 點；單項配點上限 300。
 *   第 n 點（n≥1）所需點數 = 上一點 + 2 + floor((n-1)/10)（n=1 花 0）。
 *   超過 99 點的配點效益 eff(n) = n - max(0, n-99)/2。
 * 頁面標註「估算值，非官方」。轉生 0–15 次。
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

const STAT_NAMES = ['STR', 'AGI', 'VIT', 'INT', 'DEX', 'LUK'];
const MAX_R = 15;
const MAX_LV = 99;
const MAX_STAT = 300;
const PERKS = ['放逐', '重抽', '專注', '開場技能選擇', '招牌技能'];

/** cost[n] = 把單項點到 n 所需總點數（n 從 0 到 300） */
export function buildCostTable() {
  const cost = [0, 0];
  for (let n = 1; n < MAX_STAT; n++) {
    cost.push(cost[n] + 2 + Math.floor((n - 1) / 10));
  }
  return cost;
}
/** base[l] = 初始與升級到 Lv l 的基礎點數 */
export function buildBaseTable() {
  const base = [0, 48];
  for (let n = 1; n < MAX_LV; n++) {
    base.push(base[n] + 3 + Math.floor(n / 5));
  }
  return base;
}
export const COST = buildCostTable();
export const BASE = buildBaseTable();
export const totalPoints = (rebirth, level) => BASE[level] + rebirth * 75;
export const eff = n => n - Math.max(0, n - 99) / 2;

export function perkValues(r) {
  return [
    '+' + Math.ceil(r / 2),
    '+' + Math.floor((r + 1) / 3),
    '+' + (Math.floor(r / 4) + (r >= 10 ? 1 : 0)),
    '+' + Number(r >= 10),
    [3, 10, 15].filter(n => r >= n).length + ' 格',
  ];
}

function clamp(v, lo, hi) {
  const n = Math.trunc(Number(v) || 0);
  return Math.min(hi, Math.max(lo, n));
}
const fmt = x => Number(x).toLocaleString('zh-TW', { maximumFractionDigits: 4 });

export function mountRebirth(root) {
  ensureStyle();
  const saved = local.get('rebirth-calc', {});
  const r0 = clamp(Number.isInteger(saved.count) ? saved.count : 1, 0, MAX_R);
  const l0 = clamp(saved.level || 1, 1, MAX_LV);
  const stats0 = STAT_NAMES.map((_, i) => clamp(saved.stats?.[i] || 1, 1, MAX_STAT));
  const state = { count: r0, level: l0, stats: stats0 };

  const wrap = el('div', { class: 'tools-wrap' });
  root.append(wrap);
  wrap.append(el('div', { class: 'tools-card' },
    el('h2', {}, '轉生試算', el('span', { class: 'tools-badge' }, '估算值，非官方')),
    el('p', { class: 'tools-sub' }, '輸入轉生次數與 Base 等級，規劃六項配點的點數預算與超額提醒。'),
    el('p', { class: 'tools-src' }, '資料來源：HANS 官方轉生與配點規則（最高 15 轉、每轉 +75 點、單項上限 300）＋參考站 rebirth 公式交叉核對 · 快照時間：2026-12-15 · 估算值，非官方。'),
  ));

  // ── 控制卡 ──
  const ctl = el('div', { class: 'tools-card' });
  const grid = el('div', { class: 'tools-grid' });
  const fCount = el('label', { class: 'tools-field' }, '轉生次數',
    el('select', {}, ...Array.from({ length: MAX_R + 1 }, (_, i) => {
      const o = el('option', { value: String(i) }, `${i} 次`);
      if (i === state.count) o.selected = true;
      return o;
    })),
    el('small', {}, '0–15 轉，每轉 +75 點'));
  const fLevel = el('label', { class: 'tools-field' }, 'Base 等級',
    el('input', { type: 'number', min: '1', max: String(MAX_LV), step: '1', value: String(state.level), inputmode: 'numeric' }),
    el('small', {}, '1–99'));
  grid.append(fCount, fLevel);
  ctl.append(grid);

  const milestones = el('div', { class: 'tools-actions' });
  for (const lv of [1, 70, 99]) {
    milestones.append(el('button', { type: 'button', 'data-lv': String(lv) }, lv === 1 ? '剛轉生' : `Lv ${lv}`));
  }
  ctl.append(milestones);

  const summary = el('div', { class: 'tools-note' });
  const balance = el('div', { class: 'tools-note' });
  ctl.append(summary, balance);

  const statsBox = el('div', { class: 'tools-stats' });
  const fields = STAT_NAMES.map((name, i) => {
    const label = el('label', { class: 'tools-stat-box' });
    const head = el('label', {}, name, el('span', {}, ''));
    const input = el('input', { type: 'number', min: '1', max: String(MAX_STAT), step: '1', value: String(state.stats[i]), inputmode: 'numeric', 'aria-label': `配點 ${name}` });
    const minus = el('button', { type: 'button', 'aria-label': `減少 ${name}` }, '−');
    const plus = el('button', { type: 'button', 'aria-label': `增加 ${name}` }, '＋');
    const maxBtn = el('button', { type: 'button', 'aria-label': `點滿 ${name}` }, '點滿');
    const rowEl = el('div', { class: 'tools-row' }, minus, input, plus);
    const hint = el('small', {}, '');
    label.append(head, rowEl, maxBtn, hint);
    statsBox.append(label);
    const set = n => { state.stats[i] = clamp(n, 1, MAX_STAT); input.value = String(state.stats[i]); render(); };
    minus.addEventListener('click', () => set(state.stats[i] - 1));
    plus.addEventListener('click', () => set(state.stats[i] + 1));
    maxBtn.addEventListener('click', () => {
      const budget = remaining() + COST[state.stats[i]];
      let n = 1;
      while (n < MAX_STAT && COST[n + 1] <= budget) n++;
      set(n);
    });
    input.addEventListener('input', () => { state.stats[i] = clamp(input.value, 1, MAX_STAT); render(); });
    input.addEventListener('change', () => set(input.value));
    return { input, minus, plus, maxBtn, hint, headSpan: head.querySelector('span') };
  });
  ctl.append(statsBox);
  wrap.append(ctl);

  // ── 效益卡 ──
  const fxCard = el('div', { class: 'tools-card' });
  fxCard.append(el('h2', {}, '配點換算參考', el('span', { class: 'tools-badge' }, '估算值，非官方')));
  const fxGrid = el('div', { class: 'tools-out' });
  fxCard.append(fxGrid);
  wrap.append(fxCard);

  // ── 轉生總表 ──
  const tblCard = el('div', { class: 'tools-card' });
  tblCard.append(el('h2', {}, '轉生 0–15 次總點數表'));
  const tblWrap = el('div', { class: 'tools-table-wrap' });
  const table = el('table', { class: 'tools-table' });
  const thead = el('thead');
  const htr = el('tr');
  for (const t of ['轉生', 'Lv 1', 'Lv 70', 'Lv 99', ...PERKS]) htr.append(el('th', {}, t));
  thead.append(htr);
  const tbody = el('tbody');
  const rows = [];
  for (let r = 0; r <= MAX_R; r++) {
    const tr = el('tr');
    tr.append(el('td', {}, String(r)));
    for (const lv of [1, 70, 99]) tr.append(el('td', {}, fmt(totalPoints(r, lv))));
    for (const v of perkValues(r)) tr.append(el('td', {}, v));
    tbody.append(tr);
    rows.push(tr);
  }
  table.append(thead, tbody);
  tblWrap.append(table);
  tblCard.append(tblWrap);
  tblCard.append(el('div', { class: 'tools-note' },
    '點數公式：<code>基礎點數(Lv) + 轉生次數 × 75</code>；單項上限 300；超過 99 點後效益 <code>eff(n) = n - max(0, n-99)/2</code>。',
    el('span', { class: 'tools-warn' }, '本頁為估算值，非官方；轉生特權數值僅供參考。')));
  wrap.append(tblCard);

  function remaining() {
    return totalPoints(state.count, state.level) - state.stats.reduce((sum, n) => sum + COST[n], 0);
  }

  const fxDefs = [
    ['近戰 ATK', s => 3 * eff(s[0])],
    ['遠程 ATK', s => eff(s[0]) + 3 * eff(s[4])],
    ['魔法 MATK', s => 3 * eff(s[3])],
    ['VIT 傷害', s => 0.2 * s[2], '%'],
    ['暴擊率', s => 0.3 * s[5], '%'],
    ['LUK 暴傷倍率', s => 0.0015 * s[5]],
    ['急速', s => s[1] * 100 * (1 / 0.6 - 1) / 99],
    ['雙重施放', s => 0.1 * s[4] + 0.05 * s[5], '%'],
  ];
  const fxNodes = fxDefs.map(([label]) => {
    const box = el('div', { class: 'tools-stat' }, el('b', {}, label), el('strong', {}, '—'));
    fxGrid.append(box);
    return box.querySelector('strong');
  });

  function render() {
    local.set('rebirth-calc', state);
    const r = state.count, l = state.level, left = remaining();
    summary.textContent = `${r} 轉 · Base Lv ${l} · 可分配 ${fmt(totalPoints(r, l))} 點（初始與升級 ${fmt(BASE[l])} ＋ 轉生 ${fmt(75 * r)}）`;
    balance.textContent = left < 0 ? `超出 ${fmt(-left)} 點，請調低配點或提高等級` : `剩餘 ${fmt(left)} 點 · 已用 ${fmt(totalPoints(r, l) - left)} 點`;
    balance.classList.toggle('tools-over', left < 0);
    rows.forEach((tr, i) => tr.classList.toggle('current', i === r));
    fields.forEach(({ minus, plus, maxBtn, hint, headSpan }, i) => {
      const n = state.stats[i];
      headSpan.textContent = `已投入 ${fmt(COST[n])} 點`;
      const next = n >= MAX_STAT ? null : COST[n + 1] - COST[n];
      hint.textContent = n >= MAX_STAT ? '已達上限 300' : `下一點 +${next}`;
      minus.disabled = n <= 1;
      plus.disabled = n >= MAX_STAT || (next !== null && next > left);
      maxBtn.disabled = n >= MAX_STAT;
    });
    fxNodes.forEach((node, i) => {
      const [label, fn, unit = ''] = fxDefs[i];
      node.textContent = left < 0 ? '—' : '+' + fmt(fn(state.stats)) + unit;
    });
  }

  fCount.querySelector('select').addEventListener('change', e => { state.count = clamp(e.target.value, 0, MAX_R); render(); });
  const levelInput = fLevel.querySelector('input');
  levelInput.addEventListener('input', () => { state.level = clamp(levelInput.value, 1, MAX_LV); render(); });
  levelInput.addEventListener('change', () => { levelInput.value = String(state.level); render(); });
  milestones.addEventListener('click', e => {
    const b = e.target.closest('button[data-lv]');
    if (!b) return;
    state.level = clamp(b.dataset.lv, 1, MAX_LV);
    levelInput.value = String(state.level);
    render();
  });
  render();
}
