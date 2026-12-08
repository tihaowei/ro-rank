import { classDetails, classLine, jobDamageMultiplier, makeIndex, maxJob, SOURCE, statBudget } from './bd-rules.js';
import { SCORE_REFERENCE } from './bd-score.js';
import { skillFacts, skillModeFactors } from './strength-skill-data.js';
import { raidHealerMultiplier } from './calculator-engine.js';

const number = new Intl.NumberFormat('zh-TW', { maximumFractionDigits: 4 });
const format = value => Number.isFinite(value) ? number.format(value) : '—';
const percent = value => Number.isFinite(value) ? `${format(value * 100)}%` : '—';
const row = (label, value, formula) => formula ? { label, value, formula } : { label, value };
const section = (id, title, rows) => ({ id, title, rows });
const scalingLabels = { melee: '近戰', ranged: '遠程', magic: '魔法', hybrid: '混合' };
const classPassives = {
  swordsman: ['sword_mastery', 'two_hand', 'auto_berserk'],
  mage: ['sp_recovery', 'energy_coat', 'stone_curse'],
  archer: ['owls_eye', 'vultures_eye', 'making_arrow'],
  acolyte: ['increase_agi', 'angelus', 'divine_protection', 'demon_bane'],
  thief: ['double_attack', 'improve_dodge', 'steal'],
  merchant: ['overcharge', 'discount', 'pushcart'],
  taekwon: ['peaceful_break', 'kihop', 'mild_wind'],
  ninja: ['dagger_throwing', 'cicada', 'ninja_soul'],
  gunslinger: ['single_action', 'snake_eye', 'chain_action', 'madness_canceller'],
  knight: ['peco'], crusader: ['peco'], alchemist: ['homunculus'],
};

const skillEffectLabels = {
  stun: '暈眩機率', freeze: '冰凍機率', slow: '緩速', blind: '致盲', poison: '中毒', knock: '擊退', burn: '燃燒',
  dmg: '傷害', damage: '傷害', area: '範圍', cd: '冷卻', haste: '急速', duration: '持續時間', cast: '詠唱加速',
  red: '減傷', reduction: '減傷', crit: '暴擊率', heal: '治療', mark: '目標承受額外傷害', power: '傷害加成', chance: '觸發機率',
};

const skillFields = {
  damage: ['技能傷害基礎係數'], heal: ['基礎治療'], range: ['射程'], radius: ['半徑'], area: ['範圍'],
  ticks: ['生效次數', '次'], count: ['數量'], burst: ['連發次數', '次'], duration: ['持續時間', '秒'],
  delay: ['生效延遲', '秒'], interval: ['生效間隔', '秒'], uptime: ['持續時間', '秒'], speed: ['速度'],
  knock: ['擊退距離'], tickRadius: ['每次生效半徑'], splash: ['濺射半徑'], splashPct: ['濺射傷害比例', '%'],
  cast: ['基礎詠唱', '秒'], undead: ['對不死系倍率'], healingPct: ['治療比例', '%'],
  cooldown: ['基礎冷卻', '秒'], regen: ['每秒回復'], flee: ['閃避加成', '%'], moveSpeed: ['移動速度加成', '%'],
  critChance: ['暴擊率加成', '%'], freezeDuration: ['凍結時間', '秒'], armor: ['護甲加成'], haste: ['急速加成'],
  damageReduction: ['減傷加成', '%'], damageBonus: ['傷害加成', '%'],
  damageMult: ['傷害倍率加成', '%'], speedMult: ['移動速度加成', '%'], areaMult: ['範圍倍率加成', '%'],
  doubleChance: ['雙重施放率加成', '%'], potionMult: ['藥水治療加成', '%'], maxHp: ['固定生命'],
  extraProjectiles: ['額外投射物', '次'], expMult: ['經驗倍率加成', '%'], petrifyChance: ['石化機率加成', '%'],
};

const skillConditions = {
  dragon_breath: '傷害係數再乘以 1 + 0.3 × 當前生命比例。',
  soul_explosion: '基礎數值為 30 + 7 × 靈魂數量（最多 10），再套用技能平衡與角色威力。',
  highness_heal: '初始治療量再乘以 1 + MATK ÷ 150。',
};

