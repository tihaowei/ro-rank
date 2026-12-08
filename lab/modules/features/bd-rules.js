import source from './bd-source-data.js';
import { cardGrade, equipmentWithNoInnateBonuses } from './bd-score-data.js';

export const VERSION = 'HANS V0.23.1';
export const SOURCE = 'https://ro.hans-webgametw.com/talents.html';
export const BASE_STATS = ['str', 'agi', 'vit', 'int', 'dex', 'luk'];
export const GEAR_SLOTS = ['weapon', 'shield', 'head_top', 'head_mid', 'head_low', 'armor', 'garment', 'shoes', 'acc1', 'acc2'];
export const DIFFICULTY = ['—', '惡夢', '地獄', '地獄Ⅱ', '地獄Ⅲ', '地獄Ⅳ', 'T10・第四章'];
export const raidUpgradeStart = 40;
export const raidUpgradeCount = 5;
export const raidUpgradeCardScale = {
  normal: [8.4, 10.92, 13.44, 15.96, 18.48],
  mini: [8.4, 12.6, 16.8, 21, 25.2],
  mvp: [8.4, 14.28, 21.42, 27.846, 33.432],
};
const cardIdStep = 1_000_000;
const osirisId = 4144;
const poringId = 4001;

// HANS applies these class coefficients independently from sheet damage bonuses.
const baseJobDamage = {
  swordsman: 1.35, archer: 1.43, acolyte: 1.21, thief: 1.52, merchant: 1.43, taekwon: 1.5, ninja: 1.27, gunslinger: 1.11,
  knight: 1.02, crusader: 1.29, wizard: 1.23, hunter: 1.15, bard: 1.58, priest: 1.48, monk: 1.42, assassin: 1.47, rogue: 1.23,
  blacksmith: 1.2, alchemist: 1.14, star_gladiator: 1.54, royal_guard: 1.5, warlock: 1.26, sorcerer: 1.06,
  minstrel: 1.23, arch_bishop: 1.1, sura: 1.12, guillotine_cross: 1.34, soul_reaper: 1.14, kagerou: 1.41,
};
const stageJobDamage = {
  merchant: 2.15, gunslinger: 1.8, swordsman: 1.64, taekwon: 1.96, thief: 2.15, star_gladiator: 2.31, knight: 1.52,
  crusader: 1.64, priest: 1.93, monk: 2.04, assassin: 1.75, blacksmith: 1.41, alchemist: 1.32, bard: 1.71, soul_linker: 1.3,
  rune_knight: 1.09, genetic: 1.16, sorcerer: 1.3, royal_guard: 1.86, arch_bishop: 1.37, shadow_chaser: 1.39, star_emperor: 1.45,
  sura: 1.81, minstrel: 1.93, kagerou: 1.83, soul_reaper: 1.48, rebellion: 1.25,
};
const raidJobDamage = {
  knight: 1.53, rune_knight: 1.5, warlock: 1.33, sorcerer: 1.23, ranger: 1.18, priest: 2.22, arch_bishop: 1.31,
  rogue: 1.64, shadow_chaser: 1.27, merchant: 1.74, blacksmith: 1.8, mechanic: 1.44, genetic: 1.5, star_emperor: 1.21,
  soul_linker: 1.5, soul_reaper: 1.71, gunslinger: 1.8,
};

export function jobDamageMultiplier(job, { raid = false } = {}) {
  const mode = raid ? raidJobDamage : stageJobDamage;
  if (Object.hasOwn(mode, job)) return mode[job];
  return Object.hasOwn(baseJobDamage, job) ? baseJobDamage[job] : 1;
}
export const AFFIX_STATS = {
  str: 'str', agi: 'agi', vit: 'vit', int: 'int', dex: 'dex', luk: 'luk', crit: 'critChance', pierce: 'pierceChance',
  cd: 'haste', area: 'areaMult', hp: 'maxHp', armor: 'armor', spd: 'speedMult', flee: 'flee',
  dmg: 'damageMult', cast: 'castHaste', regen: 'regen', pickup: 'pickupRadius', exp: 'expMult', zeny: 'zenyMult', dodge: 'flee', skill: 'skill',
};

