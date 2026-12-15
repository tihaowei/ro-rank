/* 勳章試算（估算值，非官方）
 *
 * 口徑（競品 medals 頁原文公式，Q6 交叉核對後自寫）：
 *   - 8 個副本、3 個難度（普通／惡夢／地獄）；每個副本每場刻印 seals[i] 顆。
 *   - 副本基本勳章 library = [14,18,21,25,28,32,35,42]（由 [8,10,12,14,16,18,20,24]×1.75 四捨五入）。
 *   - 普通每日預設場次 daily = [3,3,3,2,2,1,1,1]；惡夢／地獄每個副本預設 1 場。
 *   - 每週上限 cap = 2500；每件裝備需求 need = 500 × 孔數（預設 3 孔）。
 *   - 一般遠征 stage 場，每場勳章 per（1–8）：
 *       low  = stage × per
 *       high = stage × 8
 *   - 每週可得區間（競品原文）：
 *       a = min(cap - earned, raid + stage*per)
 *       b = min(cap - earned, raid + stage*8)
 *   - 刻印合計 = Σ seals[i][0..1] × 場次。
 * 頁面顯式標「估算值，非官方」。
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

export const RAID_NAMES = ['獸人的記憶', '章魚洞穴', '恐怖玩具工廠', '尼德霍格之巢', '驚駭森靈之巢', '舊格拉斯特海姆', '死者之國', '封印神殿'];
export const MODES = ['普通', '惡夢', '地獄'];
export const SEALS = [[1, 1], [1, 1], [1, 1], [2, 2], [2, 2], [2, 3], [2, 3], [3, 3]];
export const LIBRARY = [14, 18, 21, 25, 28, 32, 35, 42];
export const DAILY = [3, 3, 3, 2, 2, 1, 1, 1];
export const CAP = 2500;
export const ENTRY_FEES = [
  [10000, 10000, 25000, 25000, 25000, 40000, 40000, 40000],
  [20000, 20000, 40000, 40000, 40000, 40000, 40000, 40000],
  [60000, 60000, 80000, 80000, 80000, 80000, 80000, 80000],
];

const clamp = (v, max = 9999) => Math.max(0, Math.min(max, Math.trunc(Number(v) || 0)));
const fmt = n => Number(n).toLocaleString('zh-TW');
const range = (a, b) => (a === b ? fmt(a) : `${fmt(a)}～${fmt(b)}`);

/** 週進度區間（競品原文公式） */
export function weeklyRange({ earned, raid, stage, per }) {
  const left = Math.max(0, CAP - clamp(earned, CAP));
  const low = stage * per;
  const high = stage * 8;
  const a = Math.min(left, raid + low);
  const b = Math.min(left, raid + high);
  return { left, low, high, a, b, min: earned + a, max: earned + b };
}

