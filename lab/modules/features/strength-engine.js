import { createCalculator, raidHealerMultiplier } from './calculator-engine.js';
import {
  BASE_STATS, GEAR_SLOTS, VERSION, calculate, cardDetails, cardFits, cardVariants, classDetails, classLine,
  emptyBuild, equipEligibility, equipmentMultiplier, gearBase, holeRange, isRefinable,
  itemDetails, maxJob, makeIndex, petMultiplier, spentStats, statBudget, talentIssue, talentLinks, usesTwoHands,
} from './bd-rules.js';
import { scoreBuild } from './bd-score.js';

const budget = Object.freeze({ level: 99, jobLevel: 70, rebirth: 10, quality: 4, refine: 10, star: 10, tier: 10, gender: 'm' });
const profiles = ['overall', 'offense', 'survival', 'support', 'stats', 'gs'];
const mainStat = { melee: 'str', ranged: 'dex', magic: 'int' };
const panelAttack = { melee: 'atk', ranged: 'atkRanged', magic: 'matk' };
const pvpModes = new Set(['arena', 'guild-war', 'battlefield']);
const compareName = (a, b) => a.localeCompare(b, 'zh-Hant');
const limit = (value, low, high) => Math.max(low, Math.min(high, Number.isFinite(value) ? value : low));
const positive = (value, fallback = 0) => Number.isFinite(value) ? Math.max(0, value) : fallback;
const average = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
const product = values => values.reduce((total, value) => total * value, 1);

const metricRows = [
  ['overall', '綜合強度'], ['stats', '六項素質合計'], ['panel', '綜合屬性面板'], ['offense', '輸出能力'], ['survival', '生存能力'],
  ['support', '支援能力'], ['gs', 'BD 戰力 GS'],
  ['str', '力量 STR'], ['agi', '敏捷 AGI'], ['vit', '體質 VIT'], ['int', '智力 INT'], ['dex', '靈巧 DEX'], ['luk', '幸運 LUK'],
  ['atk', '近戰物攻 ATK'], ['matk', '魔法攻擊 MATK'], ['atkRanged', '遠程物攻'], ['maxHp', '最大生命 HP'],
  ['def', '裝備防禦 DEF'], ['armor', '護甲'], ['critChance', '暴擊率'], ['critMult', '暴擊倍率'],
  ['damageReduction', '減傷'], ['flee', '閃避'], ['haste', '急速'], ['castHaste', '施法急速'],
  ['regen', '生命回復'], ['speedMult', '移動速度'], ['areaMult', '範圍'], ['damageMult', '傷害倍率'],
  ['doubleChance', '雙重施放率'], ['pierceChance', '穿透率'], ['revives', '復活次數'],
];
const percentMetrics = new Set(['critChance', 'critMult', 'damageReduction', 'flee', 'haste', 'castHaste', 'speedMult',
  'areaMult', 'damageMult', 'doubleChance', 'pierceChance']);
const panelMetrics = new Set(metricRows.slice(7).map(([id]) => id));
const metrics = metricRows.map(([id, name]) => ({ id, name, unit: percentMetrics.has(id) ? 'percent' : panelMetrics.has(id) || id === 'gs' ? 'value' : 'index' }));

// Relative weights are modelling choices and are shared by every character in each mode.
const modeWeights = {
  overall: [.50, .32, .18], expedition: [.65, .29, .06], raid: [.47, .25, .28],
  solo: [.55, .40, .05], story: [.58, .37, .05], tower: [.52, .43, .05],
  boss: [.69, .24, .07], battlefield: [.36, .34, .30], arena: [.47, .43, .10],
  'guild-war': [.37, .31, .32], festival: [.60, .32, .08], custom: [.50, .32, .18],
};
const areaBias = {
  overall: .45, expedition: .72, raid: .35, solo: .54, story: .50, tower: .63,
  boss: .16, battlefield: .65, arena: .14, 'guild-war': .69, festival: .74, custom: .45,
};
const supportSkills = {
  heal: 1.8, highness_heal: 2.25, sanctuary: 2, epiclesis: 2.4, safety_wall: 1.3, blessing: 1.2,
  benedictio: 1, impositio: 1, magnificat: 1.1, oratio: 1.25, decrease_agi: .9, frigg_song: 1.7,
  windmill_rush: 1, vacuum_extreme: 1.25, frost_nova: .7, ice_wall: .8,
};
const healingSkills = new Set(['heal', 'highness_heal', 'sanctuary', 'epiclesis', 'frigg_song']);
const elements = new Set(['neutral', 'water', 'earth', 'fire', 'wind', 'poison', 'holy', 'shadow', 'ghost', 'undead']);

