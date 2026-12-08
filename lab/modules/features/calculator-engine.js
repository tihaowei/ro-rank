import { COMBAT_REFERENCE } from '../data/combat-reference.js';

export const METRICS = [
  ['baseXp', 'Base 經驗', 'EXP'], ['jobXp', 'Job 經驗', 'EXP'], ['experience', '未分類經驗', 'EXP'],
  ['currency', '卡普拉點數', '點'], ['netCurrency', '淨卡普拉點數', '點'], ['gold', '金幣', '枚'],
  ['medal', '遠征勳章', '枚'], ['towerPoints', '塔點數', '點'], ['towerScore', '無盡塔分數', '分'],
  ['rating', '競技／會戰積分', '分'], ['worldPoints', '世界王點數', '點'], ['eventPoints', '活動點數', '點'],
  ['seal', '副本印記', '枚'], ['parcel', '世界王禮包', '份'], ['appearance', '外觀獎勵', '件'],
  ['equipment', '裝備', '件'], ['card', '卡片', '張'], ['material', '素材', '件'], ['pet', '寵物蛋／寵物獎勵', '件'],
  ['rewards', '其他道具獎勵', '件'],
].map(([id, name, unit]) => ({id, name, unit}));

export const DEFAULT_ROLE = Object.freeze({job:'swordsman', level:1, jobLevel:1, gs:null});

export const ROLE_FIELDS = [
  ['level','Base Lv.','角色',1,99,1], ['jobLevel','Job Lv.','角色',1,70,1],
  ['gs','遊戲 GS','角色',0,1e9,1], ['rebirth','轉生次數','角色',0,10,1],
  ['chapterThreeClearedLap','第三章已通關最高週目','角色',0,6,1],
  ['str','STR 力量','素質',0,10000,1], ['agi','AGI 敏捷','素質',0,10000,1], ['vit','VIT 體力','素質',0,10000,1],
  ['int','INT 智力','素質',0,10000,1], ['dex','DEX 靈巧','素質',0,10000,1], ['luk','LUK 幸運','素質',0,10000,1],
  ['hp','最大生命','面板',0,1e12,1], ['sp','最大 SP','面板',0,1e12,1], ['atk','近戰 ATK','面板',0,1e12,1],
  ['atkRanged','遠程 ATK','面板',0,1e12,1], ['matk','MATK','面板',0,1e12,1], ['def','DEF','面板',0,1e12,1],
  ['mdef','MDEF','面板',0,1e12,1], ['hit','命中','面板',0,1e10,0.01], ['flee','閃避','面板',0,1e10,0.01],
  ['crit','暴擊','面板',0,1e10,0.01], ['aspd','攻速','面板',0,1e10,0.01],
  ['haste','急速','面板',0,1e10,0.01], ['damageMult','傷害倍率','面板',0,1e10,0.01],
  ['armor','護甲','面板',0,1e10,0.01], ['maxHpPct','最大生命加成','面板',-1,1e8,0.01],
  ['critMult','暴擊倍率','面板',0,1e8,0.01], ['damageReduction','自身減傷','面板',-1,1e8,0.01],
  ['doubleChance','雙重施放','面板',0,1e8,0.01], ['regen','每秒回復','面板',0,1e8,0.01],
  ['potionMult','藥水治療倍率','面板',0,1e8,0.01], ['speedMult','移動速度倍率','面板',0,1e8,0.01],
  ['areaMult','範圍倍率','面板',0,1e8,0.01], ['reachMult','近戰範圍倍率','面板',0,1e8,0.01],
  ['projSpeedMult','投射物速度倍率','面板',0,1e8,0.01], ['pickupRadius','拾取範圍','面板',0,1e8,0.01],
  ['castHaste','詠唱加速','面板',0,1e8,0.01], ['pierceChance','穿透機率','面板',0,1e8,0.01],
  ['bossUndeadMult','不死頭目傷害倍率','面板',0,1e8,0.01], ['bossEliteMult','菁英頭目傷害倍率','面板',0,1e8,0.01],
  ['expMult','局內經驗球倍率','面板',0,1e8,0.01], ['zenyMult','局內金幣倍率','面板',0,1e8,0.01],
  ['discovery','尋寶率','面板',0,1e8,0.01], ['dropBonus','面板掉落加成','面板',0,1e8,0.01],
  ['jobExpBonus','面板職業經驗加成','面板',0,1e8,0.01], ['dps','實測每秒傷害','面板',0,1e12,0.01],
].map(([id, name, group, min, max, step]) => ({id, name, group, min, max, step}));

const commonLoot = ['equipment','card','material','pet','rewards'];
const modeMetrics = {
  expedition: ['baseXp','jobXp','experience','currency','netCurrency','gold',...commonLoot],
  raid: ['baseXp','jobXp','experience','currency','netCurrency','gold','medal','seal',...commonLoot],
  solo: ['baseXp','jobXp','experience','currency','netCurrency','medal',...commonLoot],
  trial: ['baseXp','jobXp','experience','currency','netCurrency','medal',...commonLoot],
  tower: ['towerScore','towerPoints','baseXp','jobXp','currency','netCurrency',...commonLoot],
  boss: ['worldPoints','baseXp','jobXp','currency','netCurrency','medal','parcel','appearance',...commonLoot],
  battlefield: ['rating','currency','netCurrency','medal','eventPoints',...commonLoot],
  arena: ['rating','currency','netCurrency','medal',...commonLoot],
  'guild-war': ['rating','currency','netCurrency','medal','eventPoints',...commonLoot],
  festival: ['baseXp','jobXp','experience','eventPoints','currency','netCurrency','gold',...commonLoot],
  story: ['baseXp','jobXp','experience','currency','netCurrency','gold',...commonLoot], custom: METRICS.map(metric => metric.id),
};

const defaultModes = [
  ['expedition','遠征'], ['raid','團隊副本'], ['solo','個人副本'], ['story','劇情關卡'], ['tower','無盡之塔'],
  ['boss','世界王'], ['battlefield','主戰場'], ['arena','競技場'], ['guild-war','公會戰'], ['festival','節慶戰鬥'], ['custom','自訂戰鬥'],
].map(([id,name]) => ({id, name}));

const genericActivities = [
  {id:'solo-1', mode:'solo', name:'試煉洞窟・第一章', costPerRun:10000},
  {id:'solo-2', mode:'solo', name:'試煉洞窟・第二章', costPerRun:30000}, {id:'solo-3', mode:'solo', name:'試煉洞窟・第三章', costPerRun:50000},
  {id:'tower', mode:'tower', name:'無盡之塔', minJobRank:2}, {id:'boss', mode:'boss', name:'世界王', minLevel:25},
  {id:'battlefield', mode:'battlefield', name:'主戰場'}, {id:'arena', mode:'arena', name:'積分競技場'},
  {id:'duel', mode:'arena', name:'友誼賽'}, {id:'guild-war', mode:'guild-war', name:'公會戰'},
  {id:'festival', mode:'festival', name:'節慶活動'}, {id:'custom', mode:'custom', name:'自訂戰鬥'},
];

