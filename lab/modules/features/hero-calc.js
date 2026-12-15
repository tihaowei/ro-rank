/* 英雄卡試算（估算值，非官方）
 *
 * 口徑（對照參考站 ro-hans-calculator.pages.dev/hero-rates.js）：
 *   heroRates = { mvp: [0.5, 0.8, 1.2], mini: [0.5, 0.6, 0.9], elite: [0.33, 0.45, 0.6] }
 *   索引 0/1/2 分別對應 英雄 / 英雄改+1 / 英雄改+2。
 *   單人基礎掉率 base（百分比）÷ 隊伍人數 = 個人每次通關掉率 p（百分比）。
 *   菁英需每場至少擊倒 5 隻帶英雄詞綴的菁英並通關才算一場。
 *   累積機率 = -expm1(n × log1p(-p/100))。
 *   英雄關卡採固定難度，不套用一般掉率拉桿；每次獨立判定，得卡後寄至信箱。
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

export const HERO_RATES = {
  mvp: [0.5, 0.8, 1.2],
  mini: [0.5, 0.6, 0.9],
  elite: [0.33, 0.45, 0.6],
};
export const HERO_TYPES = [
  ['mvp', '英雄 MVP'],
  ['mini', '英雄小王'],
  ['elite', '英雄菁英'],
];
export const HERO_LEVELS = [
  [0, '英雄'],
  [1, '英雄改＋1'],
  [2, '英雄改＋2'],
];
export const HERO_ELITE_MIN = 5;

/** 個人每次通關掉率（百分比） */
export function heroPersonalRate(type, level, team) {
  const arr = HERO_RATES[type] || HERO_RATES.mvp;
  const base = Number(arr[Math.max(0, Math.min(2, Math.trunc(Number(level) || 0)))]) || 0;
  const t = Math.max(1, Math.min(8, Math.trunc(Number(team) || 1)));
  return base / t;
}

/** n 場至少一張的機率（0..1） */
export function heroCumChance(type, level, team, runs) {
  const p = heroPersonalRate(type, level, team);
  const n = Math.max(0, Math.trunc(Number(runs) || 0));
  if (p <= 0 || n <= 0) return 0;
  if (p >= 100) return 1;
  return -Math.expm1(n * Math.log1p(-p / 100));
}

/** 格式化機率（百分比） */
export function heroFmtPct(x) {
  if (x < 0.000001) return '<0.0001%';
  if (x >= 0.9999995) return '>99.9999%';
  return Number((x * 100).toFixed(4)) + '%';
}