const statsWeights = {
  offense: { main: 9, agi: 5, luk: 3, dex: 2.5, vit: .75, int: .5, str: .4 },
  survival: { vit: 10, agi: 5, luk: 2.5, main: 2.7, dex: 1, int: .6, str: .5 },
  support: { vit: 6, int: 5, dex: 4.2, agi: 4, main: 3, luk: 2, str: .7 },
  overall: { main: 8, agi: 4.6, vit: 4, dex: 2.3, luk: 2.3, int: .8, str: .6 },
  stats: { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1, main: 1 },
};
const effectWeights = {
  offense: { atk: .34, atkRanged: .28, matk: .34, damageMult: 92, haste: 66, castHaste: 34, critChance: 62,
    critMult: 40, pierceChance: 25, bossEliteMult: 55, bossUndeadMult: 20, areaMult: 37, reachMult: 24, doubleChance: 33,
    extraProjectiles: 18, dotDmg: 25, projSpeedMult: 14 },
  survival: { maxHp: .035, maxHpPct: 115, armor: 4.5, def: .23, damageReduction: 140, flee: 85, regen: 4.2,
    revives: 22, potionMult: 15, lifesteal: 145, speedMult: 31, endureReduction: 46 },
  support: { castHaste: 70, haste: 55, areaMult: 54, speedMult: 29, regen: 2.1, potionMult: 24, damageReduction: 47,
    stunChance: 120, petrifyChance: 100, reachMult: 28, maxHp: .012, armor: 1.5, flee: 22 },
};

function allocateStats(profile, scaling) {
  const weights = statsWeights[profile] ?? statsWeights.overall;
  const stats = Object.fromEntries(BASE_STATS.map(stat => [stat, 1]));
  let available = statBudget(budget.level, budget.rebirth);
  for (;;) {
    const choices = BASE_STATS.map((stat, index) => {
      const value = stats[stat];
      const cost = 2 + Math.floor((value - 1) / 10);
      const weight = stat === mainStat[scaling] ? Math.max(weights.main, weights[stat]) : weights[stat];
      const softening = profile === 'stats' || value < 99 ? 1 : .55;
      return { stat, value, cost, valuePerPoint: weight * softening / cost, index };
    }).filter(row => row.value < 150 && row.cost <= available)
      .sort((a, b) => b.valuePerPoint - a.valuePerPoint || a.value - b.value || a.index - b.index);
    if (!choices.length) return stats;
    stats[choices[0].stat]++;
    available -= choices[0].cost;
  }
}

function effectPotential(effects, profile, scaling) {
  const desired = effectWeights[profile];
  return Object.entries(effects ?? {}).reduce((sum, [stat, value]) => {
    if (!Number.isFinite(value)) return sum;
    if (BASE_STATS.includes(stat)) {
      const weights = statsWeights[profile] ?? statsWeights.overall;
      return sum + value * (stat === mainStat[scaling] ? Math.max(weights[stat], weights.main) : weights[stat]);
    }
    if (['atk', 'matk', 'atkRanged'].includes(stat) && stat !== panelAttack[scaling]) {
      return sum + (scaling === 'ranged' && stat === 'atk' ? .28 * value : .03 * value);
    }
    const weight = desired?.[stat] ?? (profile === 'gs' ? .60 : profile === 'stats' ? .02
      : profile === 'overall' ? .55 * (effectWeights.offense[stat] ?? 0) + .30 * (effectWeights.survival[stat] ?? 0) + .15 * (effectWeights.support[stat] ?? 0)
      : 0);
    return sum + value * weight;
  }, 0);
}