function skillProfile(skill, originClassId, sourceKind, jobId) {
  const facts = skillFacts[skill.id] ?? {};
  const rankForms = Object.entries(facts).map(([id, values]) => {
    const [label, unit] = skillFields[id];
    const formula = id === 'damage' || id === 'heal' ? skillConditions[skill.id] : undefined;
    return { id, label, unit, values, formula };
  });
  const upgradeForms = (skill.effects ?? []).map(effect => ({
    key: effect.key,
    label: skillEffectLabels[effect.key] ?? effect.label ?? effect.key,
    base: effect.base,
    increment: effect.step,
    max: effect.max,
    unit: effect.fmt === 'pct' ? '%' : effect.fmt === 's' ? '秒' : undefined,
  }));
  return { ...skill, baseCooldown: facts.cooldown?.[0] ?? skill.baseCooldown, originClassId, sourceKind, rankForms, upgradeForms,
    conditions: sourceKind === 'passive' ? '此欄顯示技能定義。選擇天賦時，以實際點選的天賦效果為準。' : skillConditions[skill.id],
    modeFactors: skillModeFactors[jobId]?.[skill.id] };
}

export function buildClassProfile(catalog, jobId) {
  const index = makeIndex(catalog);
  if (!index.classes.has(jobId)) return null;
  const job = classDetails(jobId, index);
  const chain = classLine(jobId, index).map(id => classDetails(id, index));
  const base = chain[0];
  const promotion = job.promotionRequirements;
  const ancestry = new Set(chain.map(entry => entry.id));
  const talents = [...index.talents.values()].filter(node => ancestry.has(node.classId))
    .map(node => ({ ...node, originClassId: node.classId }));
  const known = new Map();
  for (const entry of chain) {
    for (const id of entry.skillIds ?? []) if (!known.has(id)) known.set(id, { id, originClassId: entry.id, sourceKind: 'class' });
    for (const id of classPassives[entry.id] ?? []) if (!known.has(id)) known.set(id, { id, originClassId: entry.id, sourceKind: 'passive' });
  }
  for (const node of talents) {
    for (const id of [node.learn, node.skillId]) {
      if (id && index.skills.has(id) && !known.has(id)) known.set(id, { id, originClassId: node.classId, sourceKind: 'talent' });
    }
  }
  const skills = [...known.values()].map(({ id, originClassId, sourceKind }) =>
    skillProfile(index.skills.get(id) ?? { id, name: id, metadataMissing: true }, originClassId, sourceKind, jobId));
  const healerMultiplier = raidHealerMultiplier(jobId);
  const sections = [
    section('class', '職業基礎', [
      row('轉職路線', chain.map(entry => entry.name).join(' → ')),
      row('職業類型', scalingLabels[job.scaling] ?? job.scaling ?? '—'),
      row('基礎生命', format(job.hp), '不含 VIT、裝備、天賦或戰鬥增益。'),
      row('基礎移動速度', format(job.speed)),
      row('起始護甲', format(base.armor), '角色面板沿用起始職業護甲。'),
      row('起始技能', index.skills.get(job.startSkillId)?.name ?? job.startSkillId ?? '—'),
      row('Job 等級上限', format(maxJob(jobId, index))),
      row('轉職條件', promotion ? [
        Number.isFinite(promotion.level) ? `Base Lv ${promotion.level}` : '',
        Number.isFinite(promotion.jobLevel) ? `Job Lv ${promotion.jobLevel}` : '',
        promotion.mvp ? `擊敗 ${index.monsters.get(promotion.mvp)?.name ?? promotion.mvp}` : '',
      ].filter(Boolean).join(' · ') : '—'),
    ]),
    section('growth', '素質成長與面板公式', [
      row('素質點數', `Lv 1／0 轉 ${statBudget(1, 0)} 點 · Lv 99／10 轉 ${statBudget(99, 10)} 點`,
        '初始 48 點。每次轉生 +75 點。每次升級增加 3 + ⌊升級前 Base Lv ÷ 5⌋ 點。'),
      row('素質加點成本', '每次 2–16 點', '每點成本 = 2 + ⌊(加點前素質 − 1) ÷ 10⌋，每項分配上限 150。'),
      row('力量 STR', '近戰 ATK +3 · 遠程 ATK +1', '分配超過 99 後，超出部分對近戰及遠程 ATK 的收益減半。'),
      row('敏捷 AGI', '每點約 +0.6734 個百分點急速 · +0.2 個百分點閃避',
        '急速增加 (1 ÷ 0.6 − 1) ÷ 99 × AGI。'),
      row('體力 VIT', '每點 +2% 基礎生命 · 每秒回復 +0.1 · 藥水治療倍率 +2 個百分點',
        '最大生命 = 職業基礎生命及固定生命加成 × (1 + 0.02 × VIT + 生命百分比加成)，套用相應效果後取整。'),
      row('智力 INT', 'MATK +3', '分配超過 99 後，超出部分對 MATK 的收益減半。'),
      row('靈巧 DEX', '遠程 ATK +3 · 雙重施放率 +0.1 個百分點',
        '分配超過 99 後，超出部分對遠程 ATK 的收益減半。單體／範圍法術在 DEX 100／150 時分別達到無詠唱。'),
      row('幸運 LUK', '暴擊率 +0.3 · 閃避率 +0.1 · 雙重施放率 +0.05 個百分點'),
    ]),
    section('combat', '戰鬥結算', [
      row('非副本職業傷害倍率', percent(jobDamageMultiplier(jobId)), '套用於使用對應戰鬥結算的非副本玩法。'),
      row('副本職業傷害倍率', percent(jobDamageMultiplier(jobId, { raid: true })), '與非副本使用各自的職業係數。'),
      ...(healerMultiplier > 1 ? [row('副本補師加成', `×${format(healerMultiplier)}`,
        '副本戰力及本人在副本中的傷害套用遊戲公布的補師倍率。')] : []),
      row('一轉攻擊威力', '1 + 0.045 × A²', 'A = max(0, 技能使用的 ATK 或 MATK) ÷ 15.46。'),
      row('二轉／三轉攻擊威力', 'max(1 + 0.0075 × A³, 一轉攻擊威力 × 1.5)',
        '混合技能可按標籤使用遠程 ATK + MATK。部分技能採用多種威力中的最高值。'),
      row('二轉／三轉基本經驗加成', job.rank >= 2 ? '+15%' : '0%'),
      row('基礎暴擊率／暴擊倍率', '3%／160%'),
      row('閃避上限', 'PvE 50%／對人戰 50%'),
      row('自身減傷', '85% × R ÷ (R + 40)', 'R = 原始減傷百分點。負值使用原值。'),
      row('詠唱時間', '基礎詠唱 × max(0, 1 − DEX ÷ 門檻) ÷ (1 + 詠唱急速)',
        '單體／範圍門檻分別為 100／150，並按技能等級、屬性與效果調整基礎詠唱。'),
    ]),
  ];
  const gaps = [];
  if (skills.some(skill => skill.metadataMissing)) gaps.push('部分天賦關聯技能缺少公開技能條目。');
  if (skills.some(skill => skill.kind === 'active' && !skill.rankForms.length)) gaps.push('部分技能採用依目標或戰鬥狀態定義的效果。頁面會顯示可核對的欄位。');
  gaps.push('實戰結果另受技能命中次數、敵人抗性、暴擊、套裝、天賦、隊伍效果及伺服器結算影響。');
  return {
    job, sections, skills, talents, gaps,
    sources: [{ label: 'HANS 天賦資料', url: SOURCE }, { label: 'HANS 戰鬥與評分資料', url: SCORE_REFERENCE },
      { label: 'HANS 技能與職業資料', url: catalog.sources?.shared?.url ?? 'https://ro.hans-webgametw.com/build/soul_linker-DllBVIRO.hz850be868.js' }],
  };
}