const toArray = value => Array.isArray(value) ? value : [];
const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const safe = (row, key) => Object.hasOwn(object(row), key) ? row[key] : undefined;
const sum = values => values.reduce((total, value) => total + value, 0);
const normalized = value => String(value ?? '').normalize('NFKC').trim().replace(/\s+/gu, '').toLowerCase();
const idText = value => typeof value === 'string' || typeof value === 'number' ? String(value) : '';

function real(value, {min = 0, max = 1e15} = {}) {
  if (typeof value !== 'number' && typeof value !== 'string' || typeof value === 'string' && !value.trim()) return null;
  const result = Number(value);
  return Number.isFinite(result) && result >= min && result <= max ? result : null;
}

function compact(values) {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== null && value !== undefined && value !== ''));
}

export function raidHealerMultiplier(job, reference = COMBAT_REFERENCE) {
  return reference.raid?.healerJobs?.includes(job) ? reference.raid.healerMultiplier : 1;
}

function distinct(rows) {
  return [...new Map(rows.map(row => [row.id, row])).values()];
}

function options(values, fallback) {
  const normalized = toArray(values).flatMap((value, index) => {
    const row = object(value);
    const id = idText(row.id ?? value) || String(index);
    const name = idText(row.name ?? row.label ?? value) || id;
    return [{...row, id, name}];
  });
  return normalized.length ? distinct(normalized) : [{...fallback}];
}

function roleInput(raw) {
  const row = object(raw);
  const observed = object(row.panel ?? row.observed);
  const stats = object(row.stats ?? row.allocation);
  const rawGs = row.sourceGs?.value ?? row.gs ?? row.gearScore ?? observed.gearScore ?? stats.gearScore;
  const readable = {
    ...stats, ...observed, ...row,
    level: row.level ?? row.baseLevel ?? observed.baseLevel,
    jobLevel: row.jobLevel ?? observed.jobLevel,
    gs: rawGs, rebirth: row.rebirth ?? row.reb,
    hp: observed.maxHp ?? row.maxHp ?? row.hp ?? stats.hp,
    sp: observed.maxSp ?? row.maxSp ?? row.sp ?? stats.sp,
    crit: observed.critChance ?? row.critChance ?? row.crit ?? stats.crit,
  };
  const values = Object.fromEntries(ROLE_FIELDS.flatMap(field => {
    const value = real(safe(readable, field.id), field);
    return value == null ? [] : [[field.id, value]];
  }));
  return {...DEFAULT_ROLE, ...values, ...compact({
    name: idText(row.name), job: idText(row.promotion || row.job || row.classId),
    gender: idText(row.gender ?? row.look?.gender), account: idText(row.account),
    roleId: idText(row.roleId ?? row.id), capturedAt: row.sourceGs?.capturedAt ?? row.capturedAt,
    jobRank: real(row.jobRank, {min:1,max:3}), jobCap: real(row.jobCap, {min:1,max:70}),
  })};
}

function activityCatalog(catalog, reference) {
  const expeditionDifficulties = options(reference.expeditionDifficulties, {id:'standard',name:'標準設定'});
  const raidDifficulties = options(catalog.raidDifficulties, {id:'0',name:'普通'});
  const monsters = new Map(toArray(catalog.monsters).map(row => [String(row.id), row]));
  const equipment = new Map(toArray(catalog.equipment).map(row => [String(row.id), row]));
  const cards = new Map(toArray(catalog.cards).map(row => [String(row.id), row]));
  const candidates = (ids, rows) => toArray(ids).map(id => ({id: String(id), name: rows.get(String(id))?.name ?? String(id)}));
  const perStage = object(reference.stages);
  const perDungeon = object(reference.dungeons);
  const stageActivities = toArray(catalog.stages).flatMap(stage => {
    const chapterFour = stage.chapter === 4 ? reference.chapterFour : null;
    const firstLapGate = safe(chapterFour?.firstLapGates, String(stage.id));
    const lapRows = safe(reference.expeditionLaps, String(stage.id)) ?? stage.laps;
    const laps = toArray(lapRows).map((lap, index) => {
      const number = lap.id ?? lap.lap ?? index + 1;
      const gate = Number(number) === 1 ? firstLapGate ?? lap.gate : lap.gate;
      const tier = chapterFour && Number(number) >= chapterFour.t10FromLap ? 10 : lap.tier;
      return {...lap, gate, tier, id:String(number), name:lap.name ?? `周目 ${number}`};
    });
    const entry = {
      ...stage, ...object(safe(perStage, String(stage.id))),
      mode:stage.id === 'prt_castle' ? 'story' : 'expedition', durationSeconds:stage.duration, minGs:firstLapGate ?? stage.gsMin, minJobLevel:stage.jobLvMin,
      difficulties:expeditionDifficulties, laps:options(laps, {id:'0', name:'一般周目'}),
    };
    return stage.event ? [entry, {...entry, id:`festival-${stage.id}`, mode:'festival', sourceStageId:String(stage.id)}] : [entry];
  });
  const raidActivities = toArray(catalog.dungeons).map(dungeon => {
    const reward = toArray(reference.raid?.rewards).find(row => row.id === dungeon.id);
    const leaderGates = safe(reference.raid?.leaderGsByDifficulty, String(dungeon.id));
    return {
      ...dungeon, ...object(safe(perDungeon, String(dungeon.id))), mode:'raid', durationSeconds:dungeon.duration,
      minGs:dungeon.gsMin, minLevel:reference.raid?.minLevel, costPerRun:real(dungeon.entranceFees) ?? reward?.entryFee,
      dailyLimit:reward?.dailyLimit, difficulties:raidDifficulties.map(difficulty => ({
        ...difficulty, leaderGs: safe(leaderGates, difficulty.id),
      })),
    };
  });
  const sourceActivities = toArray(reference.activities);
  const byMode = new Set(sourceActivities.map(row => row.mode));
  const fallbackActivities = genericActivities.filter(row => !byMode.has(row.mode));
  return distinct([...stageActivities, ...raidActivities, ...fallbackActivities, ...sourceActivities]).map(row => {
    const waveSet = reference.waveProfiles?.[row.waveId ?? row.sourceStageId ?? row.id];
    const waveIds = toArray(waveSet).flatMap(wave => toArray(wave.monsters));
    const bossIds = new Set([...toArray(row.bosses).map(boss => String(boss.id)), String(row.bossId ?? '')]);
    const mobIds = [...toArray(row.monsters ?? row.monsterIds), ...waveIds, ...bossIds];
    const mobPool = distinct(mobIds.map(id => typeof id === 'object' ? id : monsters.get(String(id))).filter(Boolean));
    const soloLaps = row.mode === 'solo' && row.chapter ? Array.from({length:6}, (_,index) => ({id:String(index + 1),name:`周目 ${index + 1}`})) : null;
    return {
      ...row, id:String(row.id), name:String(row.name ?? row.id), waves:toArray(waveSet), minJobRank:row.minJobRank ?? row.minClassRank,
      costPerRun:row.costPerRun ?? row.entryFee,
      difficulties:options(row.difficulties, {id:'standard',name:'標準設定'}),
      laps:options(row.laps ?? soloLaps, {id:'0',name:'一般周目'}),
      monsters:mobPool.map(mob => ({...mob, id:String(mob.id), baseXp:real(mob.baseXp ?? mob.exp), boss:Boolean(mob.boss) || bossIds.has(String(mob.id))})),
      loot:{equipment:candidates(row.equipmentIds, equipment), card:candidates(row.cardIds, cards)},
      metrics:toArray(row.metrics).length ? row.metrics : modeMetrics[row.mode] ?? modeMetrics.custom,
    };
  });
}