function findScenarios(catalog, calculator) {
  const overall = { id: 'overall', name: '全玩法綜合', mode: 'overall', notes: ['以各玩法可比較的模型指標評分。'] };
  const selectableModes = calculator.modes.filter(mode => calculator.activities.some(row => row.mode === mode.id));
  const modes = [{ id: 'overall', name: '全玩法綜合' }, ...selectableModes];
  const scenarios = [overall];
  const raids = new Map((catalog.dungeons ?? []).map(row => [row.id, row]));
  for (const mode of selectableModes) {
    const items = calculator.activities.filter(row => row.mode === mode.id);
    scenarios.push({ id: mode.id, name: `${mode.name}綜合`, mode: mode.id, notes: ['各玩法綜合分使用該玩法範圍內的活動與原始規則。'] });
    for (const item of items) {
      const choices = item.difficulties.flatMap(difficulty => item.laps.map(lap => ({ difficulty, lap })));
      for (const { difficulty, lap } of choices) {
        const suffix = [item.difficulties.length > 1 && difficulty.name, item.laps.length > 1 && lap.name].filter(Boolean);
        const hardRaid = mode.id === 'raid' && Number(difficulty.id) > 0;
        const referenceGs = positive(hardRaid ? difficulty.leaderGs : lap.gate ?? item.minGs);
        scenarios.push({
          id: [mode.id, item.id, difficulty.id, lap.id].join('/'),
          mode: mode.id, activityId: item.id, difficultyId: difficulty.id, lapId: lap.id,
          name: [item.name, ...suffix].join('・'), item: raids.get(item.id) ? { ...item, ...raids.get(item.id) } : item,
          minGs: referenceGs, difficulty, lap,
          notes: [
            ...(raids.get(item.id)?.notes ?? []),
            ...(hardRaid ? [referenceGs > 0 ? `公開隊長 GS 門檻 ${referenceGs}，按隊長的副本戰力核對。`
              : '此難度的隊長門檻依遊戲大廳顯示。']
              : referenceGs > 0 ? [`公開入場門檻 GS ${referenceGs}，以角色實際值為準。`] : []),
          ],
        });
      }
    }
  }
  return { modes, scenarios };
}

function availableGear(catalog, index) {
  const tiers = new Map();
  for (const activity of [...(catalog.stages ?? []), ...(catalog.dungeons ?? [])]) {
    const highest = Math.max(positive(activity.tier), ...(activity.laps ?? []).map(row => positive(row.tier)));
    for (const id of activity.equipmentIds ?? []) tiers.set(String(id), Math.max(tiers.get(String(id)) ?? 0, highest));
  }
  return [...index.gear.keys()].flatMap(id => {
    const item = itemDetails(id, index);
    const tier = tiers.get(id) ?? positive(index.itemTiers.get(id));
    if (!item?.full || item.starter || tier <= 0) return [];
    const gear = {
      id, tier: Math.min(tier, budget.tier), quality: budget.quality, refine: isRefinable(item) ? budget.refine : 0, star: budget.star,
      raidGrade: false, difficulty: 0, holes: holeRange(item, budget.quality)[1], cards: [], affixes: [],
    };
    const multiplier = equipmentMultiplier(item, gear);
    const base = gearBase(item, gear, multiplier);
    if (!base) return [];
    const effects = { ...base };
    for (const [stat, value] of Object.entries(item.stats ?? {})) effects[stat] = (effects[stat] ?? 0) + value * multiplier;
    for (const [stat, value] of item.fixed ?? []) effects[stat] = (effects[stat] ?? 0) + value * gear.tier * multiplier;
    return [{ item, gear, effects }];
  });
}

function availableCards(index) {
  return [...index.cards.values()].filter(row => row.id < 1_000_000).flatMap(row =>
    cardVariants(row.id, index).filter(card => {
      if (!card || !(card.full || card.permanentEffectsVerified)) return false;
      const raidGrade = card.rarity ?? row.rarity ?? index.monsters.get(row.monsterId)?.boss;
      return !(card.raidEnhancement > 3 && raidGrade !== 'mvp');
    }).map(card => ({ card, family: String(row.id) })));
}

function talentValue(node, profile, scaling, weapon, shield, index) {
  const active = !(node.weapons?.length && !node.weapons.includes(weapon)) && (!node.needsShield || shield);
  if (!active) return -10 - node.row * .01;
  const effect = node.stats ?? Object.fromEntries(Object.entries(node.effects?.[node.maxRank] ?? {}).map(([stat, value]) => [stat, value / node.maxRank]));
  const learned = index.skills.get(node.learn);
  const support = supportSkills[node.learn] ?? 0;
  const offence = learned?.baseCooldown > 0 && !learned.tags?.includes('buff') ? 10 / learned.baseCooldown : 0;
  const ability = profile === 'support' ? 4 * support + offence * .5 : profile === 'survival' ? 2 * support + offence * .3 : support * .6 + offence * 2;
  const matching = node.modifications?.dmg ?? node.mod?.per?.dmg ?? 0;
  return effectPotential(effect, profile, scaling) + ability + (profile === 'offense' || profile === 'overall' ? 24 : 4) * positive(matching);
}