const weaponWeights = { 단검: 0, 너클: .15, 채찍: .15, 악기: .20, 책: .25, 롯드: .30, 클럽: .30, 검: .35, 창: .40, 도끼: .45, 활: .55, 권총: .55, 라이플: .70, 카타르: .75, 수리검: .75, 샷건: .85, 양손검: .90, 양손창: .95, 양손도끼: 1 };
const twoHandWeapons = new Set(['양손검', '양손창', '양손도끼', '활', '권총', '라이플', '샷건', '수리검', '카타르', '악기', '채찍']);
const weaponAliases = { dagger: '단검', knuckle: '너클', whip: '채찍', instrument: '악기', book: '책', staff: '롯드', mace: '클럽', sword: '검', spear: '창', axe: '도끼', bow: '활', pistol: '권총', rifle: '라이플', katar: '카타르', shuriken: '수리검', shotgun: '샷건', twoHandSword: '양손검', twoHandSpear: '양손창', twoHandAxe: '양손도끼' };
const armorDefense = { armor: 4, shield: 3, head_top: 2, garment: 2, shoes: 2 };
const refineSteps = [.04, .04, .04, .04, .06, .06, .06, .12, .12, .12];
const difficultyMultipliers = [1, 1.05, 1.07, 1.09, 1.11, 1.13, 1.08];
const slotAliases = { 武器: 'weapon', 主手: 'weapon', 副手: 'shield', 盾牌: 'shield', 頭上: 'head_top', 头上: 'head_top', 頭中: 'head_mid', 头中: 'head_mid', 頭下: 'head_low', 头下: 'head_low',
  鎧甲: 'armor', 铠甲: 'armor', 防具: 'armor', 披肩: 'garment', 鞋子: 'shoes', 飾品: 'acc1', 饰品: 'acc1', 飾品一: 'acc1', 饰品一: 'acc1', 飾品二: 'acc2', 饰品二: 'acc2', acc: 'acc1' };
const traditionalChars = { 剑: '劍', 骑: '騎', 军: '軍', 术: '術', 师: '師', 盗: '盜', 贼: '賊', 猎: '獵', 游: '遊', 侠: '俠', 铁: '鐵', 诗: '詩', 枪: '槍',
  链: '鍊', 炼: '鍊', 风: '風', 灵: '靈', 龙: '龍', 剧: '劇', 圣: '聖', 乐: '樂', 历: '歷', 澜: '瀾', 贤: '賢' };
const statDefaults = { damageMult: 1, haste: 0, speedMult: 1, areaMult: 1, reachMult: 1, projSpeedMult: 1, armor: 0, def: 0, atk: 0, matk: 0,
  maxHp: 0, maxHpPct: 0, damageReduction: 0, critChance: .03, critMult: 1.6, flee: 0, regen: 0, doubleChance: 0, potionMult: 1,
  expMult: 1, zenyMult: 1, pickupRadius: 130, castHaste: 0, bossUndeadMult: 1, bossEliteMult: 1, atkRanged: 0, discovery: 0, revives: 0 };