const modeAliases = {
  expedition:['普通遠征','普通远征','遠征','远征'], raid:['多人副本','團隊副本','团队副本'],
  solo:['個人副本','个人副本','trial','試煉洞窟','试炼洞窟'], tower:['無盡之塔','无尽之塔','無限之塔','无限之塔'],
  boss:['世界王','world-boss'], battlefield:['主戰場','主战场'], arena:['pvp','競技場','竞技场'],
  'guild-war':['guild','公會戰','公会战'], festival:['節慶活動','节庆活动','event','expedition'], story:['劇情','剧情'], custom:['other','其他'],
};

function runDuration(run) {
  return real(run.duration, {min:1,max:86400}) ?? (Number.isFinite(run.startedAt) && Number.isFinite(run.endedAt)
    ? real((run.endedAt - run.startedAt) / 1000, {min:1,max:86400}) : null);
}

function outcome(run) {
  const value = normalized(run.result);
  if (['win','success','clear','passed','w','勝','勝利','胜利','勝場','通關','通关','完勝','首通','成功'].includes(value)) return true;
  if (['loss','defeat','fail','failed','l','敗','失敗','失败','戰敗','战败','挑戰失敗','挑战失败','落敗','落败'].includes(value)) return false;
  return null;
}

function recordedMetric(asset) {
  const name = normalized(asset.name);
  if (asset.type === 'experience') {
    if (name.startsWith('job') || /職業|职业/u.test(name)) return 'jobXp';
    if (name.startsWith('base') || /基礎|基础|角色經驗|角色经验/u.test(name)) return 'baseXp';
    return 'experience';
  }
  if (asset.type === 'currency' || asset.type === 'medal') {
    if (/卡普拉|kafra/u.test(name)) return 'currency';
    if (/世界王點|世界王点|worldboss/u.test(name)) return 'worldPoints';
    if (/節慶|节庆|活動點數|活动点数|eventpoint/u.test(name)) return 'eventPoints';
    if (/塔點|塔点|towerpoint/u.test(name)) return 'towerPoints';
    if (/競技|竞技|公會戰|公会战|rating/u.test(name)) return 'rating';
    if (/金幣|金币|zeny/u.test(name)) return 'gold';
    if (/印記|印记|seal/u.test(name)) return 'seal';
    if (asset.type === 'medal' || /勳章|勋章/u.test(name)) return 'medal';
    return null;
  }
  if (asset.type === 'other' && /禮包|礼包|parcel/u.test(name)) return 'parcel';
  if (asset.type === 'other' && /外觀|外观|appearance/u.test(name)) return 'appearance';
  const typed = {equipment:'equipment', card:'card', material:'material', pet:'pet', other:'rewards'};
  return safe(typed, asset.type) ?? null;
}

function eventKey(asset) {
  return asset.eventId ? JSON.stringify([asset.eventId, asset.type, normalized(asset.name)]) : '';
}

function laneMatch(run, activity, difficulty, lap) {
  const labels = [activity.id, activity.sourceStageId, activity.map, activity.name, activity.nameEn, ...toArray(activity.aliases)];
  const allowedModes = [activity.mode, ...toArray(modeAliases[activity.mode]), ...toArray(activity.ledgerModes)];
  if (!labels.filter(Boolean).map(normalized).includes(normalized(run.stage))) return false;
  if (!allowedModes.map(normalized).includes(normalized(run.mode))) return false;
  const matches = (recorded, selected, choices, extra) => {
    const key = normalized(recorded);
    if (!key) return choices.length === 1;
    return [selected.id, selected.name, ...extra].map(normalized).includes(key);
  };
  return matches(run.difficulty, difficulty, activity.difficulties, difficulty.id === 'standard' ? ['normal','標準','普通','普通難度'] : [])
    && matches(run.lap, lap, activity.laps, [lap.id === '0' ? '0周目' : `周目${lap.id}`, `${lap.id}周目`, `NG${lap.id}`]);
}

function parseObservation(ledger, owner, activity, difficulty, lap, settings) {
  if (!settings.useHistory && settings.useHistory != null || !owner.account || !owner.roleId) return [];
  const belongs = row => row.account === owner.account && row.roleId === owner.roleId;
  const start = Number.isFinite(settings.ledgerStart) ? settings.ledgerStart : -Infinity;
  const end = Number.isFinite(settings.ledgerEnd) ? settings.ledgerEnd : Infinity;
  const runs = new Map();
  for (const run of toArray(ledger?.runs)) {
    if (!belongs(run) || run.endedAt < start || run.endedAt >= end || !laneMatch(run, activity, difficulty, lap)) continue;
    const id = run.id || JSON.stringify([run.endedAt, run.startedAt, run.stage, run.mode, run.difficulty, run.lap]);
    const previous = runs.get(id);
    if (!previous || run.endedAt >= previous.endedAt) runs.set(id, run);
  }
  if (!runs.size) return [];

  const linkedEntries = new Map();
  for (const asset of toArray(ledger?.entries)) {
    const key = eventKey(asset);
    if (!key || !belongs(asset) || asset.status !== 'posted') continue;
    const previous = linkedEntries.get(key);
    if (!previous || (asset.occurredAt ?? 0) > (previous.occurredAt ?? 0)) linkedEntries.set(key, asset);
  }
  const seenEvents = new Set();
  return [...runs.values()].sort((a,b) => (a.endedAt ?? 0) - (b.endedAt ?? 0)).map(run => {
    const quantities = new Map();
    const items = new Map();
    for (const registered of toArray(run.loot)) {
      const key = eventKey(registered);
      if (key && seenEvents.has(key)) continue;
      const asset = linkedEntries.get(key) ?? registered;
      if (asset.status !== 'earned' && asset.status !== 'posted') continue;
      const amount = real(asset.quantity);
      if (amount == null) continue;
      const metric = recordedMetric(asset);
      if (key) seenEvents.add(key);
      const signed = asset.direction === 'out' ? -amount : amount;
      if (metric && (signed >= 0 || ['currency','rating','gold','medal'].includes(metric))) {
        const accountMetric = metric === 'currency' && signed < 0 ? 'currencyExpense' : metric;
        quantities.set(accountMetric, (quantities.get(accountMetric) ?? 0) + signed);
      }
      if (asset.name && signed >= 0 && ['equipment','card','material','pet','other'].includes(asset.type)) {
        const item = JSON.stringify([asset.name, asset.type]);
        items.set(item, (items.get(item) ?? 0) + amount);
      }
    }
    if (quantities.has('currency') && quantities.has('currencyExpense')) quantities.set('netCurrency', quantities.get('currency') + quantities.get('currencyExpense'));
    return {duration:runDuration(run), outcome:outcome(run), kills:real(run.kills), quantities, items};
  });
}