function allocateTalents(context, build, profile, weapon, shield) {
  const { index, talentGroups } = context;
  const scaling = classDetails(build.job, index).scaling;
  const ranks = {};
  for (const classId of classLine(build.job, index)) {
    const nodes = talentGroups.get(classId) ?? [];
    const talentIndex = { ...index, talents: new Map(nodes.map(node => [node.id, node])) };
    const classRank = classDetails(classId, index).rank;
    const branches = classRank === 1 ? [null] : [...new Set(nodes.map(node => node.branch))];
    const allowance = classId === build.job ? build.jobLevel : maxJob(classId, index);
    const options = branches.map(branch => {
      const activeNodes = nodes.filter(node => branch === null || node.branch === branch);
      const preference = activeNodes.map(node => ({
        node, value: talentValue(node, profile, scaling, weapon, shield, index),
        pathGroup: node.path?.slice(0, node.path.lastIndexOf('.')),
        links: talentLinks(node).map(id => [id, index.talents.get(id)?.maxRank ?? 1]),
      }))
        .sort((a, b) => b.value - a.value || a.node.row - b.node.row || a.node.col - b.node.col || compareName(a.node.id, b.node.id));
      const result = { ...ranks };
      const rowTotals = new Map();
      const paths = new Map();
      const rowCount = 1 + Math.max(...activeNodes.map(entry => entry.row));
      let used = 0;
      let value = 0;
      while (used < allowance) {
        const next = preference.find(({ node, links, pathGroup }) => {
          const path = pathGroup && paths.get(`${node.branch}|${pathGroup}`);
          if ((result[node.id] ?? 0) >= node.maxRank || (path && path !== node.path)) return false;
          if (links.some(([id, max]) => (result[id] ?? 0) < max)) return false;
          const prior = rowTotals.get(node.branch)?.[node.row] ?? 0;
          if (prior < (node.rowRequirement ?? 0)) return false;
          result[node.id] = (result[node.id] ?? 0) + 1;
          if (!talentIssue(node, result, build, talentIndex)) return true;
          if (--result[node.id] === 0) delete result[node.id];
          return false;
        });
        if (!next) break;
        const { node, pathGroup } = next;
        if (pathGroup) paths.set(`${node.branch}|${pathGroup}`, node.path);
        const branchTotals = rowTotals.get(node.branch) ?? [];
        // Increment every later row's cumulative spend. A node never unlocks others on its own row.
        for (let row = node.row + 1; row < rowCount; row++) branchTotals[row] = (branchTotals[row] ?? 0) + 1;
        rowTotals.set(node.branch, branchTotals);
        used++;
        value += next.value;
      }
      return { result, used, value };
    }).sort((a, b) => b.used - a.used || b.value - a.value);
    Object.assign(ranks, options[0]?.result);
  }
  return ranks;
}

function profileChoices(context, profile, scaling) {
  const cacheKey = `${profile}|${scaling}`;
  if (context.profileChoices.has(cacheKey)) return context.profileChoices.get(cacheKey);
  const gearWeights = new Map(context.equipment.map(row => [row.gear.id, 24 * row.gear.tier + effectPotential(row.effects, profile, scaling)]));
  const orderedCards = context.cards.map(row => ({ ...row, weight: effectPotential(row.card.stats, profile, scaling) }))
    .filter(row => row.weight > 0)
    .sort((a, b) => b.weight - a.weight || Number(b.card.id) - Number(a.card.id));
  const cardsBySlot = new Map();
  for (const { item } of context.equipment) {
    if (!cardsBySlot.has(item.part)) cardsBySlot.set(item.part, orderedCards.filter(row => cardFits(row.card, item)));
  }
  const pet = [...context.index.pets.values()].filter(row => row.stats).map(row => ({
    choice: { id: row.id, lap: 6, intimacy: 1000, acc: !!row.accessoryId },
    weight: effectPotential(row.stats, profile, scaling),
  })).sort((a, b) => b.weight * petMultiplier(b.choice) - a.weight * petMultiplier(a.choice) || compareName(a.choice.id, b.choice.id))[0];
  const options = { gearWeights, cardsBySlot, pet: pet?.choice ?? null };
  context.profileChoices.set(cacheKey, options);
  return options;
}