export function mountHero(root) {
  ensureStyle();
  const saved = local.get('hero-calc', {});
  const state = {
    type: HERO_RATES[saved.type] ? saved.type : 'mvp',
    level: Math.max(0, Math.min(2, Math.trunc(Number(saved.level) || 0))),
    team: Math.max(1, Math.min(4, Math.trunc(Number(saved.team) || 1))),
    runs: Math.max(1, Math.min(1000000, Math.trunc(Number(saved.runs) || 20))),
  };

  const wrap = el('div', { class: 'tools-wrap' });
  root.append(wrap);
  wrap.append(el('div', { class: 'tools-card' },
    el('h2', {}, '英雄卡試算', el('span', { class: 'tools-badge' }, '估算值，非官方')),
    el('p', { class: 'tools-sub' }, '以英雄關卡固定難度的單人基礎掉率，除以隊伍人數得到個人每次通關掉率，再換算累積取得機率。'),
    el('p', { class: 'tools-src' }, '資料來源：HANS 官方公告／粉絲維基（hero-rates 規則）· 快照時間：2026-12-15 · 僅供參考，實際以遊戲內公告為準。'),
  ));

  const inputsCard = el('div', { class: 'tools-card' });
  const grid = el('div', { class: 'tools-grid' });

  const fType = el('label', { class: 'tools-field' }, '目標卡片',
    el('select', {}, ...HERO_TYPES.map(([v, label]) => {
      const o = el('option', { value: v }, label);
      if (v === state.type) o.selected = true;
      return o;
    })));
  const fLevel = el('label', { class: 'tools-field' }, '關卡難度',
    el('select', {}, ...HERO_LEVELS.map(([v, label]) => {
      const o = el('option', { value: String(v) }, label);
      if (v === state.level) o.selected = true;
      return o;
    })));
  const fTeam = el('label', { class: 'tools-field' }, '隊伍人數',
    el('select', {}, ...[1, 2, 3, 4].map(n => {
      const o = el('option', { value: String(n) }, n === 1 ? '單人' : `${n} 人`);
      if (n === state.team) o.selected = true;
      return o;
    })));
  const fRuns = el('label', { class: 'tools-field' }, '符合條件的場數',
    el('input', { type: 'number', min: '1', max: '1000000', step: '1', value: String(state.runs), inputmode: 'numeric' }),
    el('small', {}, '1～1,000,000 的整數'));
  grid.append(fType, fLevel, fTeam, fRuns);
  inputsCard.append(grid);

  const cond = el('p', { class: 'tools-sub' });
  inputsCard.append(cond);

  const out = el('div', { class: 'tools-out' });
  const stat = (label, extra = '') => {
    const box = el('div', { class: 'tools-stat' });
    box.append(el('b', {}, label));
    const s = el('strong', {}, '—');
    box.append(s);
    if (extra) box.append(el('small', {}, extra));
    out.append(box);
    return s;
  };
  const sRate = stat('每次通關掉率', '單人基礎掉率 ÷ 隊伍人數');
  const sFormula = stat('公式', '單人 base% ÷ 隊伍人數');
  const sCount = stat('場數', '符合條件的場次');
  const sChance = stat('至少一張機率', 'n 場累積');
  inputsCard.append(out);

  const miss = el('p', { class: 'tools-sub' });
  inputsCard.append(miss);
  const note = el('div', { class: 'tools-note' });
  note.innerHTML =
    '英雄關卡採固定難度，不套用一般掉率拉桿；每次獨立判定，得卡後寄至信箱。' +
    '<span class="tools-warn">估算值，非官方。</span>';
  inputsCard.append(note);
  wrap.append(inputsCard);

  function render() {
    local.set('hero-calc', state);
    const baseArr = HERO_RATES[state.type] || HERO_RATES.mvp;
    const base = Number(baseArr[state.level]) || 0;
    const p = heroPersonalRate(state.type, state.level, state.team);
    const n = Math.trunc(Number(state.runs) || 0);
    const valid = n >= 1 && n <= 1000000;
    const chance = valid ? heroCumChance(state.type, state.level, state.team, n) : 0;
    sRate.textContent = heroFmtPct(p / 100);
    sFormula.textContent = `單人 ${base}% ÷ ${state.team} 人`;
    sCount.textContent = valid ? `${n} 場至少一張` : '請填入 1～1,000,000 的整數';
    sChance.textContent = valid ? heroFmtPct(chance) : '—';
    cond.textContent = state.type === 'elite'
      ? `每場至少擊倒 ${HERO_ELITE_MIN} 隻帶英雄詞綴的菁英並通關，才算一場。`
      : `只計入擊倒指定${state.type === 'mvp' ? ' MVP' : '小王'}並通關的場次。`;
    miss.textContent = valid
      ? `連續 ${n} 場沒拿到的機率為 ${heroFmtPct(Math.exp(n * Math.log1p(-p / 100)))}。`
      : '';
  }

  fType.querySelector('select').addEventListener('change', e => { state.type = e.target.value; render(); });
  fLevel.querySelector('select').addEventListener('change', e => { state.level = Number(e.target.value) || 0; render(); });
  fTeam.querySelector('select').addEventListener('change', e => { state.team = Number(e.target.value) || 1; render(); });
  fRuns.querySelector('input').addEventListener('input', e => {
    state.runs = Math.max(1, Math.min(1000000, Math.trunc(Number(e.target.value) || 0)));
    render();
  });
  render();
}
