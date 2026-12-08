import {
  AFFIX_STATS, BASE_STATS, DIFFICULTY, GEAR_SLOTS, SOURCE, VERSION, bounded, calculate, cardDetails, cardFits, cardVariants,
  classDetails, classLine, emptyBuild, equipEligibility, equipmentMultiplier, holeRange, isRefinable, itemDetails, makeIndex, maxJob,
  normalizeBuild, slotMatches, spentStats, statBudget, talentIssue, talentLinks, usesTwoHands,
} from './bd-rules.js';
import { artworkMarkup, preloadArtwork } from '../artwork.js';
import { exportBuildPNG } from './bd-export.js';
import { SCORE_REFERENCE, scoreBuild } from './bd-score.js';
import { readerErrorText, readerStatus, readerStatusEvent } from './reading-extension.js';

const manualKey = 'rohans.bd.manual.v1';
const byId = new Intl.Collator('zh-Hant', { numeric: true });
const maxImport = 1024 * 1024;
const clone = value => structuredClone(value);
const html = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const opt = (value, label, selected) => `<option value="${html(value)}"${String(value) === String(selected) ? ' selected' : ''}>${html(label)}</option>`;

let catalogPromise;
function loadCatalog() {
  catalogPromise ??= fetch(new URL('../data/catalog.json', import.meta.url)).then(async response => {
    if (!response.ok) throw new Error(`CATALOG ${response.status}`);
    return response.json();
  }).catch(error => { catalogPromise = undefined; throw error; });
  return catalogPromise;
}