function chooseEquipment(context, legal, branchNodes, profile, scaling) {
  const { index } = context;
  const { gearWeights, cardsBySlot } = profileChoices(context, profile, scaling);
  const value = row => gearWeights.get(row.gear.id);
  const land = new Map(GEAR_SLOTS.map(slot => [slot, [...legal.get(slot)]
    .sort((a, b) => value(b) - value(a) || Number(a.gear.id) - Number(b.gear.id))]));
  const weapons = new Map();
  for (const row of land.get('weapon')) {
    const kind = row.item.weaponType ?? 'unarmed';
    if (weapons.has(kind)) continue;
    const matchedEffects = branchNodes.filter(node => node.weapons?.includes(kind));
    const harmony = matchedEffects.reduce((sum, node) => sum + Math.max(0, talentValue(node, profile, scaling, kind, true, index)), 0);
    const score = value(row) + Math.min(65, .31 * harmony) + (usesTwoHands(row.item) ? 0 : 18);
    weapons.set(kind, { ...row, score });
  }
  return [...weapons.values()].sort((a, b) => b.score - a.score).slice(0, 3).map(weapon => {
    const usedGear = new Set();
    const usedCards = new Set();
    const items = {};
    for (const slot of GEAR_SLOTS) {
      if (slot === 'shield' && usesTwoHands(weapon.item)) continue;
      const row = slot === 'weapon' ? weapon : land.get(slot).find(candidate => !usedGear.has(candidate.item.baseId ?? candidate.item.id));
      if (!row) continue;
      usedGear.add(row.item.baseId ?? row.item.id);
      const cardIds = [];
      for (const { card, family } of cardsBySlot.get(row.item.part) ?? []) {
        if (cardIds.length >= row.gear.holes) break;
        if (usedCards.has(family)) continue;
        cardIds.push(card.id);
        usedCards.add(family);
      }
      items[slot] = { ...row.gear, cards: cardIds };
    }
    return { items, weaponType: weapon.item.weaponType, shield: itemDetails(items.shield?.id, index)?.part === 'shield' };
  });
}