function observationSummary(samples, field, getter, overhead) {
  const complete = samples.flatMap(sample => {
    const value = getter(sample).get(field);
    return value === undefined ? [] : [{sample, value}];
  });
  if (!complete.length) return null;
  const timed = complete.filter(row => row.sample.duration !== null);
  return {
    perRun:sum(complete.map(row => row.value)) / complete.length,
    perHour:timed.length ? sum(timed.map(row => row.value)) * 3600 / sum(timed.map(row => row.sample.duration + overhead)) : null,
    samples:complete.length, timedSamples:timed.length, timedSeconds:sum(timed.map(row => row.sample.duration + overhead)),
  };
}

function average(values) {
  return values.length ? sum(values) / values.length : null;
}

function gateRows(activity, difficulty, lap, role, job, settings, reference) {
  const raid = activity.mode === 'raid';
  const hardRaid = raid && Number(difficulty.id) > 0;
  const requirement = hardRaid ? difficulty.leaderGs : lap.gate ?? difficulty.minGs ?? activity.minGs;
  const raidGs = real(role.gs);
  const shownGs = raid && raidGs !== null ? raidGs * raidHealerMultiplier(role.job, reference) : role.gs;
  const rows = [
    [hardRaid ? '隊長 GS 門檻' : 'GS 門檻', requirement, shownGs],
    ['Base Lv. 門檻', activity.minLevel, role.level], ['Job Lv. 門檻', activity.minJobLevel, role.jobLevel],
    ['轉職階級門檻', activity.minJobRank, job.rank],
    ['第三章已通關最高週目', activity.chapter === 4 && activity.mode === 'expedition' ? reference.chapterFour?.requiredChapterThreeLap : null, role.chapterThreeClearedLap],
    ['隊伍人數下限', activity.mode === 'raid' ? reference.constants?.raidPartyMin : null, settings.partySize],
  ];
  const limits = rows.flatMap(([name, limit, value]) => {
    const required = real(limit, {min:1});
    if (required == null) return [];
    const actual = real(value);
    return [{name, required, actual, met:actual == null ? null : actual >= required}];
  });
  const party = real(settings.partySize,{min:1,max:1000});
  const maximum = activity.mode === 'raid' ? reference.constants?.raidPartyMax : activity.mode === 'expedition' ? reference.constants?.expeditionPartyMax : null;
  if (party !== null && maximum != null && party > maximum) limits.push({name:'隊伍人數上限',required:maximum,actual:party,met:false});
  return limits;
}

function waveMix(waves, duration) {
  const species = new Map();
  for (const wave of waves) {
    const elapsed = Math.max(0, Math.min(duration ?? Infinity, wave.to) - wave.from);
    const count = elapsed * wave.spawnsPerSecond;
    const waveSpecies = toArray(wave.monsters);
    if (!(count > 0) || !waveSpecies.length) continue;
    for (const id of waveSpecies) species.set(String(id), (species.get(String(id)) ?? 0) + count / waveSpecies.length);
  }
  return species;
}

function hatchWeights(pool, sample, count, eliteCount, species) {
  if (Object.keys(sample).length) {
    return pool.flatMap(mob => {
      const row = safe(sample, mob.id);
      const normal = real(typeof row === 'object' ? row?.normal ?? row?.count : row);
      const elite = typeof row === 'object' ? real(row?.elite) ?? 0 : 0;
      return normal !== null || elite > 0 ? [{mob, normal:normal ?? 0, elite}] : [];
    });
  }
  if (count == null || !pool.length) return [];
  const normalPool = pool.filter(mob => !mob.boss);
  if (!normalPool.length) return [];
  const elite = Math.min(eliteCount, count);
  const total = sum(normalPool.map(mob => species.get(mob.id) ?? 0));
  return normalPool.map(mob => {
    const fraction = total > 0 ? (species.get(mob.id) ?? 0) / total : 1 / normalPool.length;
    return {mob, normal:(count - elite) * fraction, elite:elite * fraction};
  });
}