export async function mountBD(root, ctx = {}) {
  const t = ctx.t ?? ((traditional, simplified) => ctx.lang === 'cn' ? simplified ?? traditional : traditional);
  const artworkReady = preloadArtwork().catch(() => {});
  let catalog;
  let catalogUnavailable = false;
  try { catalog = ctx.catalog ?? await loadCatalog(); }
  catch { catalog = {}; catalogUnavailable = true; }
  const index = makeIndex(catalog);
  const simple = /^(?:cn|zh-cn|zh-hans|simplified|简体)/i.test(ctx.lang ?? '');
  const locale = simple ? 'zh-CN' : 'zh-TW';
  const label = (row, fallback = '—') => t(row?.name ?? row?.nameEn ?? fallback, simple ? row?.nameCn ?? row?.nameCN ?? row?.nameSc : undefined);
  const cardLabel = card => card?.name ?? t('卡片名稱待核對', '卡片名称待核对');
  const cardOption = (card, selected) => `<option value="${html(card.id)}" data-no-translate${String(card.id) === String(selected) ? ' selected' : ''}${card.registeredOnly ? ' disabled' : ''}>${html(cardLabel(card))}</option>`;
  const number = (value, format) => value == null || !Number.isFinite(value) ? '—' : new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2, ...(format === 'percent' ? { style: 'percent' } : {}),
  }).format(value);
  const scoreDateFormat = new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Taipei', dateStyle: 'medium', timeStyle: 'short' });
  const slotLabels = {
    weapon: t('武器'), shield: t('副手'), head_top: t('頭上', '头上'), head_mid: t('頭中', '头中'), head_low: t('頭下', '头下'),
    armor: t('鎧甲', '铠甲'), garment: t('披肩'), shoes: t('鞋子'), acc1: t('飾品一', '饰品一'), acc2: t('飾品二', '饰品二'),
  };
  const qualities = [t('普通'), t('優良', '优良'), t('稀有'), t('史詩', '史诗'), t('傳說', '传说')];
  const baseLabels = { str: t('力量'), agi: t('敏捷'), vit: t('體力', '体力'), int: t('智力'), dex: t('靈巧', '灵巧'), luk: t('幸運', '幸运') };
  const metrics = [
    ['maxHp', t('最大生命')], ['atk', t('近戰 ATK', '近战 ATK')], ['atkRanged', t('遠程 ATK', '远程 ATK')], ['matk', 'MATK'],
    ['def', t('裝備 DEF', '装备 DEF')], ['armor', t('護甲', '护甲')], ['critChance', t('暴擊率', '暴击率'), 'percent'], ['critMult', t('暴擊倍率', '暴击倍率'), 'percent'],
    ['flee', t('閃避率', '闪避率'), 'percent'], ['damageReduction', t('自身減傷', '自身减伤'), 'percent'], ['haste', t('急速'), 'percent'], ['doubleChance', t('雙重施放', '双重施放'), 'percent'],
    ['damageMult', t('傷害倍率', '伤害倍率'), 'percent'], ['regen', t('每秒回復', '每秒回复')], ['potionMult', t('藥水治療', '药水治疗'), 'percent'], ['expMult', t('經驗倍率', '经验倍率'), 'percent'],
    ['discovery', t('尋寶率加成', '寻宝率加成'), 'percent'],
    ['stageJobDamage', t('職業倍率（非副本）', '职业倍率（非副本）'), 'percent'],
    ['raidJobDamage', t('職業倍率（副本）', '职业倍率（副本）'), 'percent'],
    ['extraStartingSkillPicks', t('開場追加選技（PvE）', '开场追加选技（PvE）')],
    ['revives', t('滿血復活（PvE）', '满血复活（PvE）')],
    ['pvpRevives', t('復活（對人戰）', '复活（对人战）')],
  ].map(([key, statLabel, format]) => ({ key, label: statLabel, format }));
  const metricLabels = {
    ...Object.fromEntries(metrics.map(entry => [entry.key, entry.label])),
    maxHpPct: t('生命上限', '生命上限'), areaMult: t('範圍', '范围'), speedMult: t('移動速度', '移动速度'),
    castHaste: t('詠唱加速', '咏唱加速'), pierceChance: t('穿透率'), bossUndeadMult: t('對不死王傷害', '对不死王伤害'),
  };
  const affixLabels = { ...baseLabels, crit: t('暴擊率', '暴击率'), pierce: t('穿透'), cd: t('急速'), area: t('範圍', '范围'), hp: t('固定生命'),
    armor: t('護甲', '护甲'), spd: t('移動速度', '移动速度'), flee: t('閃避', '闪避'), dmg: t('傷害', '伤害'), cast: t('詠唱加速', '咏唱加速'),
    regen: t('每秒回復', '每秒回复'), pickup: t('拾取範圍', '拾取范围'), exp: t('經驗', '经验'), zeny: t('卡普拉／金幣', '卡普拉／金币'),
    dodge: t('閃避', '闪避'), skill: t('技能傷害', '技能伤害') };
  affixLabels.crit = t('暴擊率', '暴击率');
  const firstJob = index.classes.has('swordsman') ? 'swordsman' : [...index.classes.keys()][0] ?? 'swordsman';
  let manual;
  let imported;
  let reference;
  let connectedRevision = '';
  let readingCharacter = false;
  let mode = 'manual';
  let side = 'talents';
  let treeJob = firstJob;
  let activeTalent = '';
  let gearSlot = 'weapon';
  let hole = 0;
  let gearSearch = '';
  let cardSearch = '';
  let cardBase = '';
  let editingAffix = 'affixes';
  const gallery = { equipment: 0, cards: 0 };
  let notice = '';
  let exporting = false;
  let drawing = false;
  let redrawRequested = false;

  try {
    const saved = localStorage.getItem(manualKey);
    if (saved) {
      const build = JSON.parse(saved);
      manual = normalizeBuild({ ...build, pet: build.pet ?? null }, index);
    }
  } catch { /* No saved manual build is required. */ }
  manual ??= emptyBuild(firstJob);
  const exampleBuild = ctx.getExampleBuild?.();
  if (exampleBuild) manual = normalizeBuild(exampleBuild, index);
  treeJob = manual.job;

  const current = () => mode === 'character' && imported ? imported : manual;
  const persist = () => {
    if (mode !== 'manual' || exampleBuild) return;
    try { localStorage.setItem(manualKey, JSON.stringify(manual)); }
    catch { notice = t('本機空間不可用，目前配置仍可匯出。', '本机空间不可用，当前配置仍可导出。'); }
  };

  function compare(build) {
    const clean = emptyBuild(build.job);
    clean.level = build.level;
    clean.jobLevel = build.jobLevel;
    clean.rebirth = build.rebirth;
    const basis = mode === 'character' ? reference : clean;
    const baseline = calculate(basis ?? clean, index);
    baseline.stats = { ...baseline.stats, ...basis?.observed };
    return baseline;
  }

  function project(build) {
    const result = calculate(build, index);
    if (mode !== 'character' || !reference || reference.job !== build.job) return result;
    const modelStart = calculate(reference, index).stats;
    for (const [stat, observed] of Object.entries(reference.observed)) {
      if (Number.isFinite(result.stats[stat]) && Number.isFinite(modelStart[stat])) result.stats[stat] = observed + (result.stats[stat] - modelStart[stat]);
    }
    return result;
  }

  function applyCharacter(raw, sessionRevision = '') {
    const candidates = Array.isArray(raw) ? raw : raw?.characters;
    if (Array.isArray(candidates)) {
      if (candidates.length !== 1) {
        notice = t('多角色檔請先在「帳號」匯入，選擇要模擬的目前角色。', '多角色文件请先在「账号」导入，选择要模拟的当前角色。');
        draw();
        return;
      }
      [raw] = candidates;
    }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !(raw.job || raw.promotion)) {
      notice = t('找不到角色資料。請連結帳號選擇目前角色，或選擇你的角色 JSON。', '找不到角色资料。请连接账号选择当前角色，或选择你的角色 JSON。');
      draw();
      return;
    }
    imported = normalizeBuild(raw, index);
    reference = clone(imported);
    connectedRevision = sessionRevision;
    mode = 'character';
    treeJob = imported.job;
    activeTalent = '';
    notice = imported.incomplete ? t('角色已載入，缺少的欄位已標示。', '角色已载入，缺少的字段已标示。') : t('角色基準已載入，模擬變更只留在此頁。', '角色基准已载入，模拟变更只留在此页。');
    draw();
  }

  function optionsForJobs(build) {
    const map = new Map([...index.classes.values()].filter(row => row.rank === 1 || row.baseClassId || (row.rank >= 2 && !row.baseClassId))
      .map(row => [row.id, row]));
    if (!map.has(build.job)) map.set(build.job, classDetails(build.job, index));
    const promotionLabel = rank => rank === 1 ? t('一轉／擴充職業', '一转／扩充职业') : rank === 2 ? t('二轉', '二转') : t('三轉', '三转');
    return [1, 2, 3].map(rank => `<optgroup label="${html(promotionLabel(rank))}">${[...map.values()].filter(row => (row.rank ?? 1) === rank)
      .map(row => opt(row.id, label(row), build.job)).join('')}</optgroup>`).join('');
  }

  function roleCard(build) {
    const job = classDetails(build.job, index);
    return `<section class="panel bd-card bd-character" aria-label="${html(t('角色設定', '角色设置'))}">
      <div class="bd-section-head"><h2>${html(t('角色設定', '角色设置'))}</h2><span class="pill">${html(mode === 'manual' ? t('手動配置', '手动配置') : connectedRevision ? t('HANS 角色') : t('角色快照'))}</span></div>
      <div class="bd-class-badge">${artworkMarkup('classes', job, { size: 34 })}<strong>${html(label(job))}</strong></div>
      <div class="bd-mode"><button class="button${mode === 'manual' ? ' primary' : ''}" type="button" data-action="manual">${html(t('手動建立', '手动建立'))}</button>
      <button class="button${mode === 'character' ? ' primary' : ''}" type="button" data-action="character">${html(t('讀取目前角色', '读取当前角色'))}</button></div>
      <button class="button bd-import-button" data-action="import" type="button">${html(t('匯入本機角色 JSON', '导入本机角色 JSON'))}</button><input type="file" accept=".json,application/json" data-role="file" hidden>
      <label class="bd-field">${html(t('配置名稱', '配装名称'))}<input maxlength="60" type="text" data-field="name" value="${html(build.name)}" placeholder="${html(t('我的配置', '我的配装'))}"></label>
      <label class="bd-field">${html(t('職業與轉職', '职业与转职'))}<select data-field="job">${optionsForJobs(build)}</select></label>
      <div class="bd-levels"><label class="bd-field">Base Lv<input type="number" min="1" max="99" data-field="level" value="${build.level}"></label>
      <label class="bd-field">Job Lv<input type="number" min="1" max="${maxJob(build.job, index) ?? 70}" data-field="jobLevel" value="${build.jobLevel}"></label></div>
      <div class="bd-levels"><label class="bd-field">${html(t('轉生次數', '转生次数'))}<input type="number" min="0" max="10" data-field="rebirth" value="${build.rebirth}"></label>
      <label class="bd-field">${html(t('角色性別', '角色性别'))}<select data-field="gender">${opt('', t('未設定', '未设置'), build.gender)}${opt('m', t('男性'), build.gender)}${opt('f', t('女性'), build.gender)}</select></label></div>
      ${petFields(build)}
      <button type="button" class="button bd-reset" data-action="reset">${html(mode === 'manual' ? t('清空配置', '清空配装') : t('還原角色基準', '恢复角色基准'))}</button>
    </section>`;
  }

  function petFields(build) {
    const pet = build.pet;
    const details = pet && index.pets.get(pet.id);
    return `<details class="bd-status"${pet ? ' open' : ''}>
      <summary>${html(t('寵物', '宠物'))}${pet ? ' · ' + html(label(details, pet.id)) : ''}</summary>
      <label class="bd-field">${html(t('出戰寵物', '出战宠物'))}<select data-pet="id">
        ${build.pet === undefined ? opt('', t('資料未提供', '资料未提供'), '') : ''}
        ${opt('none', t('不攜帶', '不携带'), build.pet === null ? 'none' : pet?.id)}
        ${pet && !index.pets.has(pet.id) ? opt(pet.id, pet.id, pet.id) : ''}
        ${[...index.pets.values()].map(row => opt(row.id, label(row), pet?.id)).join('')}
      </select></label>
      ${pet ? `<div class="bd-levels">
        <label class="bd-field">${html(t('親密度', '亲密度'))}<input type="number" min="0" max="1000" data-pet="intimacy" value="${pet.intimacy ?? ''}"></label>
        <label class="bd-field">${html(t('周目'))}<input type="number" min="1" max="6" data-pet="lap" value="${pet.lap ?? ''}"></label></div>
        <label class="bd-field">${html(t('寵物飾品', '宠物饰品'))}<select data-pet="acc"${details && !details.accessoryId ? ' disabled' : ''}>
          ${pet.acc == null ? opt('', t('資料未提供', '资料未提供'), '') : ''}
          ${opt('0', t('未裝備', '未装备'), pet.acc === false ? '0' : '')}
          ${opt('1', t('已裝備', '已装备'), pet.acc === true ? '1' : '')}
        </select></label>` : ''}
    </details>`;
  }

  function scoreContext(build) {
    const original = mode === 'character' ? reference?.sourceGs : undefined;
    const score = scoreBuild(build, index, mode === 'character' ? reference : undefined);
    const source = original ? [original.label, original.capturedAt && `${scoreDateFormat.format(new Date(original.capturedAt))} UTC+8`].filter(Boolean).join(' · ') : '';
    return { ...score, original, source };
  }

  function gearScorePanel(build) {
    const score = scoreContext(build);
    const title = score.status === 'partial'
      ? t('已核對的 GS 小計', '已核对的 GS 小计')
      : score.status === 'original' ? t('目前配裝 GS', '当前配装 GS') : t('目前配裝 GS 試算', '当前配装 GS 试算');
    const note = {
      original: t('此分數來自原始角色快照。', '此分数来自原始角色快照。'),
      delta: t('按遊戲規則計算這次配裝變動的差值。', '按游戏规则计算这次配装改动的差值。'),
      calculated: t('依目前版本的裝備、卡片與寵物規則計算。', '依当前版本的装备、卡片与宠物规则计算。'),
      partial: t('有評分資料缺失，小計僅供參考。', '有评分资料缺失，小计仅供参考。'),
      unavailable: t('此職業的評分規則尚未核對。', '该职业的评分规则尚未核对。'),
    }[score.status];
    const issues = { tier: t('裝備品級', '装备品级'), item: t('裝備效果', '装备效果'), skill: t('技能詞綴', '技能词缀'),
      card: t('卡片效果', '卡片效果'), invalid: t('穿戴限制'), pet: t('出戰寵物', '出战宠物'), snapshot: t('完整裝備資料', '完整装备资料') };
    const delta = score.status === 'delta' && `${score.delta >= 0 ? '+' : ''}${number(score.delta)}`;
    return `<section class="bd-status bd-score" data-bd-score data-score-status="${score.status}" aria-label="${html(title)}">
      <div class="bd-section-head"><strong>${html(title)}</strong><b data-bd-current-score>${number(score.points)}</b></div>
      ${score.original ? `<div class="bd-score-reference"><span>${html(t('遊戲快照 GS', '游戏快照 GS'))}</span><b data-bd-gs-value>${number(score.original.value)}</b>
        ${delta ? `<span class="bd-score-delta" data-bd-gs-delta>${html(delta)}</span>` : ''}</div>` : '<span data-bd-gs-value hidden>—</span>'}
      ${score.source ? `<p class="bd-caption muted" data-bd-gs-source>${html(score.source)}</p>` : ''}
      <p class="bd-caption muted" data-bd-gs-note>${html(note)}${score.status === 'partial' ? ` ${html(score.issues.map(issue => issues[issue]).filter(Boolean).join('、'))}。` : ''}</p>
      <a class="bd-caption" href="${SCORE_REFERENCE}" target="_blank" rel="noopener noreferrer">${html(VERSION)}</a></section>`;
  }

  function numericOverview(build, calculated, baseline) {
    const sourceNote = mode === 'character' && Object.keys(reference?.observed ?? {}).length
      ? (reference.job === build.job ? t('以實機面板加上可核對的變化。其餘欄位按同規則試算。', '以实机面板加上可核对的变化。其余字段按同规则试算。')
        : t('已更換職業，模擬面板按新職業的已核對規則試算。', '已更换职业，模拟面板按新职业的已核对规则试算。'))
      : mode === 'character' ? t('此角色來源未提供實機面板，基準為匯入配置的試算。', '此角色来源未提供实机面板，基准为导入配装的试算。')
        : t('基準為同職業未配置素質及裝備的面板。', '基准为同职业未配置素质及装备的面板。');
    const messages = [...new Set(calculated.messages)];
    const gaps = calculated.sourceGaps.length;
    return `<aside class="panel bd-card bd-results" aria-label="${html(t('最終屬性', '最终属性'))}">
      <div class="bd-section-head"><h2>${html(t('最終屬性', '最终属性'))}</h2><span class="pill">${html(t('即時試算', '实时试算'))}</span></div>
      <p class="bd-caption muted">${html(sourceNote)}</p>
      ${gearScorePanel(build)}
      <table class="bd-metrics"><thead><tr><th>${html(t('屬性', '属性'))}</th><th>${html(t('基準', '基准'))}</th><th>${html(t('模擬', '模拟'))}</th><th>${html(t('差值'))}</th></tr></thead>
      <tbody>${metrics.map(({ key, label: statLabel, format }) => {
        const final = calculated.stats[key];
        const start = baseline.stats[key];
        const change = start == null || final == null ? null : final - start;
        const status = change > 1e-9 ? 'gain' : change < -1e-9 ? 'loss' : 'zero';
        return `<tr><th scope="row">${html(statLabel)}</th><td>${number(start, format)}</td><td data-bd-metric="${key}">${number(final, format)}</td><td class="${status}">${change > 1e-9 ? '+' : ''}${number(Math.abs(change) < 1e-9 && change != null ? 0 : change, format)}</td></tr>`;
      }).join('')}</tbody></table>
      ${messages.length ? `<details class="bd-status" open><summary>${html(t('未生效的條件', '未生效的条件'))} · ${messages.length}</summary><ul>${messages.map(message => `<li>${html(issueLabel(message))}</li>`).join('')}</ul></details>` : ''}
      ${gaps ? `<details class="bd-status" open><summary>${html(t('資料缺口', '数据缺口'))} · ${gaps}</summary><ul>${calculated.sourceGaps.map(message => `<li>${html(issueLabel(message))}</li>`).join('')}</ul></details>` : ''}
      ${calculated.skillBonuses.size || calculated.skillEffects.size ? `<details class="bd-status"><summary>${html(t('技能加成'))}</summary><ul>${[...new Set([...calculated.skillBonuses.keys(), ...calculated.skillEffects.keys()])].map(id => {
        const effects = { ...calculated.skillEffects.get(id) };
        if (calculated.skillBonuses.has(id)) effects.dmg = calculated.skillBonuses.get(id);
        const skill = index.skills.get(id) ?? { id };
        return `<li class="bd-effect-row">${artworkMarkup('skills', skill, { size: 21 })}<span>${html(label(skill, id))} · ${html(skillEffectText(effects))}</span></li>`;
      }).join('')}</ul></details>` : ''}
      <p class="bd-caption muted">${html(t('面板試算已核對的常駐屬性。情境觸發與實戰 DPS 尚未納入。', '面板试算已核对的常驻属性。情境触发与实战 DPS 尚未纳入。'))}</p>
    </aside>`;
  }

  function issueLabel(message) {
    const [type, key] = message.split(':');
    if (type === 'job') return t('該職業的基礎面板尚未核對。', '该职业的基础面板尚未核对。');
    if (type === 'pet') return t('寵物親密度、周目或飾品資料未填齊。', '宠物亲密度、周目或饰品资料未填齐。');
    if (type === 'snapshot') return t('角色快照未包含完整素質、天賦或裝備。未提供的欄位以手動初值呈現。', '角色快照未包含完整素质、天赋或装备。未提供的字段以手动初始值显示。');
    if (type === 'card') return `${slotLabels[key] ?? key} · ${t('卡片限制或特殊效果待核對', '卡片限制或特殊效果待核对')}`;
    if (type === 'equip') return `${slotLabels[key] ?? key} · ${t('部位／職業限制，或裝備數值尚未完整', '部位／职业限制，或装备数据尚未完整')}`;
    if (type === 'talent') return `${label(index.talents.get(key), key)} · ${t('前置條件或效果尚未完整', '前置条件或效果尚未核对')}`;
    if (type === 'inactive') return `${label(index.talents.get(key), key)} · ${t('目前裝備未達條件', '当前装备未达条件')}`;
    return t('部分手動輸入的效果只能自選欄位計算。', '部分手动输入效果需选择可计算字段。');
  }

  function statsControls(build, result) {
    return `<div class="bd-block"><div class="bd-section-head"><h3>${html(t('素質點數', '素质点数'))}</h3><span class="pill">${html(t('剩餘', '剩余'))} ${result.remainingStats} / ${statBudget(build.level, build.rebirth)}</span></div>
      <div class="bd-statgrid">${BASE_STATS.map(key => `<label class="bd-stat"><span class="bd-stat-name">${artworkMarkup('stats', { id: key, name: baseLabels[key] }, { size: 19 })}<span><b>${key.toUpperCase()}</b> ${html(baseLabels[key])}</span></span>
      <input type="number" min="1" max="150" data-stat="${key}" value="${build.stats[key]}" aria-label="${html(baseLabels[key])}">
      <small>${html(t('附加', '附加'))} ${number(result.stats[key] - build.stats[key])}</small></label>`).join('')}</div></div>`;
  }

  function talentReason(issue) {
    return ({ job: t('此角色未包含該職業樹。', '此角色未包含该职业树。'), points: t('天賦點數不足。', '天赋点数不足。'), rank: t('已達此天賦等級上限。', '已达此天赋等级上限。'),
      branch: t('轉職後的職業天賦限同一分支。', '转职后的职业天赋限同一分支。'), path: t('同組路線只能擇一。', '同组路线只能择一。'),
      row: t('前排天賦尚未達點數門檻。', '前排天赋尚未点够。'), requires: t('須先將前置天賦點滿。', '须先将前置天赋点满。') })[issue] ?? '';
  }

  function treeContent(build, result) {
    const ancestors = classLine(build.job, index);
    if (!ancestors.includes(treeJob)) treeJob = build.job;
    const detected = [...index.talents.values()].filter(node => node.classId === treeJob);
    const groups = [...new Set(detected.map(node => node.branch))].sort((a, b) => a - b);
    const job = classDetails(treeJob, index);
    const used = detected.reduce((total, node) => total + (build.talents[node.id] ?? 0), 0);
    const available = treeJob === build.job ? build.jobLevel : maxJob(treeJob, index);
    const inactive = new Set(result.messages.filter(key => key.startsWith('inactive:')).map(key => key.slice(9)));
    const renderBranch = branch => {
      const nodes = detected.filter(node => node.branch === branch);
      const rows = Math.max(1, ...nodes.map(node => Number(node.row) + 1));
      const cols = Math.max(4, ...nodes.map(node => Math.ceil(Number(node.col)) + 1));
      const points = node => [(Number(node.col) + .5) / cols * 100, (Number(node.row) + .5) / rows * 100];
      const positions = new Map(nodes.map(node => [node.id, node]));
      const links = nodes.flatMap(node => talentLinks(node).map(id => positions.get(id)).filter(Boolean).map(parent => {
        const [x, y] = points(parent), [ex, ey] = points(node);
        return `<path d="M${x} ${y}V${(y + ey) / 2}H${ex}V${ey}"/>`;
      }));
      return `<section class="bd-branch"><h4>${html(label(job.branches?.[branch], `${t('分支')} ${Number(branch) + 1}`))}</h4>
        <div class="bd-tree" style="--rows:${rows};--columns:${cols}"><svg class="bd-tree-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${links.join('')}</svg>
        ${nodes.map(node => {
          const [x, y] = points(node);
          const rank = build.talents[node.id] ?? 0;
          const name = label(node);
          const effect = node.description ?? node.desc ?? (effectsText(node.stats) || skillEffectText(node.modifications));
          return `<button type="button" class="bd-node${rank ? ' has-rank' : ''}${activeTalent === node.id ? ' selected' : ''}${inactive.has(node.id) ? ' inactive' : ''}" style="--x:${x}%;--y:${y}%" aria-label="${html(name)} ${rank}/${node.maxRank}" title="${html(`${name} · ${rank}/${node.maxRank}${effect ? `\n${effect}` : ''}`)}" data-talent="${html(node.id)}">${artworkMarkup('talents', node, { size: 25 })}<span class="bd-node-name">${html(Array.from(name).slice(0, 2).join(''))}</span><small>${rank}/${node.maxRank}</small></button>`;
        }).join('')}</div></section>`;
    };
    const selected = index.talents.get(activeTalent);
    const selectedNode = selected?.classId === treeJob ? selected : null;
    return `<div class="bd-block"><div class="bd-section-head"><h3>${html(t('天賦樹', '天赋树'))}</h3><span class="pill">${used} / ${available ?? '—'} ${html(t('已用', '已用'))}</span></div>
      <div class="bd-treejobs">${ancestors.map(id => {
        const cls = classDetails(id, index);
        return `<button type="button" class="button${id === treeJob ? ' primary' : ''}" data-tree="${html(id)}">${artworkMarkup('classes', cls, { size: 19 })}${html(label(cls))}</button>`;
      }).join('')}</div>
      ${groups.length ? `<div class="bd-branches">${groups.map(renderBranch).join('')}</div>` : `<p class="bd-empty">${html(t('目前沒有可用的職業天賦資料。', '目前没有可用的职业天赋数据。'))}</p>`}
      ${selectedNode ? talentCard(selectedNode, build, inactive) : `<div class="bd-talent-detail muted" aria-live="polite">${html(t('選擇天賦節點查看效果、前置及點數。', '选择天赋节点查看效果、前置及点数。'))}</div>`}</div>`;
  }

  function effectsText(map) {
    return Object.entries(map ?? {}).filter(([, value]) => Number.isFinite(value)).map(([key, value]) => {
      const percent = !BASE_STATS.includes(key) && !['atk', 'matk', 'def', 'maxHp', 'armor', 'regen', 'regenMoving', 'regenStill', 'extraProjectiles', 'revives'].includes(key);
      return `${metricLabels[key] ?? baseLabels[key] ?? key} ${value > 0 ? '+' : ''}${number(value, percent ? 'percent' : undefined)}`;
    }).join(' · ');
  }

  function skillEffectText(map) {
    const names = { dmg: t('傷害', '伤害'), cd: t('冷卻', '冷却'), cast: t('詠唱', '咏唱'), area: t('範圍', '范围'), reach: t('距離', '距离'),
      areaOrReach: t('範圍／距離', '范围／距离'), duration: t('持續時間', '持续时间'), speed: t('速度'), count: t('數量', '数量'),
      splashR: t('濺射距離', '溅射距离') };
    return Object.entries(map ?? {}).filter(([, value]) => Number.isFinite(value)).map(([type, value]) =>
      `${names[type] ?? type} ${value > 0 ? '+' : ''}${number(value, ['count','splashR'].includes(type) ? undefined : 'percent')}`).join(' · ');
  }

  function talentCard(node, build, inactive) {
    const rank = build.talents[node.id] ?? 0;
    const requirements = talentLinks(node).map(id => label(index.talents.get(id), id));
    const issue = talentIssue(node, { ...build.talents, [node.id]: rank + 1 }, build, index);
    const description = node.description ?? node.desc ?? (effectsText(node.stats) || skillEffectText(node.modifications));
    const weapon = node.weapons?.map(key => weaponLabels[key] ?? key).join('／');
    const learned = node.learn ? label(index.skills.get(String(node.learn)), String(node.learn)) : '';
    return `<div class="bd-talent-detail" aria-live="polite"><div class="bd-talent-copy">${artworkMarkup('talents', node, { size: 34 })}<div><b>${html(label(node))}</b><p>${html(description || (learned ? `${t('學習', '学习')} ${learned}` : t('面板效果待核對', '面板效果待核对')))}</p>
      ${requirements.length ? `<small>${html(t('前置點滿', '前置点满'))} ${html(requirements.join('、'))}</small>` : ''}
      ${node.rowRequirement ? `<small>${html(t('前排點數', '前排点数'))} ${node.rowRequirement}</small>` : ''}
      ${weapon ? `<small>${html(t('武器條件', '武器条件'))} ${html(weapon)}</small>` : ''}${node.needsShield ? `<small>${html(t('需要裝備盾牌', '需要装备盾牌'))}</small>` : ''}
      ${inactive.has(node.id) ? `<small class="bd-warn">${html(t('目前裝備未達啟用條件。', '当前装备未达启用条件。'))}</small>` : ''}
      ${issue && rank < node.maxRank ? `<small class="bd-warn">${html(talentReason(issue))}</small>` : ''}</div></div>
      <div class="bd-stepper"><button type="button" class="button" data-action="talent-minus"${rank <= 0 ? ' disabled' : ''} aria-label="${html(t('減少天賦', '减少天赋'))}">−</button><b>${rank}/${node.maxRank}</b>
      <button type="button" class="button primary" data-action="talent-plus"${rank >= node.maxRank || issue ? ' disabled' : ''} aria-label="${html(t('增加天賦', '增加天赋'))}">+</button></div></div>`;
  }

  const weaponLabels = { 단검: t('短劍', '短剑'), 너클: t('拳套'), 채찍: t('鞭子'), 악기: t('樂器', '乐器'), 책: t('書', '书'), 롯드: t('法杖'), 클럽: t('鈍器', '钝器'), 검: t('單手劍', '单手剑'), 창: t('單手矛', '单手矛'), 도끼: t('單手斧', '单手斧'), 활: t('弓'), 권총: t('手槍', '手枪'), 라이플: t('來福槍', '来福枪'), 카타르: t('拳刃'), 수리검: t('飛鏢', '飞镖'), 샷건: t('霰彈槍', '霰弹枪'), 양손검: t('雙手劍', '双手剑'), 양손창: t('雙手矛', '双手矛'), 양손도끼: t('雙手斧', '双手斧') };

  function filteredGear(build) {
    const needle = gearSearch.toLocaleLowerCase(locale).trim();
    return [...index.gear.values()].map(row => itemDetails(row.id, index)).filter(item => item && slotMatches(item, gearSlot, build, index) &&
      (!needle || `${item.name} ${item.nameEn ?? ''} ${item.id}`.toLocaleLowerCase(locale).includes(needle))).sort((a, b) =>
      Number(!!equipEligibility(a, gearSlot, build, index)) - Number(!!equipEligibility(b, gearSlot, build, index)) || byId.compare(a.name, b.name));
  }

  function artGallery(kind, rows, selected) {
    if (!rows.length) return '';
    const shown = gallery[kind];
    return `<div class="bd-gallery"><button type="button" class="button" data-gallery="${kind}" aria-expanded="${!!shown}" aria-controls="bd-gallery-${kind}">${html(t('圖示清單', '图示清单'))} · ${rows.length}</button>
      <div class="bd-gallery-content" id="bd-gallery-${kind}"${shown ? '' : ' hidden'}>${shown ? `<div class="bd-gallery-grid">${rows.slice(0, shown).map(row => {
        const artwork = kind === 'equipment' ? { ...row, slot: gearSlot } : row;
        const title = kind === 'cards' ? cardLabel(row) : label(row);
        return `<button type="button" class="bd-gallery-item" data-gallery-kind="${kind}" data-gallery-id="${html(row.id)}" aria-pressed="${String(row.id) === String(selected)}" title="${html(title)}">${artworkMarkup(kind, artwork, { size: 29 })}<span${kind === 'cards' ? ' data-no-translate' : ''}>${html(title)}</span></button>`;
      }).join('')}</div>${shown < rows.length ? `<button type="button" class="button" data-gallery-more="${kind}">${html(t('顯示更多', '显示更多'))}</button>` : ''}` : ''}</div></div>`;
  }

  function gearContent(build, result) {
    const config = build.equipment[gearSlot];
    const item = config && itemDetails(config.id, index);
    const choices = filteredGear(build);
    const entries = new Map(choices.map(choice => [choice.id, choice]));
    if (item && !entries.has(item.id)) entries.set(item.id, item);
    return `<div class="bd-block"><div class="bd-section-head"><h3>${html(t('裝備欄位', '装备栏位'))}</h3><span class="pill">${Object.keys(build.equipment).length} / ${GEAR_SLOTS.length}</span></div>
      <div class="bd-slot-grid">${GEAR_SLOTS.map(slot => {
        const gear = build.equipment[slot];
        const row = gear ? itemDetails(gear.id, index) : null;
        const art = gear ? artworkMarkup('equipment', { ...row, id: gear.id, slot }, { size: 34 })
          : artworkMarkup('slots', { id: slot, slot, name: slotLabels[slot] }, { size: 34, className: 'bd-empty-slot-art' });
        const cards = (gear?.cards ?? []).filter(Boolean).map(id => cardDetails(id, index) ?? { id });
        return `<button type="button" class="bd-slot${gearSlot === slot ? ' selected' : ''}" data-slot="${slot}">${art}<span class="bd-slot-copy"><small>${html(slotLabels[slot])}</small><b>${html(label(row, gear ? `#${gear.id}` : t('空欄位', '空栏位')))}</b></span>${cards.length ? `<span class="bd-slot-cards">${cards.map(card => artworkMarkup('cards', card, { size: 17 })).join('')}</span>` : ''}</button>`;
      }).join('')}</div></div>
      <div class="bd-block"><div class="bd-section-head"><h3>${html(slotLabels[gearSlot])}</h3>${item ? `<button type="button" class="button" data-action="remove-gear">${html(t('卸下'))}</button>` : ''}</div>
      <div class="bd-gear-picker"><label class="bd-field">${html(t('搜尋名稱或編號', '搜索名称或编号'))}<input type="search" maxlength="60" data-field="gearSearch" value="${html(gearSearch)}" placeholder="${html(t('輸入關鍵字', '输入关键词'))}"></label>
      <label class="bd-field">${html(t('裝備圖鑑', '装备图鉴'))}<select data-field="equip">${opt('', t('選擇裝備', '选择装备'), config?.id)}${[...entries.values()].map(choice => {
        const issue = equipEligibility(choice, gearSlot, build, index);
        return opt(choice.id, `${label(choice)}${issue ? ' · ' + t('限制') : ''}`, config?.id);
      }).join('')}</select></label></div>
      ${artGallery('equipment', [...entries.values()], config?.id)}
      ${config && item ? gearEditor(build, config, item) : config ? `<p class="bd-empty">${html(t('此裝備的版本資料缺失。保留原始編號，選擇其他裝備即可試算。', '此装备的版本数据缺失。保留原编号，选择其他装备即可试算。'))}</p>` : ''}</div>
      ${result.setBonuses.length ? `<section class="bd-block"><h3>${html(t('套裝', '套装'))}</h3><div class="bd-set-list">${result.setBonuses.map(set => `<div>${artworkMarkup('sets', set, { size: 23 })}<b>${html(set.name)}</b><span>${set.pieces} / ${set.total}${set.tier ? ` · T${set.tier}+` : ''}</span><small>${set.thresholds.length ? `${html(t('已生效件數', '已生效件数'))} ${set.thresholds.join('、')}` : html(t('件數未達門檻', '件数未达门槛'))}</small></div>`).join('')}</div></section>` : ''}`;
  }

  function gearEditor(build, config, item) {
    const [minHoles, maxHoles] = holeRange(item, config.quality);
    const assigned = bounded(config.holes, minHoles, maxHoles);
    hole = Math.max(0, Math.min(hole, assigned - 1));
    const aff = editingAffix === 'affixes' ? config.affixes : [config[editingAffix]].filter(Boolean);
    const pick = id => Array.from({ length: id + 1 }, (_, i) => i);
    return `<div class="bd-gear-title">${artworkMarkup('equipment', { ...item, slot: gearSlot }, { size: 42 })}<div><b>${html(label(item))}</b><small>${html(weaponLabels[item.weaponType] ?? item.kind ?? slotLabels[gearSlot])} · ${html(t('裝備強化倍率', '装备强化倍率'))} ×${number(equipmentMultiplier(item, config))}</small></div></div>
      <div class="bd-gear-inputs"><label class="bd-field">${html(t('品級', '品级'))}<select data-gear="tier"${item.starter ? ' disabled' : ''}>${pick(10).map(i => opt(i, i === 0 ? t('待填') : `T${i}`, config.tier)).join('')}</select></label>
      <label class="bd-field">${html(t('品質', '品质'))}<select data-gear="quality"${item.starter ? ' disabled' : ''}>${qualities.map((name, i) => opt(i, name, config.quality)).join('')}</select></label>
      <label class="bd-field">${html(t('精煉 +N', '精炼 +N'))}<select data-gear="refine"${isRefinable(item) ? '' : ' disabled'}>${pick(10).map(i => opt(i, `+${i}`, config.refine)).join('')}</select></label>
      <label class="bd-field">${html(t('升星'))}<select data-gear="star"${item.starter ? ' disabled' : ''}>${pick(10).map(i => opt(i, `★${i}`, config.star)).join('')}</select></label>
      <label class="bd-field">${html(t('副本品級', '副本品级'))}<select data-gear="raidGrade"${item.starter ? ' disabled' : ''}>${opt(0, t('否'), Number(config.raidGrade))}${opt(1, t('是'), Number(config.raidGrade))}</select></label>
      <label class="bd-field">${html(t('難度詞綴', '难度词缀'))}<select data-gear="difficulty"${item.starter ? ' disabled' : ''}>${DIFFICULTY.map((name, i) => opt(i, name, config.difficulty)).join('')}</select></label></div>
      <div class="bd-subpanel"><div class="bd-section-head"><h4>${html(t('卡孔與插卡', '卡孔与插卡'))}</h4><label class="bd-inline-field">${html(t('卡孔數', '卡孔数'))}<select data-gear="holes"${maxHoles === minHoles ? ' disabled' : ''}>${Array.from({ length: maxHoles - minHoles + 1 }, (_, i) => opt(minHoles + i, minHoles + i, assigned)).join('')}</select></label></div>
      ${assigned ? `<div class="bd-holes">${Array.from({ length: assigned }, (_, i) => {
        const savedId = config.cards[i];
        const card = savedId && cardDetails(savedId, index);
        const art = savedId ? artworkMarkup('cards', card ?? { id: savedId }, { size: 19 }) : artworkMarkup('slots', { id: 'card', slot: 'card' }, { size: 19 });
        return `<button type="button" class="button${i === hole ? ' primary' : ''}" data-hole="${i}"${savedId ? ` title="${html(`${cardLabel(card)} · ${t('編號', '编号')} ${savedId}`)}"` : ''}>${art}${savedId ? `<span data-no-translate>${html(cardLabel(card))}</span>` : `${html(t('空孔'))} ${i + 1}`}</button>`;
      }).join('')}</div>${cardEditor(config, item)}` : `<p class="bd-caption muted">${html(t('這件裝備目前沒有空間插卡。', '这件装备目前没有空间插卡。'))}</p>`}</div>
      <div class="bd-subpanel"><div class="bd-section-head"><h4>${html(t('詞綴與洗鍊', '词缀与洗炼'))}</h4><select data-field="affixType">${opt('affixes', t('原有／洗鍊詞綴', '原有／洗炼词缀'), editingAffix)}${opt('engraving', t('遠征刻印', '远征刻印'), editingAffix)}${opt('difficultyAffix', t('難度專屬詞綴', '难度专属词缀'), editingAffix)}</select></div>
      ${aff.length ? `<ul class="bd-affix-list">${aff.map((entry, i) => `<li><span>${html(affixLabels[entry.stat] ?? entry.stat)} ${html(entry.skill ? label(index.skills.get(entry.skill), entry.skill) : '')} ${html(formatAffix(entry))}</span><button type="button" class="button" data-affix-remove="${i}">${html(t('移除'))}</button></li>`).join('')}</ul>` : ''}
      ${config.quality !== 4 && editingAffix === 'affixes' ? `<p class="bd-caption muted">${html(t('可模擬已有詞綴。遊戲中的洗鍊只開放傳說裝備。', '可模拟已有词缀。游戏中的洗炼只开放传说装备。'))}</p>` : ''}
      ${!item.starter && (editingAffix !== 'engraving' || config.quality === 4) && (editingAffix !== 'difficultyAffix' || config.difficulty) ? affixForm('equipment') : ''}</div>`;
  }

  function cardEditor(config, item) {
    const needle = cardSearch.normalize('NFKC').toLocaleLowerCase(locale).trim();
    const list = [...index.cards.values()].filter(row => Number(row.id) < 1000000).map(row => cardDetails(row.id, index)).filter(card => cardFits(card, item) &&
      (!needle || [card.name, card.name && t(card.name), card.nameEn, card.id].join(' ').normalize('NFKC').toLocaleLowerCase(locale).includes(needle)));
    const selected = cardBase || (config.cards[hole] ? String(Number(config.cards[hole]) % 1000000) : '');
    const variants = selected ? cardVariants(selected, index).filter(card => cardFits(card, item)) : [];
    const card = config.cards[hole] ? cardDetails(config.cards[hole], index) : null;
    if (card?.registeredOnly && selected === String(Number(card.id) % 1000000)) variants.push(card);
    const multiplier = Number.isFinite(card?.effectMultiplier) ? ` · ${t('效果倍率')} ×${number(card.effectMultiplier)}` : '';
    const discovery = card?.discoveryBonus ? ` · ${t('尋寶率', '寻宝率')} +${number(card.discoveryBonus, 'percent')}` : '';
    const effectNote = card?.extraStartingSkillPick
      ? t('開場多選一次技能。多張波利卡只算一次，10 轉角色可再加一次。', '开场多选一次技能。多张波利卡只算一次，10 转角色可再加一次。')
      : card?.hasTriggeredEffect ? t('觸發效果視戰鬥情境而定', '触发效果视战斗情境而定')
      : card && !card.full ? t('部分卡片效果待核對', '部分卡片效果待核对') : '';
    return `<div class="bd-card-controls"><label class="bd-field">${html(t('搜尋卡片', '搜索卡片'))}<input type="search" data-field="cardSearch" maxlength="40" value="${html(cardSearch)}"></label>
      <label class="bd-field">${html(t('可插卡片'))}<select data-field="cardBase">${opt('', t('選擇卡片', '选择卡片'), selected)}${list.map(choice => cardOption(choice, selected)).join('')}</select></label>
      <label class="bd-field">${html(t('周目／強化', '周目／强化'))}<select data-field="cardVariant"${variants.length ? '' : ' disabled'}>${opt('', t('選擇插入', '选择插入'), config.cards[hole])}${variants.map(variant => cardOption(variant, config.cards[hole])).join('')}</select></label>
      <button class="button" type="button" data-action="remove-card"${card || config.cards[hole] ? '' : ' disabled'}>${html(t('拔卡'))}</button></div>
      ${artGallery('cards', list, selected)}
      ${card ? `<div class="bd-gear-title">${artworkMarkup('cards', card, { size: 36 })}<p class="bd-caption muted"><span data-no-translate>${html(cardLabel(card))}</span>${html(multiplier)}${effectsText(card.stats) ? ` · ${html(effectsText(card.stats))}` : ''}${html(discovery)}${effectNote ? ` · ${html(effectNote)}` : ''}</p></div>` : ''}
      ${card?.notes?.length ? `<details class="bd-status"><summary>${html(t('卡片效果說明', '卡片效果说明'))}</summary><ul>${card.notes.map(note => `<li>${html(t(note))}</li>`).join('')}</ul></details>` : ''}`;
  }

  function formatAffix(entry) {
    const flat = BASE_STATS.includes(entry.stat) || ['hp', 'armor', 'regen'].includes(entry.stat);
    return `${entry.value > 0 ? '+' : ''}${number(entry.value, flat ? undefined : 'percent')}`;
  }

  function affixForm(target) {
    return `<form class="bd-affix-form" data-affix-target="${target}"><label class="bd-field">${html(t('屬性', '属性'))}<select name="stat">${Object.keys(AFFIX_STATS).filter(key => !(target === 'equipment' && editingAffix !== 'affixes' && key === 'skill'))
      .map(key => opt(key, affixLabels[key] ?? key)).join('')}</select></label><label class="bd-field">${html(t('數值／百分點', '数值／百分点'))}<input type="number" required name="value" step="any" min="-10000" max="10000"></label>
      <label class="bd-field bd-affix-skill" hidden>${html(t('技能'))}<select name="skill">${opt('', t('選擇技能', '选择技能'))}${[...index.skills.values()].map(skill => opt(skill.id, label(skill))).join('')}</select></label><button type="submit" class="button">${html(t('套用'))}</button></form>`;
  }

  function extraInputs(build) {
    return `<details class="bd-block bd-extra"><summary>${html(t('手動補充效果', '手动补充效果'))}</summary><p class="bd-caption muted">${html(t('寵物、坐騎或資料尚未完整的常駐效果，可輸入已在遊戲核對的數值。百分比填百分點。', '宠物、坐骑或数据尚未完整的常驻效果，可输入已在游戏核对的数值。百分比填百分点。'))}</p>
      ${build.manual.length ? `<ul class="bd-affix-list">${build.manual.map((entry, i) => `<li><span>${html(affixLabels[entry.stat] ?? entry.stat)} ${html(formatAffix(entry))}</span><button type="button" class="button" data-manual-remove="${i}">${html(t('移除'))}</button></li>`).join('')}</ul>` : ''}${affixForm('manual')}</details>`;
  }

  function draw() {
    if (drawing) { redrawRequested = true; return; }
    drawing = true;
    try {
      drawScreen();
    } finally {
      drawing = false;
      if (redrawRequested) {
        redrawRequested = false;
        queueMicrotask(() => { if (root.isConnected) draw(); });
      }
    }
  }

  function drawScreen() {
    const focused = root.contains(document.activeElement) ? document.activeElement : null;
    const focusData = focused ? { ...focused.dataset } : null;
    focused?.blur();
    const build = current();
    const derived = project(build);
    const baseline = compare(build);
    root.innerHTML = `<section class="bd-page"><header class="bd-heading">
      <div><h1>${html(t('BD 模擬器', 'BD 模拟器'))}</h1><p class="muted">${html(t('同一份配裝即時比較素質、天賦、裝備與卡片。', '同一份配装实时比较素质、天赋、装备与卡片。'))}</p></div>
      <button class="button primary" type="button" data-action="export"${exporting ? ' disabled' : ''}>${html(exporting ? t('正在產生 PNG', '正在生成 PNG') : t('匯出圖片', '导出图片'))}</button></header>
      ${exampleBuild ? `<div class="panel bd-strength-example"><p>${html(t('正在試用排行榜畢業配置，變更只保留在這次試算。', '正在试用排行榜毕业配装，变更只保留在这次试算。'))}</p><a class="button" href="${ctx.href('bd')}">${html(t('返回我的配置', '返回我的配置'))}</a></div>` : ''}
      <div class="bd-layout">${roleCard(build)}<main class="panel bd-card bd-workspace">
      <div class="bd-tabs" role="tablist" aria-label="${html(t('配裝編輯', '配装编辑'))}"><button type="button" data-tab="talents" role="tab" aria-selected="${side === 'talents'}">${html(t('素質與天賦', '素质与天赋'))}</button>
      <button type="button" data-tab="gear" role="tab" aria-selected="${side === 'gear'}">${html(t('裝備與卡片', '装备与卡片'))}</button></div>
      <div class="bd-work-body" role="tabpanel">${side === 'talents' ? statsControls(build, derived) + treeContent(build, derived) : gearContent(build, derived)}${extraInputs(build)}</div></main>
      ${numericOverview(build, derived, baseline)}</div>
      <p class="bd-foot muted">${catalogUnavailable ? `${html(t('遊戲圖鑑暫時無法載入。基礎試算仍可使用。', '游戏图鉴暂时无法载入。基础试算仍可使用。'))} ` : ''}${VERSION} · <a href="${SOURCE}" target="_blank" rel="noreferrer">${html(t('HANS 天賦資料', 'HANS 天赋资料'))}</a></p>
      <div class="bd-toast${notice ? ' visible' : ''}" role="status">${html(notice)}</div></section>`;
    if (focusData?.talent) [...root.querySelectorAll('[data-talent]')].find(node => node.dataset.talent === focusData.talent)?.focus({ preventScroll: true });
    if (focusData?.field && focusData.field !== 'gearSearch' && focusData.field !== 'cardSearch') root.querySelector(`[data-field="${CSS.escape(focusData.field)}"]`)?.focus({ preventScroll: true });
    if (focusData?.gallery) root.querySelector(`[data-gallery="${focusData.gallery}"]`)?.focus({ preventScroll: true });
    if (focusData?.galleryMore) (root.querySelector(`[data-gallery-more="${focusData.galleryMore}"]`) ?? root.querySelector(`[data-gallery="${focusData.galleryMore}"]`))?.focus({ preventScroll: true });
    if (focusData?.galleryId) [...root.querySelectorAll(`[data-gallery-kind="${focusData.galleryKind}"]`)].find(node => node.dataset.galleryId === focusData.galleryId)?.focus({ preventScroll: true });
  }

  function updateTalent(delta) {
    const build = current(), node = index.talents.get(activeTalent);
    if (!node) return;
    const rank = (build.talents[node.id] ?? 0) + delta;
    if (rank < 0 || rank > node.maxRank) return;
    const next = { ...build.talents, [node.id]: rank };
    const issue = delta > 0 ? talentIssue(node, next, build, index) : [...index.talents.values()].find(other =>
      (next[other.id] ?? 0) > 0 && other.classId === node.classId && !talentIssue(other, build.talents, build, index) && talentIssue(other, next, build, index));
    if (issue) {
      notice = typeof issue === 'string' ? talentReason(issue) : `${html(label(issue))} · ${t('仍需此前置點數。', '仍需要此前置点数。')}`;
      draw();
      return;
    }
    if (!rank) delete next[node.id];
    build.talents = next;
    commit();
  }

  function commit() {
    notice = '';
    persist();
    draw();
  }

  function chooseEquipment(id) {
    const build = current();
    if (String(build.equipment[gearSlot]?.id ?? '') === id) return true;
    const item = id ? itemDetails(id, index) : null;
    if (id && equipEligibility(item, gearSlot, build, index)) {
      notice = t('目前角色不符合該裝備的部位或職業條件。', '当前角色不符合该装备的部位或职业条件。');
      draw();
      return false;
    }
    if (item) {
      const tier = item.tier ?? (Array.isArray(item.tiers) && item.tiers.length === 1 ? item.tiers[0] : index.itemTiers.get(item.id) ?? 0);
      build.equipment[gearSlot] = { id: item.id, tier: bounded(tier, 0, 10), quality: 0, refine: 0, star: 0, raidGrade: false,
        difficulty: 0, holes: holeRange(item, 0)[0], cards: [], affixes: [] };
      if (gearSlot === 'weapon' && usesTwoHands(item)) delete build.equipment.shield;
      if (gearSlot === 'shield' && usesTwoHands(itemDetails(build.equipment.weapon?.id, index))) delete build.equipment.weapon;
    } else delete build.equipment[gearSlot];
    cardBase = cardSearch = '';
    gallery.cards = 0;
    hole = 0;
    return true;
  }

  root.onclick = async event => {
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    const data = button.dataset;
    if (data.tab) { side = data.tab; notice = ''; draw(); return; }
    if (data.tree) { treeJob = data.tree; activeTalent = ''; draw(); return; }
    if (data.talent) { activeTalent = data.talent; draw(); return; }
    if (data.slot) { gearSlot = data.slot; gearSearch = cardSearch = cardBase = ''; gallery.equipment = gallery.cards = 0; hole = 0; editingAffix = 'affixes'; draw(); return; }
    if (data.gallery) { gallery[data.gallery] = gallery[data.gallery] ? 0 : 12; draw(); return; }
    if (data.galleryMore) { gallery[data.galleryMore] += 12; draw(); return; }
    if (data.galleryKind === 'equipment') { if (chooseEquipment(data.galleryId)) commit(); return; }
    if (data.galleryKind === 'cards') { cardBase = data.galleryId; commit(); return; }
    if (data.hole !== undefined) { hole = Number(data.hole); cardBase = ''; draw(); return; }
    if (data.affixRemove !== undefined) {
      const equipped = current().equipment[gearSlot];
      if (equipped && editingAffix === 'affixes') equipped.affixes.splice(Number(data.affixRemove), 1);
      else if (equipped) delete equipped[editingAffix];
      commit();
      return;
    }
    if (data.manualRemove !== undefined) { current().manual.splice(Number(data.manualRemove), 1); commit(); return; }
    const build = current();
    switch (data.action) {
      case 'manual': mode = 'manual'; treeJob = manual.job; activeTalent = ''; notice = ''; draw(); break;
      case 'character': {
        if (readingCharacter) break;
        readingCharacter = true;
        button.disabled = true;
        try {
          let profile = await ctx.getCharacter?.();
          if (!profile && ctx.refreshCharacter) profile = await ctx.refreshCharacter();
          if (root.isConnected) applyCharacter(profile, profile?.connected ? readerStatus().sessionRevision : '');
        } catch (error) {
          if (!root.isConnected) break;
          notice = readerErrorText(error, { t });
          draw();
        } finally {
          readingCharacter = false;
          button.disabled = false;
        }
        break;
      }
      case 'import': root.querySelector('[data-role="file"]')?.click(); break;
      case 'reset':
        if (mode === 'character' && reference) { imported = clone(reference); treeJob = imported.job; }
        else { manual = emptyBuild(firstJob); treeJob = firstJob; }
        activeTalent = '';
        commit();
        break;
      case 'talent-minus': updateTalent(-1); break;
      case 'talent-plus': updateTalent(1); break;
      case 'remove-gear': delete build.equipment[gearSlot]; cardBase = ''; commit(); break;
      case 'remove-card':
        if (build.equipment[gearSlot]) build.equipment[gearSlot].cards[hole] = '';
        cardBase = '';
        commit();
        break;
      case 'export': {
        if (exporting) return;
        exporting = true;
        button.disabled = true;
        button.textContent = t('正在產生 PNG', '正在生成 PNG');
        const snapshot = clone(build);
        const derived = project(snapshot), baseline = compare(snapshot);
        const gearScore = scoreContext(snapshot);
        try {
          await artworkReady;
          const image = await exportBuildPNG({ build: snapshot, derived, baseline, index, t, metrics, labels: slotLabels, number, gearScore });
          const url = URL.createObjectURL(image);
          const link = document.createElement('a');
          link.href = url;
          link.download = 'ROHANS-BD.png';
          document.body.append(link);
          link.click();
          link.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          notice = t('已下載 1800 × 2400 PNG。', '已下载 1800 × 2400 PNG。');
        } catch { notice = t('圖片匯出失敗，請再試一次。', '图片导出失败，请再试一次。'); }
        exporting = false;
        const status = root.querySelector('.bd-toast');
        if (status) { status.textContent = notice; status.classList.add('visible'); }
        const activeExport = root.querySelector('[data-action="export"]');
        if (activeExport) { activeExport.disabled = false; activeExport.textContent = t('匯出圖片', '导出图片'); }
        break;
      }
    }
  };

  root.onchange = async event => {
    const node = event.target, data = node.dataset;
    if (data.role === 'file') {
      const file = node.files?.[0];
      if (!file) return;
      if (file.size > maxImport) { notice = t('角色 JSON 上限為 1 MB。', '角色 JSON 上限为 1 MB。'); draw(); return; }
      try { applyCharacter(JSON.parse(await file.text())); }
      catch { notice = t('無法解析角色 JSON，請檢查檔案格式。', '无法解析角色 JSON，请检查文件格式。'); draw(); }
      return;
    }
    if (node.name === 'stat' && node.form) {
      const skillField = node.form.querySelector('.bd-affix-skill');
      if (skillField) skillField.hidden = node.value !== 'skill';
      return;
    }
    const build = current();
    if (data.stat) {
      const next = { ...build.stats, [data.stat]: bounded(Number(node.value), 1, 150) };
      if (spentStats(next) > statBudget(build.level, build.rebirth) && next[data.stat] > build.stats[data.stat]) {
        notice = t('素質點數不足。', '素质点数不足。');
        draw();
        return;
      }
      build.stats = next;
    } else if (data.pet === 'id') {
      if (node.value === 'none') build.pet = null;
      else if (!node.value) build.pet = undefined;
      else if (index.pets.has(node.value) && node.value !== build.pet?.id) build.pet = { id: node.value, intimacy: 250, lap: 1, acc: false };
    } else if (build.pet && data.pet === 'acc') {
      build.pet.acc = node.value === '' ? null : node.value === '1';
    } else if (build.pet && ['intimacy', 'lap'].includes(data.pet)) {
      build.pet[data.pet] = node.value === '' ? null : bounded(Number(node.value), data.pet === 'lap' ? 1 : 0, data.pet === 'lap' ? 6 : 1000);
    } else if (data.gear && build.equipment[gearSlot]) {
      const gear = build.equipment[gearSlot];
      const item = itemDetails(gear.id, index);
      if (data.gear === 'raidGrade') gear.raidGrade = Number(node.value) === 1;
      else gear[data.gear] = Number(node.value);
      if (data.gear === 'difficulty' && gear.difficulty === 6) {
        gear.tier = 10;
        gear.raidGrade = true;
        gear.chapterFourEnhanced = true;
      }
      if (gear.difficulty === 6 && (gear.tier !== 10 || !gear.raidGrade)) gear.difficulty = 0;
      if (gear.difficulty !== 6) delete gear.chapterFourEnhanced;
      if (data.gear === 'quality' || data.gear === 'holes') {
        const [minimum, maximum] = holeRange(item, gear.quality);
        gear.holes = bounded(gear.holes, minimum, maximum);
        gear.cards = gear.cards.slice(0, gear.holes);
      }
    } else if (data.field === 'equip') {
      if (!chooseEquipment(node.value)) return;
    } else if (data.field === 'cardVariant' && build.equipment[gearSlot]) {
      const gear = build.equipment[gearSlot];
      const item = itemDetails(gear.id, index);
      if (node.value && !cardFits(cardDetails(node.value, index), item)) return;
      gear.cards[hole] = node.value;
    } else if (data.field === 'job') {
      build.job = node.value;
      build.jobLevel = bounded(build.jobLevel, 1, maxJob(build.job, index) ?? 70);
      const ancestry = classLine(build.job, index);
      build.talents = Object.fromEntries(Object.entries(build.talents).filter(([id]) => ancestry.includes(index.talents.get(id)?.classId)));
      treeJob = build.job;
      activeTalent = '';
    } else if (['level', 'jobLevel', 'rebirth'].includes(data.field)) {
      const cap = data.field === 'level' ? 99 : data.field === 'jobLevel' ? maxJob(build.job, index) ?? 70 : 10;
      const floor = data.field === 'rebirth' ? 0 : 1;
      build[data.field] = bounded(Number(node.value), floor, cap);
    } else if (['name', 'gender'].includes(data.field)) build[data.field] = node.value.slice(0, 60);
    else if (data.field === 'gearSearch') gearSearch = node.value.slice(0, 60);
    else if (data.field === 'cardSearch') cardSearch = node.value.slice(0, 40);
    else if (data.field === 'cardBase') cardBase = node.value;
    else if (data.field === 'affixType') editingAffix = node.value;
    else return;
    commit();
  };

  root.onsubmit = event => {
    const form = event.target;
    if (!form.dataset.affixTarget) return;
    event.preventDefault();
    const data = new FormData(form);
    const stat = data.get('stat');
    const rawValue = Number(data.get('value'));
    const skill = String(data.get('skill') ?? '');
    if (!Object.hasOwn(AFFIX_STATS, stat) || !Number.isFinite(rawValue) || (stat === 'skill' && !index.skills.has(skill))) return;
    const flat = BASE_STATS.includes(stat) || ['hp', 'armor', 'regen'].includes(stat);
    const affix = { stat, value: flat ? rawValue : rawValue / 100, skill };
    const build = current();
    if (form.dataset.affixTarget === 'manual') build.manual = [...build.manual, affix].slice(-20);
    else {
      const equipped = build.equipment[gearSlot];
      if (!equipped) return;
      if (editingAffix === 'affixes') equipped.affixes = [...equipped.affixes, affix].slice(-20);
      else if (affix.value > 0) equipped[editingAffix] = affix;
      else { notice = t('刻印及難度專屬詞綴必須大於零。', '刻印和难度专属词缀必须大于零。'); draw(); return; }
    }
    commit();
  };

  const suppliedSnapshot = root.isConnected ? ctx.consumeBuildSnapshot?.() : null;
  if (suppliedSnapshot) applyCharacter(suppliedSnapshot, suppliedSnapshot.readerRevision);
  else draw();
  const resetDisconnected = () => {
    if (!connectedRevision || connectedRevision === readerStatus().sessionRevision) return;
    imported = reference = undefined;
    connectedRevision = '';
    if (mode === 'manual') return;
    mode = 'manual';
    treeJob = manual.job;
    activeTalent = '';
    notice = t('HANS 連結已變更，已切回手動配置。', 'HANS 连接已变更，已切回手动配置。');
    draw();
  };
  window.addEventListener(readerStatusEvent, resetDisconnected);
  return () => {
    root.onclick = root.onchange = root.onsubmit = null;
    window.removeEventListener(readerStatusEvent, resetDisconnected);
  };
}