function buildProfiles(context, job) {
  const { index } = context;
  const baseBuild = {
    ...emptyBuild(job.id), name: `${job.name}・職業強度基準`, level: budget.level, jobLevel: maxJob(job.id, index),
    rebirth: budget.rebirth, gender: budget.gender,
  };
  const legal = new Map(GEAR_SLOTS.map(slot =>
    [slot, context.equipment.filter(row => !equipEligibility(row.item, slot, baseBuild, index))]));
  const lineage = classLine(job.id, index);
  const branchNodes = lineage.flatMap(id => context.talentGroups.get(id) ?? []);
  const panelIndex = { ...index, talents: new Map(branchNodes.map(node => [node.id, node])) };
  const list = [];
  for (const profile of profiles) {
    const options = profileChoices(context, profile, job.scaling);
    const build = {
      ...baseBuild, stats: allocateStats(profile, job.scaling), pet: options.pet,
    };
    const equipment = chooseEquipment(context, legal, branchNodes, profile, job.scaling);
    for (const choice of equipment.length ? equipment : [{ items: {}, weaponType: null, shield: false }]) {
      const candidate = { ...build, equipment: choice.items,
        talents: allocateTalents(context, build, profile, choice.weaponType, choice.shield) };
      const detail = calculate(candidate, panelIndex);
      const gs = scoreBuild(candidate, index);
      const skills = new Set([job.startSkillId]);
      const classBudgets = {};
      const skillElement = new Set();
      let skillArea = 0;
      let skillPhysical = 0;
      let skillTotal = 0;
      let skillSupport = 0;
      let skillHealing = 0;
      for (const lineageId of lineage) {
        const group = context.talentGroups.get(lineageId) ?? [];
        const pointUsage = group.reduce((sum, row) => sum + (candidate.talents[row.id] ?? 0), 0);
        classBudgets[lineageId] = { used: pointUsage, total: lineageId === job.id ? candidate.jobLevel : maxJob(lineageId, index) };
      }
      for (const [id, amount] of Object.entries(candidate.talents)) {
        const node = index.talents.get(id);
        if (node?.learn && amount > 0 && !detail.messages.includes(`inactive:${id}`)) skills.add(node.learn);
      }
      for (const id of skills) {
        const skill = index.skills.get(id);
        if (!skill) continue;
        const tags = skill.tags ?? [];
        const cadence = skill.baseCooldown > 0 ? 8 / skill.baseCooldown : .7;
        const modifier = limit(detail.skillBonuses.get(id) ?? 0, -.65, 3);
        const strength = cadence * (1 + modifier);
        const utility = supportSkills[id] ?? 0;
        skillSupport += utility * cadence;
        if (healingSkills.has(id)) skillHealing += cadence;
        if (skill.kind !== 'active' || tags.includes('buff') || healingSkills.has(id)) continue;
        skillTotal += strength;
        if (tags.includes('physical')) skillPhysical += strength;
        if (tags.includes('area') && !tags.includes('single')) skillArea += strength;
        for (const tag of tags) if (elements.has(tag)) skillElement.add(tag);
      }
      list.push({
        profile, build: candidate, panel: detail.stats, gs, skillTotal, skillArea, skillPhysical, skillElement, skillSupport, skillHealing,
        validation: {
          spentStats: spentStats(candidate.stats), statBudget: statBudget(candidate.level, candidate.rebirth),
          classBudgets, remainingStats: detail.remainingStats,
          sourceGaps: detail.sourceGaps, excludedEffects: detail.messages.filter(message => message.startsWith('inactive:')),
          issues: detail.messages.filter(message => !message.startsWith('inactive:')),
        },
      });
    }
  }
  return list;
}

function adjustedDamage(candidate, job, scenario, areaShare, physicalShare) {
  const lanes = scenario.item?.damageModifiers;
  if (!lanes) return 1;
  const counter = ({ condition, multiplier }) => {
    const [type, special] = condition.split(':');
    if (type === 'element') {
      // Element choice is a modelling assumption. Count access to the skill rather than ascribing the element to every hit.
      return candidate.skillElement.has(special) ? 1 + (multiplier - 1) / Math.max(2, candidate.skillElement.size) : 1;
    }
    const tag = type === 'lane' ? special : type;
    const fraction = { melee: Number(job.scaling === 'melee'), ranged: Number(job.scaling === 'ranged'), magic: 1 - physicalShare,
      physical: physicalShare, single: 1 - areaShare, area: areaShare, all: 1 }[tag] ?? 0;
    return 1 + (multiplier - 1) * fraction;
  };
  const factors = [product(lanes.base.map(counter))];
  if (lanes.rotation?.phases.length) {
    factors.push(average(lanes.rotation.phases.map(phase => product(phase.modifiers.map(counter)))));
  }
  if (lanes.window) {
    const uptime = limit(lanes.window.durationSeconds / lanes.window.periodSeconds, 0, 1);
    factors.push(1 + (product(lanes.window.modifiers.map(counter)) - 1) * uptime);
  }
  return product(factors);
}

