import {
  AFFIX_STATS, BASE_STATS, GEAR_SLOTS, cardDetails, cardFits, classDetails, classLine, equipEligibility,
  equipmentMultiplier, gearBase, holeRange, itemDetails, petMultiplier, raidUpgradeCardScale, raidUpgradeStart,
  usesTwoHands, validatedDifficultyAffix,
} from './bd-rules.js';
import {
  cardAdjustments, cardChapter, cardGrade, cardModelAdjustments, damagingScoreSkills, equipmentWithNoInnateBonuses,
  knownScoreSkills, raidCardBoss, raidCardExtraMultiplier,
} from './bd-score-data.js';
import rules from './bd-source-data.js';

export const SCORE_REFERENCE = 'https://ro.hans-webgametw.com/build/main-BNOcv2PN.hz8777eef7.js';
const weights = {
  damageMult: 250, speedMult: 120, areaMult: 100, extraProjectiles: 30, armor: 4,
  damageReduction: 250, maxHp: .25, maxHpPct: 180, regen: 12, regenStill: 6, regenMoving: 6,
  regen5: 2, lifesteal: 300, discovery: 80, dotDmg: 80, critChance: 150, pierceChance: 60,
  critMult: 50, doubleChance: 150, flee: 220, expMult: 60, zenyMult: 30, potionMult: 20,
  bossUndeadMult: 70, bossEliteMult: 70, lowHpDamage: 40, lowHpBleed: 50, endureReduction: 60,
  endureReflect: 40, berserk: 20, bleedLifesteal: 50, petrifyChance: 80, stunChance: 120,
  revives: 60, castHaste: 60, haste: 250, atk: .3, matk: .3, str: 1, agi: 1.5, vit: 1.5,
  int: 1, dex: 1.5, luk: 1.5, pickupRadius: 40,
};
const classWeights = {
  melee: { atk: 1.2, str: 3, reachMult: 80, critChance: 180, castHaste: 40 },
  ranged: { atk: 1.2, dex: 3, projSpeedMult: 40, extraProjectiles: 50, critChance: 180, pierceChance: 150, castHaste: 40 },
  magic: { matk: 1.2, int: 3, dex: 2.5, atk: .2, str: .3, castHaste: 180, critChance: 180, doubleChance: 40 },
};
const defenseWeight = 250 * (21 / 101 - 20 / 100);
const integerEffects = new Set([...BASE_STATS, 'revives', 'extraProjectiles']);
const ordinaryCardScale = [1, 1.5, 2, 2.5, 3, 3.5];
const raidCardScale = [1.5, 2, 2.5, 3, 10 / 3];
// Separate GS additions for the raid cards with conditional combat effects.
const raidUpgradeAdjustments = {
  4143: [19.2, 32.64, 48.96, 63.65, 76.42], 4145: [5, 5, 5, 5, 5],
  4456: [16, 27.2, 40.8, 53.04, 63.68], 4534: [16, 27.2, 40.8, 53.04, 63.68],
  4601: [16, 27.2, 40.8, 53.04, 63.68], 4980: [25.6, 43.52, 65.28, 84.86, 101.89],
  4983: [12.8, 21.76, 32.64, 42.43, 50.94], 4985: [19.2, 32.64, 48.96, 63.65, 76.42],
};
const commonChapterFourAdjustment = [14.2, 15, 15.7, 16.3, 16.9, 17.3, 16, 34.6, 58.82, 88.23, 114.7, 137.71];
const chapterFourAdjustments = {
  4357: [15.62, 16.5, 17.27, 17.93, 18.59, 19.03, 17.6, 38.06, 64.7, 97.05, 126.17, 151.48],
  4363: [12.78, 13.5, 14.13, 14.67, 15.21, 15.57, 14.4, 31.14, 52.94, 79.41, 103.23, 123.94],
  4367: [18.46, 19.5, 20.41, 21.19, 21.97, 22.75, 20.8, 45.5, 77.35, 116.03, 150.83, 181.09],
  4359: commonChapterFourAdjustment, 4365: commonChapterFourAdjustment, 4374: commonChapterFourAdjustment, 4403: commonChapterFourAdjustment,
};
const roundScore = value => Math.max(0, Math.round(value));

function effectWeight(key, scaling) {
  return classWeights[scaling]?.[key] ?? weights[key] ?? 0;
}

function bonusPoints(effects, scaling) {
  return Object.entries(effects ?? {}).reduce((score, [key, value]) =>
    score + effectWeight(key, scaling) * (integerEffects.has(key) ? Math.round(value) : value), 0);
}