function modeledExperience(activity, difficulty, lap, role, settings, duration, history, reference, job) {
  const sample = Object.fromEntries(Object.entries(object(settings.killSample)).filter(([,value]) => typeof value === 'object'
    ? real(value?.normal ?? value?.count) !== null || real(value?.elite) !== null : real(value) !== null));
  const rate = real(settings.killsPerMinute, {max:1e6});
  const enteredCount = real(settings.kills, {max:1e8});
  const observedCount = average(history.map(row => row.kills).filter(value => value !== null));
  const measuredCount = enteredCount ?? (rate !== null && duration !== null ? rate * duration / 60 : observedCount);
  const fallback = real(settings.fallbackKills, {max:1e8});
  const count = measuredCount ?? fallback;
  const supplied = Object.keys(sample).length > 0;
  const knownPool = activity.monsters.filter(mob => mob.baseXp !== null && real(mob.level, {min:1}) !== null);
  const species = waveMix(activity.waves,duration);
  const weights = hatchWeights(knownPool, sample, count ?? 1, real(settings.eliteKills, {max:1e8}) ?? 0, species);
  if (!weights.length) return {baseXp:null, jobXp:null, count, known:knownPool.length, supplied, perKill:null};

  const chapter = activity.chapter ?? 1;
  const config = object(reference.constants);
  const special = (['expedition','festival'].includes(activity.mode) && chapter >= 2) || Number(lap.id) >= (config.lapXp?.from ?? 3);
  const enemyCount = real(settings.enemyCountMultiplier ?? settings.expeditionModifiers?.count, {min:1,max:1e4}) ?? 1;
  const event = real(settings.eventExpMultiplier, {min:0,max:1e4}) ?? 1;
  const lapExp = real(lap.expMultiplier ?? lap.exp) ?? 1;
  const difficultyExp = real(difficulty.expMultiplier) ?? 1;
  const currentCap = real(job.jobCap,{min:1,max:200}) ?? 50;
  const jobCapSetting = real(lap.jobCap ?? activity.jobCap, {min:1,max:200});
  const stageJobExp = real(activity.jobExp);
  const level = role.level;
  const jobLevel = role.jobLevel;
  const rankPenalty = safe(config.jobRankDivisors, String(job.rank)) ?? 1;
  const adjustedJobCap = jobCapSetting === null ? null : jobCapSetting * currentCap / 50;
  const jobPenalty = adjustedJobCap === null || jobLevel < adjustedJobCap ? 1 : (config.jobOverCapFactor ?? .1) ** (jobLevel - adjustedJobCap + 1);
  const baseBonus = 1 + (real(settings.expPercent, {min:-100,max:1e6}) ?? 0) / 100;
  const jobBonus = 1 + (real(settings.jobExpPercent, {min:-100,max:1e6}) ?? 0) / 100;
  let baseXp = 0;
  let jobXp = stageJobExp !== null && adjustedJobCap !== null ? 0 : null;
  for (const {mob, normal, elite} of weights) {
    const below = Math.max(0, level - mob.level - (real(lap.lv,{min:-100,max:100}) ?? 0));
    const ordinary = Math.max(config.baseXpPenaltyFloor ?? 0.01, (config.baseXpPenaltyFactor ?? .5) ** below);
    const linear = Math.max(config.lapXp?.penaltyFloor ?? .15, 1 - (config.lapXp?.penaltySlope ?? .08) * below);
    const lapId = Math.max(1, Number(lap.id) || 1);
    const lapBaseFactor = level >= (config.lapXp?.baseLevel ?? 70) ? (real(lap.mult) ?? config.lapXp?.multipliers?.[lapId - 1] ?? 1) : 1;
    const stageScale = special ? lapBaseFactor * (config.lapXp?.baseFactor ?? 1 / 3) * linear : ordinary;
    const raw = mob.baseXp * (normal + elite * (config.eliteXpMultiplier ?? 5)) * lapExp * difficultyExp * event;
    baseXp += raw * stageScale * baseBonus;
    if (jobXp !== null) {
      jobXp += raw * (special ? (config.lapXp?.jobFactor ?? .025) * linear : ordinary) * (config.jobXpFactor ?? 1.275)
        * stageJobExp * jobPenalty * jobBonus / (Math.sqrt(enemyCount) * rankPenalty);
    }
  }
  if (level >= (config.baseLevelCap ?? 99)) baseXp = 0;
  if (jobXp !== null && jobLevel >= currentCap) jobXp = 0;
  const modeledCount = sum(weights.map(row => row.normal + row.elite));
  const perKill = modeledCount > 0 ? {baseXp:baseXp / modeledCount, jobXp:jobXp == null ? null : jobXp / modeledCount} : null;
  return {baseXp:count === null && !supplied ? null : baseXp, jobXp:count === null && !supplied ? null : jobXp,
    count:count === null && !supplied ? null : modeledCount, known:knownPool.length, supplied, perKill,
    standardized:!supplied && measuredCount === null && fallback !== null, waveMix:species.size > 0};
}

function rewardValue(spec, successRate, metric) {
  const row = typeof spec === 'number' || typeof spec === 'string' ? {perRun:spec} : object(spec);
  const bounds = {min:metric === 'netCurrency' || metric === 'rating' ? -1e13 : 0, max:1e13};
  const perRun = real(row.perRun ?? row.amount, bounds);
  if (perRun != null) return perRun;
  const chance = real(row.chance, {max:100});
  const distributionCount = real(row.count, bounds);
  const win = real(row.win, bounds) ?? (chance !== null && distributionCount !== null ? chance * distributionCount / 100 : null);
  const loss = real(row.loss, bounds);
  if (successRate === null) return win !== null && win === loss ? win : null;
  if (successRate === 100) return win;
  if (successRate === 0) return loss;
  return win === null || loss === null ? null : (win * successRate + loss * (100 - successRate)) / 100;
}

function assumption(code, text) { return {code,text}; }