function evaluate(candidate, job, scenario) {
  const { panel: p, gs } = candidate;
  const { mode, item } = scenario;
  const pvp = pvpModes.has(mode);
  const areaShare = candidate.skillTotal ? candidate.skillArea / candidate.skillTotal : 0;
  const physicalShare = candidate.skillTotal ? candidate.skillPhysical / candidate.skillTotal : Number(job.scaling !== 'magic');
  const areaNeed = areaBias[mode] ?? areaBias.overall;
  const attack = positive(p[panelAttack[job.scaling]]);
  const crit = limit(p.critChance, 0, 1) * Math.max(0, positive(p.critMult, 1) - 1);
  const tempo = 1 + positive(p.haste) * .48 + positive(p.castHaste) * (job.scaling === 'magic' ? .52 : .18);
  const coverage = 1 + areaNeed * (areaShare * .58 + Math.max(0, positive(p.areaMult, 1) - 1) * .24);
  const hasBoss = mode === 'raid' || mode === 'boss' || !!item?.bossId;
  const boss = hasBoss ? 1 + (mode === 'boss' ? .85 : mode === 'raid' ? .60 : .28) * Math.max(0, positive(p.bossEliteMult, 1) - 1) : 1;
  const dungeonFactor = adjustedDamage(candidate, job, scenario, areaShare, physicalShare);
  const enemyIsUndead = item?.monsters?.some(monster => (monster.id === item.bossId || monster.boss) && monster.race === 'undead');
  const undead = enemyIsUndead ? 1 + .5 * Math.max(0, positive(p.bossUndeadMult, 1) - 1) : 1;
  const jobMultiplier = mode === 'raid' ? (p.raidJobDamage ?? 1) * raidHealerMultiplier(job.id) : p.stageJobDamage ?? 1;
  const power = attack * positive(p.damageMult, 1) * jobMultiplier * (1 + crit + .25 * limit(p.doubleChance, 0, 1) + .28 * limit(p.pierceChance, 0, 1));
  const offenseRaw = power * tempo * coverage * boss * undead * dungeonFactor * (1 + Math.min(1, candidate.skillTotal / 12) * .42);
  const hp = positive(p.maxHp, 1);
  const armorFactor = 1 + (positive(p.def) + positive(p.armor) * 4) / 140;
  const evadeFactor = 1 / Math.max(.36, (1 - limit(p.damageReduction, 0, .85)) * (1 - limit(p.flee, 0, .50) * .55));
  const revives = pvp ? positive(p.pvpRevives) : positive(p.revives);
  const extraLives = Math.min(3, revives) * .22 + Math.max(0, revives - 3) * .045;
  const recovery = 1 + Math.min(1, positive(p.regen) * 8 / hp) + positive(p.lifesteal) * .34;
  const durability = hp * armorFactor * evadeFactor * (1 + extraLives) * recovery;
  const mobility = Math.pow(Math.max(.1, positive(p.speedMult, 1)), pvp ? .38 : .21);
  const supportRaw = (candidate.skillSupport * (1 + positive(p.castHaste) * .45 + positive(p.haste) * .25)
    + candidate.skillHealing * Math.sqrt(positive(p.matk) / 200) * .5
    + 2.9 * limit(p.stunChance, 0, 1) + 2.5 * limit(p.petrifyChance, 0, 1)
    + .22 * Math.min(2, Math.max(0, positive(p.areaMult, 1) - 1))) * mobility;
  const difficultyDamage = positive(scenario.difficulty?.dmg, 1);
  const difficultyMob = positive(scenario.difficulty?.mob, 1);
  const lapHp = positive(scenario.lap?.hp ?? scenario.lap?.hpMult, 1);
  const lapDamage = positive(scenario.lap?.dmg ?? scenario.lap?.dmgMult, 1);
  const offense = offenseRaw / (Math.sqrt(difficultyMob) * Math.sqrt(lapHp));
  const survival = durability * mobility / Math.sqrt(difficultyDamage * lapDamage);
  const support = supportRaw * 100;
  const stats = BASE_STATS.reduce((total, stat) => total + positive(p[stat]), 0);
  const panel = Math.exp(.50 * Math.log1p(power / 100) + .34 * Math.log1p(durability / 1000) + .16 * Math.log1p(2 * (tempo - 1)));
  const weights = modeWeights[mode] ?? modeWeights.overall;
  const overall = Math.exp(weights[0] * Math.log1p(offense / 100) + weights[1] * Math.log1p(survival / 1000) + weights[2] * Math.log1p(support / 25));
  return { overall, stats, panel, offense, survival, support, gs: gs.points ?? 0, revives, dungeonFactor };
}