// The later card rules compare the original weighting with a model for each chapter.
const chapters = [
  { damage: 1.3, haste: 1.4, cast: 1.2, crit: .15, critMul: 1.7, boss: 1.1, area: .1, speed: .1,
    reduction: 20, flee: .1, hpMul: 1.6, hp: 1000, hit: 60, dot: 0, double: .03 },
  { damage: 1.6, haste: 1.7, cast: 1.3, crit: .3, critMul: 1.9, boss: 1.25, area: .25, speed: .2,
    reduction: 50, flee: .2, hpMul: 2.2, hp: 1800, hit: 400, dot: .1, double: .08 },
  { damage: 2, haste: 2, cast: 1.5, crit: .5, critMul: 2.2, boss: 1.4, area: .4, speed: .3,
    reduction: 90, flee: .3, hpMul: 2.8, hp: 2500, hit: 2000, dot: .2, double: .12 },
];

function modeledCardScore(effects, chapter, scaling) {
  const c = chapters[chapter - 1];
  const gain = (value, additional) => Math.log((value + additional) / value);
  const radius = value => value > 0 ? 1 + value / (1 + value / 2) : 1 + value;
  const reduction = value => value > 0 ? .85 * value / (value + 40) : value / 100;
  const critEffect = (chance, damage) => 1 + Math.min(chance, 1) * (damage - 1 + 5 * Math.max(0, chance - 1));
  const adjusted = {
    damageMult: x => gain(c.damage, x),
    haste: x => .9 * gain(c.haste, x),
    castHaste: x => (scaling === 'magic' ? .6 : .15) * gain(c.cast, x),
    critChance: x => Math.log(critEffect(c.crit + x, c.critMul) / critEffect(c.crit, c.critMul)),
    critMult: x => Math.log(critEffect(c.crit, c.critMul + x) / critEffect(c.crit, c.critMul)),
    bossEliteMult: x => .35 * gain(c.boss, x),
    bossUndeadMult: x => .4 * gain(c.boss, x),
    areaMult: x => .5 * Math.log(radius(c.area + x) / radius(c.area)),
    speedMult: x => .5 * Math.log(radius(c.speed + x) / radius(c.speed)),
    doubleChance: x => gain(1 + .8 * c.double, .8 * x),
    dotDmg: x => gain(1 + .3 * c.dot, .3 * x),
    pierceChance: x => (scaling === 'ranged' ? .6 : .24) * x,
    stunChance: x => .25 * x,
    damageReduction: x => Math.log((1 - reduction(c.reduction)) / (1 - reduction(c.reduction + 100 * x))),
    flee: x => Math.log((1 - c.flee) / (1 - Math.min(.5, c.flee + x))),
    armor: x => x < c.hit ? -gain(c.hit, -x) : .5,
    maxHp: x => gain(c.hp, x),
    maxHpPct: x => gain(c.hpMul, x),
    regen: x => Math.log(Math.max(.01, 1 + 40 * x / (c.hp * c.hpMul))),
    regenMoving: x => Math.log(Math.max(.01, 1 + 20 * x / (c.hp * c.hpMul))),
    regenStill: x => Math.log(Math.max(.01, 1 + 20 * x / (c.hp * c.hpMul))),
    revives: x => .5 * Math.log1p(x),
  };
  let score = 0;
  for (const [key, bonus] of Object.entries(effects ?? {})) {
    if (BASE_STATS.includes(key)) score += effectWeight(key, scaling) * Math.round(bonus);
    else if (Object.hasOwn(adjusted, key)) score += 250 * adjusted[key](integerEffects.has(key) ? Math.round(bonus) : bonus);
  }
  return roundScore(score);
}