function nativeRewards(activity, difficulty, lap, settings, successRate, duration, attempts, reference) {
  const values = {...object(activity.fixedRewards)};
  const oneTime = {};
  const notes = [];
  const lapIndex = Math.max(0, Math.min(5, (Number(lap.id) || 1) - 1));
  const cost = real(settings.costPerRun) ?? real(difficulty.costPerRun ?? activity.costPerRun);

  if (activity.mode === 'raid') {
    const payout = toArray(reference.raid?.rewards).find(row => row.id === activity.id);
    const clearedZones = real(settings.clearedZones, {max:100});
    const medalScale = real(difficulty.medal) ?? 1;
    const cap = real(settings.remainingMedalCap);
    if (payout) {
      const won = payout.medals * medalScale;
      const lost = clearedZones === null ? null : Math.min(reference.raid.failMedalMax, Math.floor(clearedZones) * reference.raid.failMedalPerClearedZone);
      values.medal = {win:cap === null ? won : Math.min(cap, won), loss:lost === null || cap === null ? lost : Math.min(cap, lost)};
      if (payout.minSeals === payout.maxSeals) values.seal = {win:payout.minSeals,loss:0};
      else notes.push(assumption('seal-range', `通關印記為 ${payout.minSeals}–${payout.maxSeals} 枚。未確認分布時不代填平均值。`));
      if (settings.firstClear === true) {
        oneTime.medal = won * reference.raid.firstClearBonusMultiple;
        oneTime.seal = payout.firstClearExtraSeals;
        notes.push(assumption('first-clear-raid', `首通加發 ${oneTime.medal} 勳章${oneTime.seal ? `與 ${oneTime.seal} 印記` : ''}，屬一次性獎勵，未計入每小時常態排名。`));
        if (reference.raid.firstClearFeeWaived && real(settings.costPerRun) === null && cost !== null) {
          oneTime.entryRebate = cost;
          notes.push(assumption('first-free','已按首場免費入場處理；之後仍用一般入場費。'));
        }
      }
    }
  }

  if (activity.mode === 'solo' && activity.chapter && reference.solo) {
    const payout = reference.solo.chapters.find(row => row.chapter === activity.chapter);
    if (payout) {
      const extraSet = activity.chapter >= reference.solo.extraSetFromChapter && Number(lap.id) >= reference.solo.extraSetFromLap ? reference.solo.extraSetChance : 0;
      values.equipment = {win:reference.solo.guaranteedClearSetCount + extraSet,loss:0};
      if (duration !== null) {
        values.medal = {win:duration >= reference.solo.clearMinimumSeconds ? payout.medal[lapIndex] : 0,
          loss:duration >= reference.solo.consolationMinimumSeconds ? payout.failMedal[lapIndex] : 0};
      }
      notes.push(assumption('solo-rules','擊敗 MVP 可得一份套裝部位。勳章按章節、周目、成功與遊玩時長判定。'));
    }
  }

  if (activity.mode === 'boss' && reference.worldBoss) {
    const table = reference.worldBoss;
    const bossRank = real(settings.bossRank, {min:1,max:1e8});
    const selected = bossRank === null ? null : table.ranks.find(row => row.through === null || bossRank <= row.through);
    const pack = safe(table.packs, settings.bossPack || selected?.pack);
    const qualification = real(settings.participationRate,{max:100}) ?? (typeof settings.qualified === 'boolean' ? Number(settings.qualified) * 100 : null);
    const qualifier = qualification === null ? null : qualification / 100;
    if (qualifier !== null) {
      values.equipment = qualifier;
      values.parcel = qualifier;
      if (pack) {
        values.card = qualifier * pack.cardChance;
        values.pet = qualifier * pack.petChance;
        values.appearance = qualifier * pack.appearanceChance;
      }
      if (qualifier === 0) values.currency = 0;
      else if (selected && pack && successRate !== null) values.currency = qualifier * (table.participationKafra + selected.kafra + pack.kafra + successRate / 100 * table.killBonusKafra);
    }
    if (pack) notes.push(assumption('boss-pack','卡片、寵物與外觀顯示選定禮包的期望值。素材數量為範圍時不假定平均分布。'));
    notes.push(assumption('boss-conditions','生命與戰力不直接推算傷害排名。卡普拉合計需要提供參與資格比例、擊殺比例、傷害名次及禮包。'));
  }

  if (activity.mode === 'tower') {
    const floor = real(settings.highestFloor ?? settings.towerFloor, {max:10000});
    const curses = toArray(reference.towerCurses).flatMap(curse => {
      const level = Math.floor(real(safe(settings.curseLevels, curse.id), {min:1,max:3}) ?? 0);
      return level ? [{level, bonus:curse.scoreBonuses[level - 1]}] : [];
    });
    const curseSlots = floor === null ? null : Math.min(reference.constants?.towerCurseSlotMax ?? 8, 1 + Math.floor(floor / 10));
    const exceedsSlots = curseSlots !== null && sum(curses.map(row => row.level)) > curseSlots;
    const cleanScore = real(settings.baseTowerScore);
    const cleanPoints = real(settings.baseTowerPoints);
    if (!exceedsSlots) {
      const bonus = sum(curses.map(row => row.bonus));
      if (cleanScore !== null) values.towerScore = cleanScore * (1 + bonus);
      if (cleanPoints !== null) values.towerPoints = cleanPoints * (1 + bonus * (reference.constants?.towerPointsBonusShare ?? 0.5));
    } else notes.push(assumption('curse-slots', `該樓層可用 ${curseSlots} 個詛咒格，超出時不計入詛咒收益。`));
  }

  if (activity.mode === 'guild-war' && activity.winPoints != null) {
    const draw = real(settings.drawRate,{max:100});
    if (draw !== null && successRate !== null && draw + successRate <= 100) {
      values.rating = (activity.winPoints * successRate + activity.drawPoints * draw + activity.lossPoints * (100 - successRate - draw)) / 100;
    } else if (successRate === 100) values.rating = activity.winPoints;
    else if (draw !== null && successRate !== null) notes.push(assumption('guild-outcomes','勝率與平局率合計不能超過 100%。'));
  }

  if (activity.mode === 'arena' && activity.points != null) values.rating = activity.points;
  if (activity.mode === 'battlefield') {
    const battlefieldScore = real(settings.battlefieldScore);
    if (battlefieldScore !== null) values.rating = battlefieldScore;
    if (settings.firstClear === true && reference.battlefield?.firstEntryCards) {
      oneTime.card = reference.battlefield.firstEntryCards;
      notes.push(assumption('battlefield-first-entry', '首場入場獎勵為 1 張獸人英雄卡片，依已通關週目發放，最高・改⁵。'));
    }
  }

  if (activity.mode === 'expedition' && activity.chapter === 4 && reference.chapterFour) {
    notes.push(assumption('chapter-four-card-laps', '第四章卡片隨週目成長，二周目追平前三章，三周目開始超越。'));
    if (Number(lap.id) >= reference.chapterFour.t10FromLap) {
      notes.push(assumption('chapter-four-t10', '第四章四至六周目全場裝備掉落為 T10。'));
    }
    if (Number(lap.id) >= reference.chapterFour.enhancedT10FromLap) {
      notes.push(assumption('chapter-four-enhanced', '五至六周目拾獲的 T10 可能為第四章強化版，實際發放以遊戲結算為準。'));
    }
  }
  for (const [field, value] of [['baseXp',activity.baseXp],['jobXp',activity.jobXp],['equipment',activity.equipment],['card',activity.cards]]) {
    if (value != null) values[field] = value;
  }

  const event = safe(reference.festival, activity.sourceStageId ?? activity.id);
  if (event && duration !== null) {
    if (duration < event.qualificationSeconds) values.eventPoints = 0;
    else {
      const intruder = real(settings.intruderKillRate,{max:100});
      if (intruder !== null) values.eventPoints = {win:1 + intruder / 100 * reference.festival.intruderWinExtraPoints,loss:0};
      else if (successRate === 0) values.eventPoints = 0;
      else notes.push(assumption('event-intruder','合資格擊敗 MVP 得 1 點。特殊闖入者出現後再擊敗可加 1 點，填入成功擊敗比例計算合計。'));
    }
    const draws = real(settings.eventDraws);
    if (draws !== null) {
      oneTime.eventCost = draws * reference.festival.drawCost;
      oneTime.card = draws * reference.festival.drawCardChance;
      oneTime.equipment = draws * reference.festival.drawEquipmentChance;
    }
  }

  if (activity.id === 'prt_castle' && settings.firstClear === true && reference.story?.prt_castle?.firstClearEquipment) {
    oneTime.equipment = 1;
    notes.push(assumption('story-first-clear',`此關取得首通資格後發放 ${reference.story.prt_castle.firstClearEquipmentName}，屬一次性獎勵。`));
  }
  if (activity.id === 'sunken_story' && settings.firstClear === true && reference.story?.sunken_story?.classWeaponChoice) {
    oneTime.equipment = reference.story.sunken_story.classWeaponChoice;
    notes.push(assumption('story-class-weapon','角色符合領取資格且通關時，可選一件職業武器。'));
  }
  const likelihood = activity.mode === 'battlefield' ? Number(attempts > 0) :
    successRate === null || attempts === null ? 0 : 1 - (1 - successRate / 100) ** attempts;
  return {values,oneTime,likelihood,notes,cost};
}