export function mountMedals(root) {
  ensureStyle();
  const prev = local.get('medals-calc', {});
  const state = {
    mode: clamp(prev.mode, 2) || 0,
    counts: MODES.map((_, m) => RAID_NAMES.map((_, i) => {
      const q = prev.counts?.[m]?.[i];
      return Number.isInteger(q) && q >= 0 && q <= 9999 ? q : 0;
    })),
    earned: clamp(prev.earned ?? 0, CAP),
    owned: clamp(prev.owned ?? 0, 999999),
    stage: clamp(prev.stage ?? 0, 9999),
    per: clamp(prev.per ?? 1, 8) || 1,
    holes: clamp(prev.holes ?? 3, 99) || 3,
  };

  const wrap = el('div', { class: 'tools-wrap' });
  root.append(wrap);
  wrap.append(el('div', { class: 'tools-card' },
    el('h2', {}, '勳章試算', el('span', { class: 'tools-badge' }, '估算值，非官方')),
    el('p', { class: 'tools-sub' }, '規劃每週副本場次、一般遠征與鍛造目標，估算本週可獲得勳章區間與還差多少場。'),
    el('p', { class: 'tools-src' }, '資料來源：HANS 官方副本／勳章規則（8 副本 3 難度、每週上限 2500）＋參考站 medals 公式交叉核對 · 快照時間：2026-12-15 · 估算值，非官方。'),
  ));

  // ── 狀態卡：本週已取得／已持有／目標 ──
  const base = el('div', { class: 'tools-card' });
  const grid = el('div', { class: 'tools-grid' });
  const mkNum = (label, key, min, max, hint) => {
    const input = el('input', { type: 'number', min: String(min), max: String(max), step: '1', value: String(state[key]), inputmode: 'numeric' });
    const f = el('label', { class: 'tools-field' }, label, input, el('small', {}, hint));
    input.addEventListener('input', () => {
      state[key] = clamp(input.value, key === 'per' ? 8 : key === 'holes' ? 99 : key === 'earned' ? CAP : key === 'stage' ? 9999 : 999999);
      if (key === 'per' && !state[key]) state[key] = 1;
      if (key === 'holes' && !state[key]) state[key] = 3;
      render();
    });
    input.addEventListener('change', () => { input.value = String(state[key]); render(); });
    return f;
  };
  grid.append(
    mkNum('本週已獲得勳章', 'earned', 0, CAP, '每週上限 2,500'),
    mkNum('目前持有勳章', 'owned', 0, 999999, '用於鍛造目標'),
    mkNum('裝備孔數', 'holes', 1, 99, '每件需求 500 × 孔數'),
    mkNum('一般遠征場次', 'stage', 0, 9999, '不計入副本費用'),
    mkNum('遠征每場勳章（1–8）', 'per', 1, 8, '下限值，上限固定 ×8'),
  );
  base.append(grid);
  wrap.append(base);

  // ── 難度切換 + 副本場次表 ──
  const raidCard = el('div', { class: 'tools-card' });
  raidCard.append(el('h2', {}, '副本場次（8 副本 × 3 難度）'));
  const modeBtns = el('div', { class: 'tools-actions' });
  MODES.forEach((name, m) => {
    const b = el('button', { type: 'button', 'data-mode': String(m), 'aria-pressed': String(m === state.mode) }, name);
    modeBtns.append(b);
  });
  const modeHint = el('div', { class: 'tools-note' },
    '普通每日預設共 16 場；惡夢預設每個副本每天 1 場；地獄Ⅰ～Ⅳ共用次數，資料未列出各階差異，合併試算。');
  raidCard.append(modeBtns, modeHint);

  const dailyBtn = el('div', { class: 'tools-actions' });
  dailyBtn.append(el('button', { type: 'button', id: 'fillDaily' }, '帶入普通每日預設場次'),
    el('button', { type: 'button', id: 'clearMode' }, '清空此難度'));
  raidCard.append(dailyBtn);

  const raidTableWrap = el('div', { class: 'tools-table-wrap' });
  const raidTable = el('table', { class: 'tools-table' });
  const rHead = el('thead');
  const rHeadRow = el('tr');
  for (const t of ['副本', '刻印', '基本勳章', '每場卡普拉點數', '場次', '小計勳章']) rHeadRow.append(el('th', {}, t));
  rHead.append(rHeadRow);
  const rBody = el('tbody');
  const rowRefs = RAID_NAMES.map((name, i) => {
    const tr = el('tr');
    const tdName = el('td', {}, name);
    const tdSeal = el('td', {}, range(SEALS[i][0], SEALS[i][1]));
    const tdLib = el('td', {}, fmt(LIBRARY[i]));
    const tdFee = el('td', {}, '');
    const tdCount = el('td', {});
    const tdSub = el('td', {}, '0');
    const input = el('input', { type: 'number', min: '0', max: '9999', step: '1', value: String(state.counts[state.mode][i]), inputmode: 'numeric', 'aria-label': `${name} 場次`, style: 'width:72px;text-align:right' });
    input.addEventListener('input', () => {
      state.counts[state.mode][i] = clamp(input.value, 9999);
      render();
    });
    input.addEventListener('change', () => { input.value = String(state.counts[state.mode][i]); });
    tdCount.append(input);
    tr.append(tdName, tdSeal, tdLib, tdFee, tdCount, tdSub);
    rBody.append(tr);
    return { tr, tdFee, tdSub, input };
  });
  raidTable.append(rHead, rBody);
  raidTableWrap.append(raidTable);
  raidCard.append(raidTableWrap);
  wrap.append(raidCard);

  // ── 結果卡 ──
  const outCard = el('div', { class: 'tools-card' });
  outCard.append(el('h2', {}, '試算結果', el('span', { class: 'tools-badge' }, '估算值，非官方')));
  const out = el('div', { class: 'tools-out' });
  const mkStat = (label, extra) => {
    const box = el('div', { class: 'tools-stat' }, el('b', {}, label), el('strong', {}, '—'));
    if (extra) box.append(el('small', {}, extra));
    out.append(box);
    return box.querySelector('strong');
  };
  const sRuns = mkStat('總場次', '副本 + 遠征');
  const sSeals = mkStat('刻印合計', '區間');
  const sFee = mkStat('入場費合計', '卡普拉點數');
  const sMedal = mkStat('本週可獲得勳章', '含本週已取得，上限 2,500');
  const sLeft = mkStat('剩餘額度', '');
  const sNeed = mkStat('鍛造目標', 'need = 500 × 孔數');
  const sGoal = mkStat('距離目標', '');
  const sExtra = mkStat('還需場次', '依目前遠征單價估算');
  outCard.append(out);
  const breakdown = el('div', { class: 'tools-note' });
  outCard.append(breakdown);
  wrap.append(outCard);

  function render() {
    local.set('medals-calc', state);
    const mode = state.mode;
    modeBtns.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.mode) === mode)));
    let raid = 0, minSeal = 0, maxSeal = 0, totalCost = 0, totalRuns = state.stage;
    const countsMode = state.counts[mode];
    RAID_NAMES.forEach((_, i) => {
      const qty = countsMode[i];
      const fee = ENTRY_FEES[mode][i];
      const value = qty * LIBRARY[i];
      raid += value;
      totalCost += qty * fee;
      totalRuns += qty;
      minSeal += SEALS[i][0] * qty;
      maxSeal += SEALS[i][1] * qty;
      const { tdFee, tdSub, input } = rowRefs[i];
      tdFee.textContent = fmt(fee);
      tdSub.textContent = fmt(value);
      if (document.activeElement !== input) input.value = String(qty);
      rowRefs[i].tr.classList.toggle('current', qty > 0);
    });
    const wr = weeklyRange({ earned: state.earned, raid, stage: state.stage, per: state.per });
    const need = 500 * state.holes;
    sRuns.textContent = fmt(totalRuns);
    sSeals.textContent = range(minSeal, maxSeal);
    sFee.textContent = fmt(totalCost) + ' 點';
    sMedal.textContent = range(wr.min, wr.max) + ' / ' + fmt(CAP);
    sLeft.textContent = range(wr.left - wr.b, wr.left - wr.a);
    sNeed.textContent = fmt(need) + ' 枚';
    const least = Math.max(0, need - state.owned - wr.b);
    const most = Math.max(0, need - state.owned - wr.a);
    sGoal.textContent = most ? `還差 ${range(least, most)} 枚` : '已達標';
    const unit = state.per || 1;
    const needStages = most ? `需再通關 ${range(Math.ceil(least / 8), Math.ceil(most / unit))} 場遠征（未計每日次數限制）` : '本週即可換取';
    sExtra.textContent = most && need > state.owned + wr.left ? '本週額度不足，需等下週重置' : needStages;
    const over = raid + wr.high > wr.left ? `；超額 ${range(raid + wr.low - wr.a, raid + wr.high - wr.b)} 枚不計入` : '';
    breakdown.innerHTML =
      `副本 ${fmt(raid)} ＋ 遠征 ${range(wr.low, wr.high)}` +
      `；<code>a = min(cap-earned, raid+stage×per)</code>，<code>b = min(cap-earned, raid+stage×8)</code>；` +
      `本週已取得 ${fmt(state.earned)}、額度 ${fmt(wr.left)}${over}。` +
      `<span class="tools-warn">以上為估算值，非官方；副本勳章 ×1.75 取整為暫定。</span>`;
  }

  modeBtns.addEventListener('click', e => {
    const b = e.target.closest('button[data-mode]');
    if (!b) return;
    state.mode = Number(b.dataset.mode);
    render();
  });
  raidCard.querySelector('#fillDaily').addEventListener('click', () => {
    const m = state.mode;
    state.counts[m] = DAILY.map((n, i) => (m === 0 ? n : 1));
    render();
  });
  raidCard.querySelector('#clearMode').addEventListener('click', () => {
    state.counts[state.mode] = RAID_NAMES.map(() => 0);
    render();
  });

  render();
}