function cardPoints(id, scaling, index) {
  const number = Number(id);
  const baseId = number % 1000000;
  const rank = Math.floor(number / 1000000);
  const base = cardDetails(String(baseId), index);
  if (!base) return null;
  if (baseId === 94441) {
    const original = cardPoints(4441, scaling, index);
    return original == null ? null : Math.round(original * .8);
  }
  if (baseId === 4144) {
    const revives = cardDetails(String(id), index)?.stats?.revives;
    if (!Number.isFinite(revives) || revives < 1) return null;
    const weight = 1 + .3 * (Math.min(revives, 6) - 1) + .75 * Math.max(0, revives - 6);
    return roundScore(60 * weight);
  }
  const chapterFour = base.scaleFamily === 'chapter4';
  const openingAegis = baseId === 4988 && base.originChapter === 4;
  const card = rank ? cardDetails(String(id), index) : base;
  const conditionalScoreKnown = Object.hasOwn(raidUpgradeAdjustments, baseId);
  if (!card || !chapterFour && !openingAegis && !conditionalScoreKnown && (!base.full || !card.full)) return null;
  const raid = rank === 6 || rank >= 30;
  const plus = rank >= 7 && rank < 12;
  const raidEnhancement = card.raidEnhancement;
  const difficulty = rank >= 30 && rank <= 34 ? rank - 29 : 0;
  const grade = cardGrade[baseId] ?? 'normal';
  const factor = chapterFour || openingAegis ? card.effectMultiplier
    : raidEnhancement ? raidUpgradeCardScale[grade][raidEnhancement - 1] : rules.cardVariants.cardMultK[grade]?.[rank];
  if (!Number.isFinite(factor) || chapterFour && !card.full && !chapterFourAdjustments[baseId]) return null;
  const effects = chapterFour || openingAegis ? card.stats : Object.fromEntries(Object.entries(base.stats ?? {}).map(([key, value]) => [key, value * factor]));
  const phase = difficulty ? 11 + difficulty : Math.min(11, rank);
  const adjustment = openingAegis ? 6 : Math.round(raidEnhancement ? raidUpgradeAdjustments[baseId]?.[raidEnhancement - 1] ?? 0
    : (chapterFour ? chapterFourAdjustments : cardAdjustments)[baseId]?.[phase] ?? 0);
  const modelAdjustment = chapterFour || openingAegis || raidEnhancement ? adjustment
    : Math.round(cardModelAdjustments[baseId]?.[phase] ?? adjustment);
  const chapter = chapterFour ? 4 : cardChapter[base.monsterId] ?? 1;
  const modelChapter = raid || chapter >= 3 ? 3 : chapter === 2 ? phase <= 2 ? 2 : 3 : phase <= 2 ? 1 : 2;
  let score = Math.max(roundScore(bonusPoints(effects, scaling)) + adjustment, modeledCardScore(effects, modelChapter, scaling) + modelAdjustment);
  const floor = raid && Object.hasOwn(raidCardBoss, baseId) ? raidCardBoss[baseId] ? 30 : 20 :
    index.stageMvp.has(base.monsterId) ? 30 : index.stageMinis.has(base.monsterId) ? 20 : 0;
  const raidScale = raidEnhancement ? factor / 4.2 : raidCardScale[difficulty - 1] ?? 1;
  const floorFactor = chapterFour || plus ? factor : ordinaryCardScale[rank] ??
    (raid ? Math.max(raidCardExtraMultiplier[baseId] ?? 0, 3.5) * 1.2 * raidScale : 1);
  score = Math.max(score, Math.round(floor * floorFactor));
  const leanOn = 20 * (raid ? 4.2 * raidScale : floorFactor);
  if (score > 0 && score < leanOn) score += Math.round((leanOn - score) * .25);
  if (!rank) return score;
  const earlier = rank === 7 ? 5 : rank === 30 || rank === raidUpgradeStart ? 6 : rank - 1;
  const previous = cardPoints(baseId + earlier * 1000000, scaling, index);
  return previous == null ? null : Math.max(score, previous);
}