export function createCalculator(catalog) {
  const reference = COMBAT_REFERENCE ?? {};
  const activities = activityCatalog(catalog ?? {}, reference);
  const modeName = new Map(defaultModes.map(row => [row.id,row]));
  for (const mode of toArray(reference.modes)) if (mode?.id && mode?.name) modeName.set(mode.id, mode);
  const modes = [...modeName.values()];
  const byId = new Map(activities.map(row => [row.id,row]));
  const classIndex = new Map(toArray(catalog?.classes).map(row => [String(row.id),row]));

  function roleFromSnapshot(value) {
    const role = roleInput(value);
    const job = classIndex.get(role.job) ?? [...classIndex.values()].find(row => normalized(row.name) === normalized(role.job));
    return {...role, job:String(job?.id ?? role.job)};
  }

  function estimate(input = {}) {
    const {activityId, difficultyId, lapId, ledger, roleId, account} = input;
    const settings = object(input.settings);
    const rewards = object(input.rewards);
    const activity = byId.get(String(activityId)) ?? activities[0];
    if (!activity) return null;
    const difficulty = activity.difficulties.find(row => row.id === idText(difficultyId)) ?? activity.difficulties[0];
    const lap = activity.laps.find(row => row.id === idText(lapId)) ?? activity.laps[0];
    const role = roleFromSnapshot(input.role);
    const job = classIndex.get(role.job) ?? {};
    const rank = real(role.jobRank ?? job.rank, {min:1,max:3});
    const jobCap = real(role.jobCap ?? job.points, {min:1,max:70});
    const gates = gateRows(activity,difficulty,lap,role,{rank, jobCap},settings,reference);
    const eligible = gates.some(row => row.met === false) ? false : gates.some(row => row.met === null) ? null : true;
    const history = parseObservation(ledger,{account:account ?? role.account, roleId:roleId ?? role.roleId},activity,difficulty,lap,settings);
    const observedTime = average(history.map(row => row.duration).filter(value => value !== null));
    const configuredTime = real(settings.durationSeconds,{min:1,max:86400});
    const timeLimit = real(difficulty.durationSeconds ?? (Number(difficulty.id) > 0 && activity.hardMinutes != null ? activity.hardMinutes * 60 : activity.durationSeconds),{min:1,max:86400});
    const duration = configuredTime ?? observedTime ?? (settings.useTimer === false ? null : timeLimit);
    const timeSource = configuredTime !== null ? 'manual' : observedTime !== null ? 'observed' : duration !== null ? 'reference' : 'unknown';
    const overhead = real(settings.overheadSeconds,{max:86400}) ?? 0;
    const seconds = duration === null ? null : duration + overhead;
    const attemptsRequested = real(settings.attempts,{max:1e6});
    const minutes = real(settings.minutes,{max:1e7});
    const raidBucket = activity.mode === 'raid' ? difficulty.dailyBucket : undefined;
    const declaredDaily = raidBucket && raidBucket !== 'normal'
      ? real(safe(reference.raid?.dailyBuckets, raidBucket))
      : real(activity.dailyLimit) ?? (activity.mode === 'guild-war' && settings.sameGuildPair === true ? activity.samePairScoringDailyLimit : null);
    const entries = real(settings.entries,{max:1e6}) ?? declaredDaily;
    const rateAttempts = seconds !== null && minutes !== null ? Math.floor(minutes * 60 / seconds) : null;
    const planAttempts = attemptsRequested !== null && rateAttempts !== null ? Math.min(Math.floor(attemptsRequested), rateAttempts) : attemptsRequested ?? rateAttempts;
    const attempts = planAttempts === null ? null : Math.min(Math.floor(planAttempts), entries ?? Infinity);
    const outcomes = history.flatMap(row => row.outcome === null ? [] : [Number(row.outcome)]);
    const manualSuccess = real(settings.successRate,{max:100});
    const observedSuccess = outcomes.length ? 100 * sum(outcomes) / outcomes.length : null;
    const fallbackSuccess = real(settings.fallbackSuccessRate, {max:100});
    const successRate = manualSuccess ?? observedSuccess ?? fallbackSuccess;
    const native = nativeRewards(activity,difficulty,lap,settings,successRate,duration,attempts,reference);
    const cost = native.cost;
    const experience = ['expedition','festival','story'].includes(activity.mode) ? modeledExperience(activity,difficulty,lap,role,settings,duration,history,reference,{rank,jobCap}) : null;
    const notes = [];
    if (timeSource === 'reference') notes.push(assumption('time-limit','未提供實測耗時，計畫以公開時間上限計算。'));
    if (history.length) notes.push(assumption('history','以此角色、玩法、關卡、難度和周目相符的本機紀錄校準。未記錄的獎勵不當作零。'));
    if (experience?.baseXp != null || experience?.perKill != null) {
      notes.push(assumption('experience-model', experience.supplied
        ? 'Base／Job 經驗按指定怪物擊殺樣本及角色目前等級估算，未模擬對局中途升級。'
        : experience.waveMix ? '擊殺量按公開波次的種類與刷新權重分配，用於比較。實際擊殺順序、走位及中途升級會改變結果。'
          : '擊殺量按各已知普通怪平均分配，用於比較。實際刷怪比例、走位及中途升級會改變結果。'));
      if (experience.standardized) notes.push(assumption('standardized-kills',`本次按 ${real(settings.fallbackKills)} 隻標準樣本比較，並未預測角色單局實際擊殺量。`));
      if (experience.known < activity.monsters.length) notes.push(assumption('missing-monster','部分怪物未取得經驗及等級資料，估算只涵蓋已有資料種類。'));
      if (role.level >= (reference.constants?.baseLevelCap ?? 99) || role.jobLevel >= (jobCap ?? 50)) notes.push(assumption('experience-cap','角色達等級上限後，該欄以可用於成長的經驗計算。遊戲結算仍可能列原始累計。'));
    }
    if (activity.loot.equipment.length || activity.loot.card.length) notes.push(assumption('loot-pool','列出公開掉落池。未提供掉率或實測紀錄時，不估算掉落數。'));
    if (activity.info) notes.push(assumption('activity-rule', String(activity.info)));
    notes.push(...native.notes);
    if (settings.firstClear === true && !Object.keys(native.oneTime).length) notes.push(assumption('first-clear','此玩法未取得公開首通數值，可另外輸入已知首通獎勵。'));
    if (raidBucket) notes.push(assumption('raid-daily-buckets',
      '同一副本的普通、惡夢、地獄各自計算次數，地獄 I–IV 共用。實際剩餘與上限以遊戲為準。'));
    if (difficulty.leaderGs) notes.push(assumption('raid-leader-gs',
      '惡夢以上按隊長的副本戰力核對，實際能否開團以遊戲大廳為準。'));
    if (activity.mode === 'raid' && raidHealerMultiplier(role.job, reference) > 1) notes.push(assumption('raid-healer',
      '服事、祭司、大主教的副本戰力採用遊戲公布的 1.3 倍補師加成。'));
    if (declaredDaily !== null && real(settings.entries) === null) notes.push(assumption('daily-limit',`計畫預設保守採用每日 ${declaredDaily} 場上限。可輸入目前剩餘或跨日可打的總次數。`));
    if (manualSuccess === null && observedSuccess === null && fallbackSuccess !== null) notes.push(assumption('fallback-success',`本次假設勝率或通關率為 ${fallbackSuccess}%。`));
    if (activity.mode === 'expedition' && Object.values(object(settings.expeditionModifiers)).some(value => real(value) != null && real(value) !== 1)) notes.push(assumption('expedition-modifiers','敵人數量套用已核對的 Job 經驗補正。其他難度設定影響戰鬥，須用實測耗時或擊殺量反映效率。'));
    if (role.expMult !== undefined) notes.push(assumption('round-experience','局內經驗球倍率與角色永久 Base／Job 經驗是不同數值。'));
    const manualBonus = (real(settings.bonusPercent, {min:0,max:1e5}) ?? 0) / 100;
    if (manualBonus) notes.push(assumption('manual-bonus','額外收益加成只套用自訂單局報酬。Base／Job 用各自的經驗加成，實測或固定遊戲獎勵不重複加成。'));
    const fields = {};
    for (const metric of METRICS) {
      const observed = observationSummary(history, metric.id, row => row.quantities, overhead);
      const typed = rewardValue(safe(rewards, metric.id), successRate, metric.id);
      const direct = typed === null || ['baseXp','jobXp','experience','rating','towerScore','netCurrency'].includes(metric.id) ? typed : typed * (1 + manualBonus);
      const verified = rewardValue(safe(native.values, metric.id), successRate, metric.id);
      const model = metric.id === 'baseXp' || metric.id === 'jobXp' ? experience?.[metric.id] ?? null : null;
      const perRun = direct ?? observed?.perRun ?? verified ?? model;
      const source = direct !== null ? 'manual' : observed ? 'observed' : verified !== null ? 'reference' : model !== null || experience?.perKill?.[metric.id] != null ? 'model' : 'unknown';
      const perHour = perRun === null ? null : source === 'observed' && configuredTime === null ? observed.perHour : seconds === null ? null : perRun * 3600 / seconds;
      const firstClear = settings.firstClear ? real(safe(settings.firstClearRewards, metric.id)) ?? safe(native.oneTime, metric.id) ?? 0 : 0;
      const eventDraw = real(settings.eventDraws) !== null && safe(reference.festival, activity.sourceStageId ?? activity.id) && ['card','equipment'].includes(metric.id) ? safe(native.oneTime, metric.id) ?? 0 : 0;
      const cap = metric.id === 'medal' && activity.mode === 'raid' ? real(settings.remainingMedalCap) : null;
      const ordinary = perRun === null || attempts === null ? null : cap === null ? perRun * attempts : Math.min(cap,perRun * attempts);
      const bonus = attempts !== null && attempts > 0 ? firstClear * native.likelihood + eventDraw : 0;
      const total = ordinary !== null ? ordinary + bonus : bonus > 0 ? bonus : null;
      fields[metric.id] = {...metric, perRun, perHour, total, firstClear, source,
        perKill:source === 'model' ? experience?.perKill?.[metric.id] ?? null : null,
        samples:source === 'observed' ? observed.samples : 0, timedSamples:source === 'observed' ? observed.timedSamples : 0};
    }
    if (fields.netCurrency.source === 'unknown' && fields.currency.perRun != null && cost != null) {
      const gross = fields.currency;
      const perRun = gross.perRun - cost;
      const observedMoney = gross.source === 'observed' && configuredTime === null ? observationSummary(history, 'currency', row => row.quantities, overhead) : null;
      const perHour = observedMoney ? observedMoney.timedSamples ? gross.perHour - cost * 3600 * observedMoney.timedSamples / observedMoney.timedSeconds : null : seconds === null ? null : perRun * 3600 / seconds;
      const rebate = native.oneTime.entryRebate ?? 0;
      const total = attempts === null ? null : perRun * attempts + (attempts > 0 ? gross.firstClear * native.likelihood + rebate : 0);
      fields.netCurrency = {...fields.netCurrency, perRun, perHour, total, source:gross.source, samples:gross.samples, timedSamples:gross.timedSamples};
    }

    const itemKeys = new Set(history.flatMap(row => [...row.items.keys()]));
    const itemRewards = [...itemKeys].slice(0,250).map(key => {
      const [name,type] = JSON.parse(key);
      return {name,type,...observationSummary(history,key,row => row.items,overhead)};
    });
    const complete = activity.metrics.some(metric => fields[metric]?.perRun != null || fields[metric]?.perKill != null);
    if (!complete) notes.push(assumption('metric-unknown','缺少這個玩法的收益條件。填入獎勵或採用同角色的本機紀錄即可估算。'));
    return {activity,difficulty,lap,role,durationSeconds:duration,seconds,timeSource,attempts,successRate,settings,
      eligible,gates,metrics:fields,notes,observedRuns:history.length,observedTimedRuns:history.filter(row => row.duration !== null).length,
      observedKills:observedTime !== null ? average(history.map(row => row.kills).filter(value => value !== null)) : null,
      itemRewards,complete,costPerRun:cost,timeLimitSeconds:timeLimit};
  }

  function rank(input = {}) {
    const {mode, metric = 'baseXp', basis = 'perHour', overrides, settingsByActivity, rewardsByActivity, selectionByActivity} = input;
    const rows = [];
    const excluded = [];
    const compareField = ['perRun','perHour','total','perKill'].includes(basis) ? basis : 'perHour';
    for (const activity of activities) {
      if (mode && mode !== 'all' && activity.mode !== mode) continue;
      const own = object(safe(overrides, activity.id));
      const selection = object(safe(selectionByActivity, activity.id));
      const result = estimate({...input, activityId:activity.id,
        difficultyId:own.difficultyId ?? selection.difficultyId ?? selection.difficulty ?? input.difficultyId,
        lapId:own.lapId ?? selection.lapId ?? selection.lap ?? input.lapId,
        settings:{...object(input.settings), ...object(safe(settingsByActivity, activity.id)), ...object(own.settings)},
        rewards:{...object(input.rewards), ...object(safe(rewardsByActivity, activity.id)), ...object(own.rewards)},
      });
      const value = safe(result.metrics, metric)?.[compareField] ?? null;
      if (result.eligible === false || value === null) excluded.push({...result,value,reason:result.eligible === false ? 'gate' : 'unknown'});
      else rows.push({...result,value});
    }
    rows.sort((left,right) => right.value - left.value || left.activity.name.localeCompare(right.activity.name, 'zh-TW'));
    return {rows,excluded,metric,basis:compareField};
  }

  return {modes,activities,estimate,rank,roleFromSnapshot};
}