export function createStrengthModel(catalog = {}) {
  const index = makeIndex(catalog);
  const jobs = [...index.classes.values()].filter(row => classDetails(row.id, index).rank === 3)
    .map(row => classDetails(row.id, index)).sort((a, b) => compareName(a.name, b.name));
  const { modes, scenarios } = findScenarios(catalog, createCalculator(catalog));
  const byScenario = new Map(scenarios.map(row => [row.id, row]));
  const activitySamples = new Map(modes.map(mode => [mode.id, scenarios.filter(row => row.item && row.mode === mode.id
    && row.difficulty === row.item.difficulties[0] && row.lap === row.item.laps[0])]));
  const talentGroups = new Map();
  for (const row of index.talents.values()) {
    const classId = row.classId ?? row.job;
    const group = talentGroups.get(classId) ?? [];
    group.push(row);
    talentGroups.set(classId, group);
  }
  let results;
  const context = { index, talentGroups, equipment: availableGear(catalog, index), cards: availableCards(index), profileChoices: new Map() };
  const cache = new Map();
  const method = {
    version: VERSION, budget,
    notes: [
      '每個三轉職業都以 Base Lv 99、Job Lv 70、10 轉和相同的素質／天賦點預算參賽。裝備從目前有掉落依據及已知常駐效果的清單挑選，在已查到的品階內採傳說品質、可精煉時 +10、可升十星及合法孔位。雙手武器省略副手。',
      '以相同規則試算六種加點方向及至多三種合法武器類型，找出當前指標最高的可驗證樣本。逐點檢查天賦路線、先決條件和上限，使用不同卡片家族並保留套裝結果。此為有限候選搜尋，配裝可以帶到 BD 改。',
      '輸出參考常駐面板、職業係數、已習得技能的範圍與冷卻。生存參考生命、防禦、減傷、閃避、回復和復活。支援參考可識別的回復、增益、控場與施放頻率。不以未公開的洗鍊上限、特殊觸發或隊友表現加分。',
      '同一玩法與指標，以本次最高樣本為 100 分，其餘按比例換算。玩法綜合依可用的代表性入門情境取平均，入場 GS 另行提示。分數表示參考配裝的相對表現，實戰勝率與真實每秒輸出未經量測。',
    ],
    weights: Object.fromEntries(Object.entries(modeWeights).map(([mode, [offense, survival, support]]) =>
      [mode, { offense, survival, support }])),
  };
  const metricById = new Map(metrics.map(metric => [metric.id, metric]));
  function rank({ metric = 'overall', scenario = 'overall' } = {}) {
    const option = byScenario.get(scenario) ?? byScenario.get('overall');
    const key = metricById.has(metric) ? metric : 'overall';
    const cacheKey = `${option.id}|${key}`;
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    results ??= new Map(jobs.map(job => [job.id, buildProfiles(context, job)]));
    const samples = option.item ? [] : option.mode === 'overall'
      ? [...activitySamples].filter(([mode, rows]) => mode !== 'custom' && rows.length).map(([, rows]) => rows)
      : [activitySamples.get(option.mode) ?? []].filter(rows => rows.length);
    const rows = [];
    for (const job of jobs) {
      let winner;
      for (const candidate of results.get(job.id)) {
        const base = evaluate(candidate, job, option);
        const modeled = samples.map(group => group.map(sample => evaluate(candidate, job, sample)));
        const components = { ...base };
        for (const field of ['overall', 'offense', 'survival', 'support']) if (modeled.length) {
          components[field] = average(modeled.map(group => average(group.map(row => row[field]))));
        }
        const reliableGs = candidate.gs.status === 'calculated';
        const raw = key === 'gs' && !reliableGs ? null : key === 'revives' ? components.revives
          : panelMetrics.has(key) ? positive(candidate.panel[key]) : components[key];
        const gateGs = option.mode === 'raid' ? candidate.gs.points * raidHealerMultiplier(job.id) : candidate.gs.points;
        const allow = !option.minGs ? true : reliableGs ? gateGs >= option.minGs : null;
        if (candidate.validation.issues.length || (winner && (winner.raw ?? -1) >= (raw ?? -1))) continue;
        winner = { job, raw, components, build: candidate.build, panel: candidate.panel, gs: candidate.gs, validation: candidate.validation, eligible: allow };
      }
      if (winner) rows.push(winner);
    }
    rows.sort((a, b) => (b.raw ?? -1) - (a.raw ?? -1) || compareName(a.job.name, b.job.name));
    const peak = rows[0]?.raw || 1;
    const ranked = rows.map((row, index) => ({ ...row, rank: row.raw === null ? null : index + 1,
      score: row.raw === null ? null : Math.min(100, Math.round(Math.max(0, 1000 * row.raw / peak)) / 10) }));
    if (cache.size >= 50) cache.delete(cache.keys().next().value);
    cache.set(cacheKey, ranked);
    return ranked;
  }
  return { jobs, metrics, modes, scenarios, rank, method };
}