export function num(value, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function bounded(value, minimum, maximum, fallback = minimum) {
  return Math.min(maximum, Math.max(minimum, Math.trunc(num(value, fallback))));
}

export function makeIndex(catalog = {}) {
  const index = rows => new Map((Array.isArray(rows) ? rows : []).map(row => [String(row.id), row]));
  const stages = Array.isArray(catalog.stages) ? catalog.stages : [];
  const cards = index(catalog.cards);
  const cardFamilies = new Map();
  for (const card of cards.values()) {
    if (Number(card.id) < 1_000_000 || !card.baseId) continue;
    const key = String(card.baseId);
    const group = cardFamilies.get(key) ?? [];
    group.push(Number(card.id));
    cardFamilies.set(key, group);
  }
  const itemTiers = new Map();
  for (const stage of [...stages].reverse()) {
    if (Number.isInteger(stage.tier)) {
      for (const id of stage.equipmentIds ?? []) itemTiers.set(String(id), stage.tier);
    }
  }
  return { classes: index(catalog.classes), talents: index(catalog.talents), gear: index(catalog.equipment), cards, cardFamilies,
    skills: index(catalog.skills), monsters: index(catalog.monsters), pets: index(catalog.pets), itemTiers,
    stageTierLimits: stages.filter(stage => Number.isInteger(stage.tier)).map(stage =>
      [Number(String(stage.levels).match(/\d+/g)?.at(-1)), stage.tier]),
    stageMvp: new Set(stages.map(stage => stage.bossId)),
    stageMinis: new Set(stages.flatMap(stage => (stage.bosses ?? []).filter(boss => boss.id !== stage.bossId).map(boss => boss.id))),
  };
}

export function classDetails(id, index) {
  const row = index.classes.get(String(id));
  const verified = source.classes[id];
  return { ...row, ...verified, id, name: row?.name ?? id, rank: verified?.rank ?? row?.rank ?? 1, base: verified?.base ?? row?.baseClassId ?? row?.base };
}

export function classLine(id, index) {
  const ids = [];
  for (let next = id; next && !ids.includes(next); next = classDetails(next, index).base) ids.unshift(next);
  return ids;
}

export function maxJob(id, index) {
  const { rank, hp } = classDetails(id, index);
  if (hp == null) return null;
  return rank === 3 || id === 'ninja' || id === 'gunslinger' ? 70 : 50;
}

export function statBudget(level, rebirth) {
  let points = 48 + 75 * rebirth;
  for (let previous = 1; previous < level; previous++) points += 3 + Math.floor(previous / 5);
  return points;
}

export function spentStats(stats) {
  let points = 0;
  for (const stat of BASE_STATS) {
    for (let previous = 1; previous < stats[stat]; previous++) points += 2 + Math.floor((previous - 1) / 10);
  }
  return points;
}

export function emptyBuild(job = 'swordsman') {
  return { name: '', job, level: 1, jobLevel: 1, rebirth: 0, gender: '', stats: Object.fromEntries(BASE_STATS.map(stat => [stat, 1])),
    talents: {}, equipment: {}, pet: null, manual: [], observed: {}, incomplete: false };
}

function normalizedAffixes(list) {
  return (Array.isArray(list) ? list : []).slice(0, 20).flatMap(item => (
    typeof item?.stat === 'string' && typeof item.value === 'number' && Number.isFinite(item.value)
      ? [{ stat: item.stat.slice(0, 50), skill: String(item.skill ?? '').slice(0, 80), value: item.value }] : []));
}

function reportedGearScore(raw) {
  const source = raw.sourceGs;
  const given = source?.value ?? raw.gs ?? raw.gearScore ?? raw.panel?.gearScore ?? raw.observed?.gearScore ?? raw.stats?.gearScore;
  const value = typeof given === 'string' && /^\d{1,15}$/.test(given.trim()) ? Number(given) : given;
  if (!Number.isSafeInteger(value) || value < 0) return undefined;
  const stamp = source?.capturedAt ?? raw.capturedAt;
  const time = typeof stamp === 'string' && stamp.length <= 80 ? Date.parse(stamp) : NaN;
  const label = typeof source?.label === 'string' ? source.label.trim().slice(0, 80) : '';
  return { value, capturedAt: Number.isFinite(time) ? new Date(time).toISOString() : '', label };
}

export function normalizeBuild(raw, index) {
  const result = emptyBuild();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
  const key = value => String(value ?? '').trim().toLowerCase().replace(/[剑骑军术师盗贼猎游侠铁诗枪链炼风灵龙剧圣乐历澜贤]/g, char => traditionalChars[char] ?? char);
  const find = (rows, value) => value && [...rows.values()].find(item => key(item.name) === key(value) || key(item.nameEn) === key(value));
  const resolveJob = value => Object.hasOwn(source.classes, value) || index.classes.has(value) ? value : find(index.classes, value)?.id;
  const baseJob = String(raw.job ?? '').trim().slice(0, 80);
  const promotedJob = String(raw.promotion ?? '').trim().slice(0, 80);
  result.job = resolveJob(promotedJob) || resolveJob(baseJob) || baseJob || result.job;
  result.name = String(raw.name ?? '').slice(0, 60);
  result.level = bounded(raw.level ?? raw.baseLevel, 1, 99);
  result.jobLevel = bounded(raw.jobLevel, 1, maxJob(result.job, index) ?? 70);
  result.rebirth = bounded(raw.rebirth ?? raw.reb, 0, 10);
  result.gender = ['m', 'f'].includes(raw.gender ?? raw.look?.gender) ? raw.gender ?? raw.look.gender : '';
  const allocated = raw.allocation ?? raw.stats;
  for (const stat of BASE_STATS) result.stats[stat] = bounded(allocated?.[stat] ?? allocated?.[stat.toUpperCase()], 1, 150);
  for (const [id, amount] of Object.entries(raw.talents ?? {}).slice(0, 800)) {
    if (/^[a-zA-Z0-9_.-]{1,100}$/.test(id) && amount > 0) Object.defineProperty(result.talents, id, { value: bounded(amount, 0, 99), enumerable: true, writable: true, configurable: true });
  }
  const incoming = raw.equipment ?? raw.gear ?? raw.equips ?? raw.equipped;
  const entries = Array.isArray(incoming) ? incoming.map(item => [item?.slot ?? item?.part, item]) : Object.entries(incoming ?? {});
  let missingEquipment = false;
  for (const [slotValue, details] of entries) {
    if (details == null) continue;
    const item = typeof details === 'object' && details ? details : { id: details };
    const slot = slotAliases[slotValue] ?? slotValue;
    const listedId = String(item.itemId ?? item.definitionId ?? item.id ?? '');
    const id = /^\d+$/.test(listedId) || index.gear.has(listedId) ? listedId : String(find(index.gear, item.name)?.id ?? listedId);
    if (!GEAR_SLOTS.includes(slot) || !/^[-\w]{1,64}$/.test(id)) { missingEquipment = true; continue; }
    const itemStageTier = Number.isFinite(item.ilvl) ? index.stageTierLimits.find(([level]) => level >= item.ilvl)?.[1] : undefined;
    result.equipment[slot] = {
      id, tier: bounded(item.tier || itemStageTier, 0, 10), quality: bounded(item.quality, 0, 4), refine: bounded(item.refine, 0, 10),
      star: bounded(item.star ?? item.stars, 0, 10), raidGrade: item.rg === 1 || item.raidGrade === true,
      difficulty: bounded(item.difficulty ?? item.dg, 0, 6),
      ...(item.chapterFourEnhanced === true || typeof item.srvsrc === 'string' && /:d6$/.test(item.srvsrc) ? { chapterFourEnhanced: true } : {}),
      holes: bounded(item.holes ?? item.slots ?? item.cards?.length, 0, 6),
      cards: (Array.isArray(item.cards) ? item.cards : []).slice(0, 6).map(card => card == null ? '' : String(card.id ?? card.itemId ?? find(index.cards, card.name ?? card)?.id ?? card.name ?? card).slice(0, 64)),
      affixes: normalizedAffixes(item.affixes), engraving: normalizedAffixes([item.engraving ?? item.ex])[0],
      difficultyAffix: normalizedAffixes([item.difficultyAffix ?? item.dx])[0],
    };
  }
  const petId = String(typeof raw.pet === 'string' ? raw.pet : raw.pet?.id ?? raw.pet?.petId ?? '');
  result.pet = raw.pet === null ? null : /^[a-z0-9_]{1,60}$/.test(petId)
    ? { id: petId, intimacy: Number.isFinite(raw.pet?.intimacy) ? bounded(raw.pet.intimacy, 0, 1000) : null,
      lap: Number.isFinite(raw.pet?.lap) ? bounded(raw.pet.lap, 1, 6) : null,
      acc: typeof raw.pet?.acc === 'boolean' ? raw.pet.acc : null }
    : undefined;
  result.manual = normalizedAffixes(raw.manual);
  const observedAliases = { hp: 'maxHp', rangedAtk: 'atkRanged', crit: 'critChance' };
  for (const [field, value] of Object.entries(raw.panel ?? raw.observed ?? {}).slice(0, 60)) {
    const canonical = observedAliases[field] ?? field;
    if (Object.hasOwn(statDefaults, canonical) && Number.isFinite(value)) result.observed[canonical] = value;
  }
  result.sourceGs = reportedGearScore(raw);
  result.scoreEquipmentIncomplete = raw.scoreEquipmentIncomplete === true || incoming == null || missingEquipment;
  result.incomplete = raw.incomplete === true || !BASE_STATS.every(stat => Number.isFinite(allocated?.[stat] ?? allocated?.[stat.toUpperCase()])) || !incoming || !raw.talents || !baseJob || missingEquipment;
  return result;
}

export function itemDetails(id, index) {
  const content = index.gear.get(String(id));
  const verified = source.gear[id];
  if (!content && !verified) return null;
  const rawWeapon = verified?.weaponType ?? content?.weaponType ?? content?.wtype;
  const noInnateBonuses = equipmentWithNoInnateBonuses.has(Number(id));
  return { ...content, ...verified, id: String(id), weaponType: weaponAliases[rawWeapon] ?? rawWeapon,
    jobs: content?.classIds ?? content?.jobs ?? verified?.jobs,
    hasMatk: verified?.hasMatk ?? (content?.base?.matk > 0),
    stats: noInnateBonuses ? undefined : verified?.full ? verified.stats : verified?.stats ?? content?.bonusStats,
    full: noInnateBonuses || verified?.full === true || content?.effectsVerified === true,
    name: content?.name ?? content?.nameEn ?? `#${id}` };
}

export function slotMatches(item, slot, build, index) {
  const expected = slot.startsWith('acc') ? 'acc' : slot;
  if (item.part === expected || item.part === slot || (expected === 'acc' && item.part === 'accessory')) return true;
  return slot === 'shield' && item.part === 'weapon' && ['검', '단검'].includes(item.weaponType) && classLine(build.job, index).includes('assassin');
}

export function usesTwoHands(item) {
  return !!item && (item.twoHanded === true || twoHandWeapons.has(item.weaponType));
}

export function equipEligibility(item, slot, build, index) {
  if (!item || !slotMatches(item, slot, build, index)) return 'part';
  const ancestry = classLine(build.job, index);
  const excluded = item.weaponType === '활' && ancestry.includes('assassin');
  const special = (item.weaponType === '활' && (ancestry.includes('rogue') || build.job === 'thief')) ||
    (item.weaponType === '롯드' && ancestry.includes('soul_linker')) || (item.weaponType === '책' && ancestry.includes('priest'));
  if (excluded || (item.jobs?.length && !special && !item.jobs.some(job => ancestry.includes(job)))) return 'job';
  if (item.gender && build.gender && item.gender !== build.gender) return 'gender';
  if (item.levelMin && build.level < item.levelMin) return 'level';
  return null;
}

export function holeRange(item, quality) {
  if (!item) return [0, 0];
  if (item.starter) return [item.slots ?? 0, item.slots ?? 0];
  return item.part === 'weapon' ? [quality, 6] : [[0, 0, 1, 1, 2][quality], 4];
}

export function isRefinable(item) {
  return !!item && !item.starter && !['acc', 'acc1', 'acc2', 'accessory', 'head_mid', 'head_low'].includes(item.part);
}

function officialCardName(row) {
  const name = row?.name;
  return typeof name === 'string' && /\p{Script=Han}/u.test(name) ? name : undefined;
}

export function cardDetails(id, index) {
  const row = index.cards.get(String(id));
  if (row?.chapter === 4 || row?.originChapter === 4 || row?.variant === 'gift') {
    return { ...row, id: String(id), stats: row.stats ?? {}, name: officialCardName(row), full: row.effectsVerified === true };
  }
  const verified = source.cards[id];
  const numeric = Number(id);
  const rank = Number.isSafeInteger(numeric) ? Math.floor(numeric / cardIdStep) : 0;
  const baseId = numeric % cardIdStep;
  const variants = source.cardVariants;
  const baseInfo = rank > 0 ? source.cards[baseId] : null;
  const baseRow = index.cards.get(String(baseId));
  const grade = cardGrade[baseId] ?? 'normal';
  const raidEnhancement = rank >= raidUpgradeStart && rank < raidUpgradeStart + raidUpgradeCount && variants.raid.includes(baseId)
    ? rank - raidUpgradeStart + 1 : 0;
  const factor = raidEnhancement ? raidUpgradeCardScale[grade][raidEnhancement - 1] : variants.cardMultK[grade]?.[rank];
  const suffix = raidEnhancement ? `・副本+${raidEnhancement}` : variants.cardSfx[rank];
  const hasVariant = baseInfo && factor > 0 && suffix && !variants.cardNoScale.includes(baseId);
  const scaled = hasVariant ? Object.fromEntries(Object.entries(baseInfo.stats ?? {}).map(([key, value]) => [key, value * factor])) : undefined;
  const osirisRevives = baseId === osirisId ? (rank <= 5 ? rank + 1 : rank >= 7 && rank <= 11 ? 6 + 2 * (rank - 6) : 0) : 0;
  const stats = osirisRevives ? { revives: osirisRevives } : verified?.stats ?? row?.stats ?? scaled ?? {};
  if (!row && !verified && !(hasVariant || osirisRevives)) return null;
  const baseName = officialCardName(baseRow);
  return { ...row, stats, id: String(id), part: verified?.part ?? row?.part ?? baseInfo?.part, raidEnhancement,
    effectMultiplier: row?.effectMultiplier ?? (raidEnhancement ? factor : undefined),
    extraStartingSkillPick: baseId === poringId,
    permanentEffectsVerified: variants.raid.includes(baseId),
    discoveryBonus: row?.discoveryBonus ?? baseRow?.discoveryBonus,
    name: officialCardName(row) ?? (baseName && suffix ? `${baseName}${suffix}` : undefined),
    full: verified?.full === true || row?.effectsVerified === true || (hasVariant && baseInfo.full === true) || osirisRevives > 0 };
}

export function cardVariants(baseId, index) {
  const base = index.cards.get(String(baseId));
  if (!base || Number(baseId) >= 1000000) return [];
  const selectable = id => !index.cards.get(String(id))?.registeredOnly;
  const published = index.cardFamilies.get(String(baseId)) ?? [];
  if (base.chapter === 4 || base.originChapter === 4 || base.variant === 'gift') {
    return [Number(baseId), ...published].filter(selectable).sort((first, second) => first - second).map(id => cardDetails(id, index));
  }
  const result = Array.from({ length: 6 }, (_, lap) => Number(baseId) + lap * 1000000);
  const boss = index.monsters.get(String(base.monsterId))?.boss;
  if (!source.cardVariants.cardNoScale.includes(Number(baseId)) || Number(baseId) === osirisId) {
    result.push(...Array.from({ length: Number(baseId) === osirisId || boss === 'mvp' || boss === 'hidden' ? 5 : 3 }, (_, rank) => Number(baseId) + (rank + 7) * cardIdStep));
  }
  if (source.cardVariants.raid.includes(Number(baseId))) {
    result.push(Number(baseId) + 6000000);
    result.push(...Array.from({ length: 5 }, (_, rank) => Number(baseId) + (rank + 30) * 1000000));
    result.push(...Array.from({ length: raidUpgradeCount }, (_, rank) => Number(baseId) + (rank + raidUpgradeStart) * cardIdStep));
  }
  return [...new Set([...result, ...published])].filter(selectable).sort((first, second) => first - second)
    .map(id => cardDetails(id, index)).filter(Boolean);
}

export function cardFits(card, item) {
  if (!card?.part || !item?.part) return false;
  const part = item.part.startsWith('head') ? 'headgear' : item.part === 'acc' ? 'accessory' : item.part;
  return card.part === 'any' || card.part === part || (part === 'accessory' && card.part === 'acc');
}

export function validatedDifficultyAffix(gear) {
  const affix = gear.difficultyAffix;
  const chapterFour = gear.difficulty === 6 && gear.chapterFourEnhanced && gear.tier === 10 && gear.raidGrade;
  return (chapterFour || gear.difficulty >= 1 && gear.difficulty <= 5) && affix && affix.stat !== 'skill' && affix.value > 0 ? affix : null;
}

export function equipmentMultiplier(item, gear) {
  const refinement = isRefinable(item) ? refineSteps.slice(0, gear.refine).reduce((total, step) => total + step, 1) : 1;
  const stars = item.starter ? 1 : 1.05 ** gear.star;
  const special = validatedDifficultyAffix(gear) ? difficultyMultipliers[gear.difficulty] : 1;
  return refinement * stars * special;
}

export function petMultiplier(pet) {
  if (!pet || pet.intimacy == null || pet.lap == null || typeof pet.acc !== 'boolean') return null;
  const bond = pet.intimacy >= 910 ? 1 : pet.intimacy >= 750 ? .75 : .5;
  return bond * (1 + .25 * (pet.lap - 1)) * (pet.acc ? 1.5 : 1);
}

function effectiveItemTier(item, gear, fixed = false) {
  if (!gear.tier) return 0;
  const tier = gear.tier + Number(gear.raidGrade);
  if (fixed || gear.raidGrade) return Math.min(11, tier);
  const allowed = gear.tier > 8 ? 10 : gear.tier > 3 ? 8 : 3;
  return Math.min(allowed, tier + Number(item.secret === true));
}

export function gearBase(item, gear, multiplier) {
  if (item.starter) return { atk: 0, matk: 0, def: 0 };
  const tier = effectiveItemTier(item, gear);
  if (!tier) return null;
  if (item.part !== 'weapon') return { atk: 0, matk: 0, def: Math.round((armorDefense[item.part] ?? 0) * tier * multiplier * 10) / 10 };
  if (!item.weaponType && !item.jobs?.includes('taekwon')) return null;
  const mix = weaponWeights[item.weaponType] ?? (usesTwoHands(item) || item.jobs?.includes('taekwon') ? .8 : .15);
  const attack = (25 + 20 * mix) * 1.1 ** (tier - 1) * (1 + .05 * gear.quality) * multiplier;
  const magicWeapon = ['롯드', '책'].includes(item.weaponType);
  return { atk: Math.round(attack * (magicWeapon ? .4 : 1)), matk: magicWeapon || item.hasMatk ? Math.round(attack) : 0, def: 0 };
}

function prerequisites(talent) {
  if (Array.isArray(talent.requires)) return talent.requires.map(entry => typeof entry === 'object' ? String(entry.id) : String(entry));
  return [talent.req, talent.req2].filter(Boolean).map(String);
}

function classTalents(id, index) {
  return [...index.talents.values()].filter(talent => (talent.classId ?? talent.job) === id);
}

export function talentIssue(talent, ranks, build, index) {
  const job = talent.classId ?? talent.job;
  if (!classLine(build.job, index).includes(job)) return 'job';
  if ((ranks[talent.id] ?? 0) > talent.maxRank) return 'rank';
  const others = classTalents(job, index);
  const budget = (job === build.job ? build.jobLevel : maxJob(job, index));
  const used = others.reduce((sum, node) => sum + (ranks[node.id] ?? 0), 0);
  if (budget != null && used > budget) return 'points';
  if (classDetails(job, index).rank >= 2 && others.some(node => node.branch !== talent.branch && ranks[node.id] > 0)) return 'branch';
  const pathGroup = talent.path?.slice(0, talent.path.lastIndexOf('.'));
  if (pathGroup && others.some(node => node.branch === talent.branch && node.path && node.path !== talent.path &&
    node.path.slice(0, node.path.lastIndexOf('.')) === pathGroup && ranks[node.id] > 0)) return 'path';
  const earlier = others.filter(node => node.branch === talent.branch && node.row < talent.row);
  let capacity = 0;
  const pathCapacity = new Map();
  for (const node of earlier) {
    if (!node.path?.includes('.')) capacity += node.maxRank;
    else {
      const group = node.path.slice(0, node.path.lastIndexOf('.'));
      if (!pathCapacity.has(group)) pathCapacity.set(group, new Map());
      const alternatives = pathCapacity.get(group);
      alternatives.set(node.path, (alternatives.get(node.path) ?? 0) + node.maxRank);
    }
  }
  for (const alternatives of pathCapacity.values()) capacity += Math.max(...alternatives.values());
  const minimum = talent.rowRequirement ?? Math.min(5 * talent.row, capacity);
  if (earlier.reduce((sum, node) => sum + (ranks[node.id] ?? 0), 0) < minimum) return 'row';
  if (prerequisites(talent).some(id => (ranks[id] ?? 0) < (index.talents.get(id)?.maxRank ?? 1))) return 'requires';
  return null;
}

export function talentLinks(talent) {
  return prerequisites(talent);
}

export function calculate(build, index) {
  const job = classDetails(build.job, index);
  const original = classDetails(classLine(build.job, index)[0], index);
  const stats = { ...statDefaults, ...build.stats, maxHp: job.hp ?? null, armor: original.armor ?? null };
  const sourceGaps = [];
  const messages = [];
  const skillBonuses = new Map();
  const skillEffects = new Map();
  const worn = new Map();
  const equippedItems = new Map();
  const setBonuses = [];
  let cardDiscovery = 0;
  let poringEquipped = false;
  const add = (effects, multiplier = 1, primaryRounding = false) => {
    for (const [key, value] of Object.entries(effects ?? {})) {
      if (!Number.isFinite(value)) continue;
      if (key === 'pickupRadius') stats[key] *= 1 + value * multiplier;
      else if (stats[key] !== null) stats[key] = (stats[key] ?? 0) + (primaryRounding && (BASE_STATS.includes(key) || key === 'extraProjectiles') ? Math.round(value * multiplier) : value * multiplier);
    }
  };

  const addAffix = (affix, multiplier, record) => {
    const key = Object.hasOwn(AFFIX_STATS, affix.stat) ? AFFIX_STATS[affix.stat] : null;
    if (!key) sourceGaps.push(record);
    else if (key === 'skill' && affix.skill) skillBonuses.set(affix.skill, (skillBonuses.get(affix.skill) ?? 0) + affix.value * multiplier);
    else if (key !== 'skill') add({ [key]: affix.value }, multiplier, true);
  };

  if (job.hp == null) sourceGaps.push('job');
  if (build.incomplete) sourceGaps.push('snapshot');
  for (const [slot, gear] of Object.entries(build.equipment)) {
    const item = itemDetails(gear.id, index);
    if (!item) { sourceGaps.push(`equip:${slot}`); continue; }
    if (equipEligibility(item, slot, build, index)) { messages.push(`equip:${slot}`); continue; }
    if (slot === 'shield' && usesTwoHands(itemDetails(build.equipment.weapon?.id, index))) { messages.push(`equip:${slot}`); continue; }
    equippedItems.set(slot, item);
    const multiplier = equipmentMultiplier(item, gear);
    const base = gearBase(item, gear, multiplier);
    if (!base || !item.full) sourceGaps.push(`equip:${slot}`);
    if (base) add(base);
    add(item.stats, multiplier, true);
    const fixedTier = effectiveItemTier(item, gear, true);
    if (fixedTier) for (const [key, value] of item.fixed ?? []) add({ [key]: value * fixedTier }, multiplier, true);
    for (const affix of gear.affixes) addAffix(affix, multiplier, `equip:${slot}`);
    for (const affix of [gear.engraving, validatedDifficultyAffix(gear)]) {
      if (affix?.stat !== 'skill' && affix?.value > 0) addAffix(affix, multiplier, `equip:${slot}`);
    }
    const [minimum, maximum] = holeRange(item, gear.quality);
    gear.cards.slice(0, bounded(gear.holes, minimum, maximum)).forEach(id => {
      if (!id) return;
      const card = cardDetails(id, index);
      if (!card) { sourceGaps.push(`card:${slot}`); return; }
      if (!cardFits(card, item)) { messages.push(`card:${slot}`); return; }
      if (!card.full && !card.permanentEffectsVerified) sourceGaps.push(`card:${slot}`);
      add(card.stats, 1, true);
      poringEquipped ||= card.extraStartingSkillPick === true;
      cardDiscovery = Math.max(cardDiscovery, num(card.discoveryBonus));
    });
    worn.set(Number(gear.id), Math.max(worn.get(Number(gear.id)) ?? 0, gear.tier));
  }
  add({ discovery: cardDiscovery });

  if (build.pet) {
    const pet = index.pets.get(build.pet.id);
    const multiplier = petMultiplier(build.pet);
    if (pet?.stats && multiplier !== null) add(pet.stats, multiplier, true);
    else sourceGaps.push('pet');
  }

  const weaponType = equippedItems.get('weapon')?.weaponType;
  const shield = equippedItems.get('shield')?.part === 'shield';
  for (const [id, amount] of Object.entries(build.talents)) {
    if (amount <= 0) continue;
    const talent = index.talents.get(id);
    if (!talent) { sourceGaps.push(`talent:${id}`); continue; }
    if (talentIssue(talent, build.talents, build, index)) { messages.push(`talent:${id}`); continue; }
    if ((talent.weapons?.length && !talent.weapons.includes(weaponType)) || (talent.needsShield && !shield)) {
      messages.push(`inactive:${id}`);
      continue;
    }
    if (talent.effects?.[amount]) add(talent.effects[amount]);
    else if (talent.stats) add(talent.stats, amount);
    else if (talent.statFormula !== false && !talent.learn && !talent.modifications) sourceGaps.push(`talent:${id}`);
    if (talent.skillId && talent.modifications) {
      const active = skillEffects.get(talent.skillId) ?? {};
      for (const [type, value] of Object.entries(talent.modifications)) {
        if (Number.isFinite(value)) active[type] = type === 'splashR' ? Math.max(active[type] ?? 0, value) : (active[type] ?? 0) + value * amount;
      }
      skillEffects.set(talent.skillId, active);
      if (Number.isFinite(talent.modifications.dmg)) skillBonuses.set(talent.skillId, (skillBonuses.get(talent.skillId) ?? 0) + talent.modifications.dmg * amount);
    }
    const skills = talent.skillStats ?? (talent.mod?.per?.dmg ? { [talent.mod.skill]: talent.mod.per.dmg } : {});
    for (const [skill, value] of Object.entries(skills)) if (Number.isFinite(value)) skillBonuses.set(skill, (skillBonuses.get(skill) ?? 0) + value * amount);
  }

  for (const set of source.sets) {
    const pieces = set.pieces.filter(group => group.some(id => worn.has(id) && worn.get(id) >= set.tier)).length;
    if (!pieces) continue;
    const thresholds = Object.keys(set.bonus).filter(threshold => Number(threshold) <= pieces);
    for (const threshold of thresholds) add(set.bonus[threshold]);
    setBonuses.push({ name: set.name, pieces, total: set.pieces.length, thresholds, tier: set.tier });
  }
  for (const entry of build.manual) addAffix(entry, 1, 'manual');

  const softened = stat => stats[stat] - .5 * Math.max(0, build.stats[stat] - 99);
  stats.atkRanged = stats.atk + softened('str') + 3 * softened('dex');
  stats.atk += 3 * softened('str');
  stats.matk += 3 * softened('int');
  stats.haste += ((1 / .6 - 1) / 99) * stats.agi;
  stats.flee = Math.min(.5, stats.flee + .002 * stats.agi + .001 * stats.luk);
  stats.critChance += .003 * stats.luk;
  stats.doubleChance += .001 * stats.dex + .0005 * stats.luk;
  if (stats.maxHp !== null) stats.maxHp = Math.max(30, Math.round(stats.maxHp * (1 + .02 * stats.vit + stats.maxHpPct) * (stats.berserk > 0 ? .4 : 1)));
  stats.regen += .1 * stats.vit;
  stats.potionMult += .02 * stats.vit;
  const reduction = stats.damageReduction * 100;
  stats.damageReduction = reduction > 0 ? .85 * reduction / (reduction + 40) : stats.damageReduction;
  stats.stageJobDamage = jobDamageMultiplier(build.job);
  stats.raidJobDamage = jobDamageMultiplier(build.job, { raid: true });
  stats.extraStartingSkillPicks = Number(build.rebirth === 10) + Number(poringEquipped);
  stats.pvpRevives = Math.min(3, stats.revives);
  return { stats, setBonuses, sourceGaps: [...new Set(sourceGaps)], messages, skillBonuses, skillEffects,
    remainingStats: statBudget(build.level, build.rebirth) - spentStats(build.stats) };
}