function pieceScore(gear, item, scaling, learnedSkills, index) {
  const incomplete = [];
  const multiplier = equipmentMultiplier(item, gear);
  const base = gearBase(item, gear, multiplier);
  if (!base) incomplete.push('tier');
  const tier = gear.tier + Number(gear.raidGrade);
  let bonus = 0;
  if (!equipmentWithNoInnateBonuses.has(Number(item.id))) {
    if (!item.full) incomplete.push('item');
    bonus += bonusPoints(item.stats, scaling);
  }
  const fixed = item.fixed ?? [];
  if (!tier && fixed.length) incomplete.push('tier');
  for (const [key, value] of fixed) {
    bonus += bonusPoints({ [key]: value * Math.min(11, tier) }, scaling);
  }
  const extras = [...gear.affixes, ...[gear.engraving, validatedDifficultyAffix(gear)]
    .filter(affix => affix && affix.stat !== 'skill' && affix.value > 0)];
  let skillBonus = 0;
  for (const affix of extras) {
    if (affix.stat === 'skill') {
      if (affix.skill && !knownScoreSkills.has(affix.skill)) incomplete.push('skill');
      else if (learnedSkills.has(affix.skill) && damagingScoreSkills.has(affix.skill)) skillBonus += affix.value * 60;
      continue;
    }
    if (Object.hasOwn(AFFIX_STATS, affix.stat)) {
      bonus += bonusPoints({ [AFFIX_STATS[affix.stat]]: affix.value }, scaling);
    }
  }
  const physical = base ? effectWeight('atk', scaling) * base.atk + effectWeight('matk', scaling) * base.matk + defenseWeight * base.def : 0;
  const quality = item.starter ? 0 : 3 * tier * (1 + .25 * gear.quality);
  const [min, max] = holeRange(item, gear.quality);
  const cards = gear.cards.slice(0, Math.min(max, Math.max(min, gear.holes)));
  let points = roundScore(physical + (bonus + skillBonus) * multiplier + quality);
  for (const id of cards) {
    if (!id) continue;
    if (!cardFits(cardDetails(id, index), item)) {
      incomplete.push('card');
      continue;
    }
    const value = cardPoints(id, scaling, index);
    if (!Number.isFinite(value)) incomplete.push('card');
    else points += value;
  }
  return { points: usesTwoHands(item) ? Math.round(points * 1.75) : points, incomplete };
}

function loadout(build, index) {
  const { scaling } = classDetails(build.job, index);
  if (!Object.hasOwn(classWeights, scaling ?? '')) return null;
  const ancestry = new Set(classLine(build.job, index));
  const learnedSkills = new Set([...ancestry].flatMap(job => index.classes.get(job)?.skillIds ?? []));
  for (const talent of index.talents.values()) {
    if (talent.learn && ancestry.has(talent.classId)) learnedSkills.add(talent.learn);
  }
  const slots = GEAR_SLOTS.map(slot => {
    const gear = build.equipment[slot];
    if (!gear) return { points: 0, incomplete: [] };
    const item = itemDetails(gear.id, index);
    if (!item) return { points: 0, incomplete: ['item'] };
    if (equipEligibility(item, slot, build, index) ||
        (slot === 'shield' && usesTwoHands(itemDetails(build.equipment.weapon?.id, index)))) {
      return { points: 0, incomplete: ['invalid'] };
    }
    return pieceScore(gear, item, scaling, learnedSkills, index);
  });
  const pet = build.pet;
  const petDefinition = pet ? index.pets.get(pet.id) : null;
  const multiplier = petMultiplier(pet);
  const knowsPet = pet === null || Boolean(petDefinition?.stats && multiplier !== null);
  const petPoints = knowsPet && pet ? roundScore(bonusPoints(petDefinition.stats, scaling) * multiplier) : 0;
  return { slots, knowsPet, petPoints };
}

export function scoreBuild(build, index, original) {
  const current = loadout(build, index);
  if (!current) return { status: 'unavailable', points: null, issues: ['class'] };
  const { slots, knowsPet, petPoints } = current;
  const issues = [...new Set(slots.flatMap(slot => slot.incomplete))];
  if (!knowsPet) issues.push('pet');
  if (build.scoreEquipmentIncomplete) issues.push('snapshot');
  const points = slots.reduce((sum, slot) => sum + slot.points, petPoints);

  if (original?.sourceGs && build.job === original.job) {
    const prior = loadout(original, index);
    const optionsChanged = GEAR_SLOTS.map((slot, i) => i).filter(i =>
      JSON.stringify(build.equipment[GEAR_SLOTS[i]]) !== JSON.stringify(original.equipment[GEAR_SLOTS[i]]) ||
      slots[i].incomplete.includes('invalid') !== prior.slots[i].incomplete.includes('invalid'));
    const samePet = JSON.stringify(build.pet) === JSON.stringify(original.pet);
    if (!optionsChanged.length && samePet) return { status: 'original', points: original.sourceGs.value, issues: [] };
    if (!original.scoreEquipmentIncomplete && (samePet || (knowsPet && prior.knowsPet)) &&
        optionsChanged.every(i => !slots[i].incomplete.length && !prior.slots[i].incomplete.length)) {
      const delta = optionsChanged.reduce((sum, i) => sum + slots[i].points - prior.slots[i].points, petPoints - prior.petPoints);
      if (original.sourceGs.value + delta >= 0) return { status: 'delta', points: original.sourceGs.value + delta, delta, issues: [] };
    }
  }
  return { status: issues.length ? 'partial' : 'calculated', points, issues };
}
