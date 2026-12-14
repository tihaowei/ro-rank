// Independent rules and aggregates from the public client, checked against HANS V0.23.1.
// The game’s live eligibility, event schedule, settlement and drop weights remain authoritative.
const client = 'https://ro.hans-webgametw.com/build/main-BNOcv2PN.hz8777eef7.js';
const definitions = 'https://ro.hans-webgametw.com/build/soul_linker-DllBVIRO.hz850be868.js';
const latestAnnouncement = 'https://ro.hans-webgametw.com/hans-news.json';
const raidGates = 'https://ro.hans-webgametw.com/api/gsgate';
const chapterFour = {
  firstLapGates: { c4_juperos: 8000, c4_kiel: 8150, c4_biolab: 8300, c4_biolab3: 8500 },
  requiredChapterThreeLap: 6, t10FromLap: 4, enhancedT10FromLap: 5,
};

const modes = [
  { id: 'expedition', name: '遠征地圖', info: '包含單人和最多 8 人的組隊遠征。怪物構成、局內難度與角色等級會影響收益。' },
  { id: 'raid', name: '團隊副本', info: '入場和結算受進度、隊伍、難度開放狀態與剩餘次數影響。高難度能做試算，開放狀態以 HANS 為準。' },
  { id: 'solo', name: '個人副本', info: '試煉洞窟的難度、掉落與入場費按帳號最高通關章節和週目決定。' },
  { id: 'story', name: '劇情關卡', info: '劇情進度與一次性報酬各自計算。重玩請勿沿用首通報酬。' },
  { id: 'tower', name: '無限之塔', info: '輸入樓層成績或前次實測值。詛咒增加總分與塔點，塔點的加成為分數加成的一半。' },
  { id: 'boss', name: '世界王', info: '全部收益依參與資格、傷害名次、是否擊殺和禮包種類計算。活動時段以 HANS 公告為準。' },
  { id: 'battlefield', name: '主戰場', info: '個人積分包含擊殺、助攻、佔領和防守，禮包與出場時間門檻由當場服務計算。' },
  { id: 'arena', name: '競技場', info: '友誼賽無積分，積分賽的變動以對局結算為準。兩種皆無經驗及掉落。' },
  { id: 'guild-war', name: '公會戰', info: '勝 3 分、平 1 分、負 0 分。同一組公會每天至多 2 場可計分。' },
  { id: 'festival', name: '節慶戰鬥', info: '聖誕與元宵獨立累計點數及抽獎，當前是否開放以遊戲公告為準。' },
  { id: 'custom', name: '自訂戰鬥', info: '適合未登錄的限時活動，以手填或帳本實測數值計算。' },
];

const worldBossRanks = [
  { through: 1, kafra: 50000, quality: '傳說', pack: 'gold' },
  { through: 10, kafra: 30000, quality: '傳說', pack: 'gold' },
  { through: 50, kafra: 20000, quality: '史詩', pack: 'silver' },
  { through: 100, kafra: 10000, quality: '稀有', pack: 'silver' },
  { through: 500, kafra: 5000, quality: '優良', pack: 'bronze' },
  { through: 1000, kafra: 3000, quality: '普通', pack: 'bronze' },
  { through: null, kafra: 0, quality: '普通', pack: 'bronze' },
];

const worldBossPacks = {
  gold: { kafra: 200000, normalOre: [8, 10], unrefinedOre: [0, 0], concentrated: [0.2, 1, 5], highConcentrated: [0.1, 1, 5], rareOreChance: 0.1, cardChance: 0.15, appearanceChance: 0.2, petChance: 0.03 },
  silver: { kafra: 50000, normalOre: [5, 6], unrefinedOre: [0, 0], concentrated: [0.1, 1, 3], highConcentrated: [0.05, 1, 3], rareOreChance: 0.04, cardChance: 0.06, appearanceChance: 0.08, petChance: 0.01 },
  bronze: { kafra: 8000, normalOre: [3, 4], unrefinedOre: [5, 8], concentrated: [0.05, 1, 1], highConcentrated: [0.02, 1, 1], rareOreChance: 0.01, cardChance: 0.02, appearanceChance: 0.03, petChance: 0.002 },
};

const soloChapters = [
  { chapter: 1, entryFee: 10000, tiers: [3, 4, 5, 6, 7, 8], medal: [3, 3, 4, 4, 6, 7], failMedal: [1, 1, 1, 1, 2, 2], setQuality: [0, 0.5, 0.4, 0.1, 0] },
  { chapter: 2, entryFee: 30000, tiers: [6, 7, 8, 8, 8, 8], medal: [6, 6, 6, 7, 9, 10], failMedal: [2, 2, 2, 2, 3, 3], setQuality: [0, 0, 0.5, 0.4, 0.1] },
  { chapter: 3, entryFee: 50000, tiers: [8, 8, 8, 8, 8, 8], medal: [9, 10, 10, 12, 12, 12], failMedal: [3, 3, 3, 4, 4, 4], setQuality: [0, 0, 0.25, 0.5, 0.25] },
];

const soloBosses = [
  { t: 180, id: 'leib_olmai' }, { t: 360, id: 'sasquatch' },
  { t: 600, id: 'deviling' }, { t: 840, id: 'baphomet' },
];

const activities = [
  ...soloChapters.map(({ chapter, entryFee }) => ({ id: `solo-${chapter}`, mode: 'solo', name: `試煉洞窟・第 ${chapter} 章進度`, chapter, durationSeconds: 1020, entryFee, dailyLimit: 3, waveId: 'solo_dg', jobCap: 50, jobExp: 3.8, bosses: soloBosses, bossId: 'baphomet' })),
  { id: 'sunken_story', mode: 'story', name: '失事輪・劇情', durationSeconds: 600, waveId: 'sunken_story', jobCap: 25, jobExp: 2, bossId: 'drake', bosses: [{ t: 180, id: 'ghostring' }, { t: 420, id: 'drake' }] },
  { id: 'endless', mode: 'tower', name: '無限之塔', minClassRank: 2 },
  { id: 'world-boss', mode: 'boss', name: '世界王', durationSeconds: 600, minLevel: 25, timedMaximum: true, baseXp: 0, jobXp: 0 },
  { id: 'main-battlefield', mode: 'battlefield', name: '主戰場', minLevel: 20, timedMaximum: false },
  { id: 'pvp-ranked', mode: 'arena', name: '競技場・積分賽', durationSeconds: 90, timedMaximum: true, baseXp: 0, jobXp: 0, equipment: 0, cards: 0 },
  { id: 'pvp-friendly', mode: 'arena', name: '競技場・友誼賽', durationSeconds: 90, timedMaximum: true, baseXp: 0, jobXp: 0, equipment: 0, cards: 0, points: 0 },
  { id: 'guild-war', mode: 'guild-war', name: '公會戰', durationSeconds: 300, winPoints: 3, drawPoints: 1, lossPoints: 0, samePairScoringDailyLimit: 2, equipment: 0, cards: 0 },
  { id: 'custom', mode: 'custom', name: '自訂場次' },
];

const expeditionSettings = [
  { id: 'count', name: '怪物數量', min: 1, max: 20, usualMax: 3 },
  { id: 'damage', name: '怪物傷害', min: 1, max: 20, usualMax: 1.5 },
  { id: 'hp', name: '怪物生命', min: 1, max: 20, usualMax: 2 },
  { id: 'speed', name: '怪物速度', min: 1, max: 20, usualMax: 1.5 },
  { id: 'events', name: '事件數量', min: 1, max: 20, usualMax: 2 },
  { id: 'tier', name: '刷關等級', min: 1, max: 20, usualMax: 1 },
];

const towerCurses = [
  ['horde', '怪物潮', [0.1, 0.2, 0.32]], ['stone', '岩石之膚', [0.1, 0.2, 0.32]],
  ['fangs', '獠牙', [0.1, 0.2, 0.32]], ['swift', '迅捷', [0.08, 0.16, 0.26]],
  ['elite', '菁英怪', [0.08, 0.16, 0.26]], ['fury', '狂怒頭目', [0.08, 0.16, 0.26]],
  ['hourglass', '沙漏', [0.06, 0.12, 0.2]], ['frail', '破損護甲', [0.08, 0.16, 0.26]],
  ['corpse', '屍骸', [0.08, 0.16, 0.26]], ['clumsy', '笨拙', [0.1, 0.2, 0.32]],
  ['breathless', '喘不過氣', [0.05, 0.1, 0.18]], ['combo', '脆弱連擊', [0.05, 0.1, 0.16]],
  ['revenge', '復仇', [0.08, 0.16, 0.26]], ['fog', '霧', [0.05, 0.1, 0.16]],
].map(([id, name, scoreBonuses]) => ({ id, name, scoreBonuses }));

const constants = {
  baseLevelCap: 99,
  eliteXpMultiplier: 5,
  baseXpPenaltyFactor: 0.5,
  baseXpPenaltyFloor: 0.01,
  jobXpFactor: 1.275,
  jobRankDivisors: { 1: 1, 2: 30, 3: 8 },
  jobLevelCaps: { 1: 50, 2: 50, 3: 70 },
  expandedClassJobCap: 70,
  jobOverCapFactor: 0.1,
  lapXp: { from: 3, baseLevel: 70, baseFactor: 1 / 3, jobFactor: 0.025, penaltySlope: 0.08, penaltyFloor: 0.15, multipliers: [1, 1, 1.25, 1.5, 1.75, 2] },
  maxLap: 6,
  expeditionPartyMax: 8,
  raidPartyMin: 6,
  raidPartyMax: 30,
  expeditionNormalMobLootCapPerPlayer: 150,
  towerCurseSlotMax: 8,
  towerPointsBonusShare: 0.5,
};

const raidRewards = [
  ['r1', 3, 8, 1, 1, 20000], ['r2', 3, 10, 1, 1, 20000], ['r3', 3, 12, 1, 1, 50000], ['r4', 2, 14, 2, 2, 50000],
  ['r5', 2, 16, 2, 2, 50000], ['r6', 1, 18, 2, 3, 80000], ['r7', 1, 20, 2, 3, 80000], ['r8', 1, 24, 3, 3, 80000],
].map(([id, dailyLimit, medals, minSeals, maxSeals, entryFee], index) => ({ id, dailyLimit, medals, minSeals, maxSeals, entryFee, firstClearExtraSeals: index > 2 ? 3 : 0 }));

const expeditionDrops = {
  standardCardAndPetOdds: { normal: 0.0001, boss: 0.001 },
  normalCardDifficultyCap: 6,
  normalCardVolumeExponent: -0.45,
  bossCardDifficultyCurve: [[5, 20], [10, 50], [20, 75]],
  hordeVolumeFactor: 0.1455,
  normalEquipmentDifficultyCap: 20,
  normalEquipmentDifficultyExponent: 0.37,
  bossEquipmentDifficultyCap: 12.5,
  advancedRefinement: {
    sources: { concentrated: '一般怪與菁英', highConcentrated: '小王', rare: '通關 MVP' },
    lapMultipliers: { 1: [1, 1.5, 3, 4, 5, 6], 2: [3, 4, 5, 6, 7, 8] },
    settlement: '伺服器擲骰後寄送，訪客沒有資格。',
  },
  equipmentSetConversion: [
    { chapter: 1, minLap: 6, tier: 8, normal: 0.004, boss: 0.03 },
    { stageIds: ['c2_glast', 'c2_nif'], minLap: 3, tier: 8, normal: 0.01, boss: 0.05 },
    { stageIds: ['solo_dg'], tier: 8, normal: 0.01, boss: 0.05 },
    { raidIds: ['r4', 'r5'], tier: 8, roll: 0.06 },
    { raidIds: ['r6'], tier: 9, roll: 0.06 },
    { raidIds: ['r7', 'r8'], tier: 10, roll: 0.06 },
    { festivalDraw: true, tier: 8, roll: 0.03 },
  ],
};

const story = {
  sunken_story: { classWeaponChoice: 1 },
  prt_castle: { firstClearEquipment: 22847, firstClearEquipmentName: '普隆德拉巡邏徽章', minimumJobLevel: 50 },
};

const stageJobMultipliers = {
  prontera: 0.25, sewer: 1, sunken: 2, byalan: 1.8, payon: 2.2, payon_cave: 3, prt_castle: 1,
  orcs: 3.2, pyramid: 3.5, maze: 3.8, xmas: 3.8, louyang: 3.8,
  c2_gef: 4.1, c2_clock: 4.4, c2_abyss: 4.7, c2_glast: 5, c2_nif: 5.3,
  c3_amatsu: 5.3, c3_gefenia: 5.3, c3_thor: 5.3, c3_thanatos: 5.3,
  c4_juperos: 5.3, c4_kiel: 5.3, c4_biolab: 5.3, c4_biolab3: 5.3,
};
const stages = Object.fromEntries(Object.entries(stageJobMultipliers).map(([id, jobExp]) => [id, { jobExp }]));

// Each wave row contains elapsed start/end seconds, scheduled spawns per second and the eligible monster IDs.
const waveRows = {
  prontera: [
    [0,90,1.2,["poring","lunatic","fabre","poring","lunatic","fabre","pupa"]],
    [90,180,2,["poring","lunatic","drops","picky","roda_frog","poring","lunatic","drops","picky","roda_frog","peco_egg","chonchon"]],
    [180,300,2.8,["drops","picky","roda_frog","condor","savage_babe"]],
    [300,420,3.5,["condor","savage_babe","creamy","hornet","mandragora"]],
    [420,600,4.5,["creamy","hornet","mandragora","baby_desert_wolf","rocker"]],
    [600,720,5.5,["hornet","creamy","baby_desert_wolf","rocker"]],
    [720,900,7,["creamy","baby_desert_wolf","rocker","hornet","mandragora"]],
  ],
  sewer: [
    [0,60,1.2,["thief_bug","familiar","tarou"]],
    [60,150,1.9,["thief_bug","familiar","tarou","thief_bug_egg"]],
    [150,270,2.6,["tarou","plankton","drainliar","thief_bug"]],
    [270,390,3.3,["drainliar","thief_bug_female","plankton","tarou"]],
    [390,660,4,["thief_bug_female","cramp","drainliar","plankton"]],
  ],
  sunken: [
    [0,60,1.2,["kukre","marina"]],
    [60,150,1.8,["kukre","marina","hydra","whisper"]],
    [150,240,2.4,["marina","hydra","whisper","sword_fish"]],
    [240,330,3,["whisper","sword_fish","pirate_skel"]],
    [330,780,3.6,["whisper","sword_fish","pirate_skel","hydra"]],
  ],
  sunken_story: [
    [0,60,1.2,["kukre","marina"]],
    [60,150,1.8,["kukre","marina","hydra","whisper"]],
    [150,240,2.4,["marina","hydra","whisper","sword_fish"]],
    [240,330,3,["whisper","sword_fish","pirate_skel"]],
    [330,780,3.6,["whisper","sword_fish","pirate_skel","hydra"]],
  ],
  byalan: [
    [0,60,1.2,["vadon","cornutus"]],
    [60,150,2,["vadon","cornutus","marse"]],
    [150,270,2.8,["cornutus","marse","obeaune","marine_sphere"]],
    [270,420,3.5,["marse","obeaune","phen","marine_sphere"]],
    [420,600,4.5,["obeaune","phen","merman","marine_sphere"]],
    [600,900,5.5,["phen","merman","obeaune","marse"]],
  ],
  payon: [
    [0,85,1.2,["spore","willow","poporing"]],
    [85,170,2,["spore","willow","poporing","snake","worm_tail"]],
    [170,285,2.8,["poporing","snake","worm_tail","poison_spore","smokie"]],
    [285,395,3.5,["worm_tail","poison_spore","smokie","wolf","elder_willow"]],
    [395,565,4.5,["smokie","wolf","elder_willow","dragon_tail","bigfoot"]],
    [565,735,5.5,["wolf","dragon_tail","bigfoot","greatest_general","dokebi"]],
    [735,1020,7,["dragon_tail","bigfoot","greatest_general","dokebi","nine_tail"]],
  ],
  payon_cave: [
    [0,90,1.2,["zombie","skeleton","poporing"]],
    [90,180,2,["zombie","skeleton","poporing","skel_archer"]],
    [180,330,2.8,["skeleton","skel_archer","zombie","skel_soldier"]],
    [330,540,3.6,["skel_soldier","skel_archer","munak","bon_gun"]],
    [540,720,4.6,["munak","bon_gun","sohee","horong"]],
    [720,1020,7.7,["sohee","horong","nine_tail","bon_gun","munak"]],
  ],
  prt_castle: [
    [0,30,4.4,["orc_warrior"]],
    [30,60,6.8,["orc_warrior","orc_lady"]],
    [60,90,9.6,["orc_warrior","orc_lady"]],
  ],
  orcs: [
    [0,90,1.4,["goblin","kobold","orc_baby"]],
    [90,180,2.2,["goblin","kobold","orc_baby","goblin_archer"]],
    [180,330,3,["kobold","wolf","orc_warrior","goblin_archer"]],
    [330,540,3.8,["orc_warrior","orc_lady","orc_archer","goblin"]],
    [540,720,4.8,["orc_warrior","orc_lady","orc_archer","orc_zombie"]],
    [720,1020,7.8,["orc_warrior","orc_lady","orc_archer","orc_zombie","kobold","wolf"]],
  ],
  pyramid: [
    [0,90,1.4,["zombie","verit","skeleton"]],
    [90,180,2.2,["verit","mummy","orc_skeleton"]],
    [180,330,3,["mummy","orc_skeleton","skel_archer","matyr"]],
    [330,540,3.9,["mummy","isis","orc_skeleton","skel_soldier","matyr"]],
    [540,720,4.9,["isis","matyr","minorous","mummy","skel_archer"]],
    [720,1020,8,["minorous","isis","matyr","mummy","orc_skeleton","verit"]],
  ],
  maze: [
    [0,90,1.4,["hunter_fly","side_winder"]],
    [90,180,2.2,["hunter_fly","side_winder","argiope"]],
    [180,330,3,["side_winder","argiope","baphomet_jr"]],
    [330,540,3.9,["argiope","baphomet_jr","killer_mantis","hunter_fly"]],
    [540,720,4.9,["baphomet_jr","killer_mantis","side_winder","argiope"]],
    [720,1020,8,["killer_mantis","baphomet_jr","argiope","hunter_fly","side_winder"]],
  ],
  xmas: [
    [0,110,1.5,["christmas_goblin","cookie"]],
    [110,240,2.4,["christmas_goblin","cookie","christmas_cookie"]],
    [240,370,3.2,["christmas_cookie","cruiser","myst_case"]],
    [370,500,4.2,["cruiser","myst_case","siroma","snowier"]],
    [500,750,5.4,["siroma","teddy_bear","snowier","myst_case"]],
    [750,900,7.2,["teddy_bear","snowier","siroma","cruiser","christmas_cookie"]],
  ],
  louyang: [
    [0,120,1.5,["leaf_cat","dumpling_child"]],
    [120,270,2.4,["leaf_cat","dumpling_child","stone_shooter"]],
    [270,420,3.2,["stone_shooter","iron_fist","kapha"]],
    [420,570,4.1,["iron_fist","kapha","spring_rabbit","dumpling_child"]],
    [570,810,5.3,["kapha","spring_rabbit","enchanted_peach_tree","iron_fist"]],
    [810,960,7,["spring_rabbit","enchanted_peach_tree","kapha","stone_shooter","leaf_cat"]],
  ],
  c2_gef: [
    [0,90,1.4,["jakk","drainliar","ghoul"]],
    [90,180,2.2,["jakk","ghoul","marionette","drainliar"]],
    [180,330,3,["ghoul","marionette","whisper","deviruchi"]],
    [330,540,3.9,["marionette","deviruchi","nightmare","jakk"]],
    [540,720,4.9,["deviruchi","nightmare","ghoul","whisper"]],
    [720,1020,8,["nightmare","deviruchi","marionette","ghoul","jakk","whisper"]],
  ],
  c2_clock: [
    [0,90,1.4,["punk","clock"]],
    [90,180,2.2,["punk","clock","alarm"]],
    [180,330,3,["alarm","rideword","bathory","mimic"]],
    [330,540,3.9,["rideword","bathory","joker","clock"]],
    [540,720,4.9,["joker","dark_frame","alarm","rideword"]],
    [720,1020,8,["dark_frame","joker","mimic","rideword","alarm","bathory"]],
  ],
  c2_abyss: [
    [0,90,1.4,["novus","novus_novus","dragon_egg"]],
    [90,180,2.2,["novus","novus_novus","ferus_ferus","dragon_egg"]],
    [180,330,3,["ferus_ferus","novus_novus","ancient_mimic","dragon_egg"]],
    [330,540,3.9,["ferus_ferus","acidus_acidus","ancient_mimic","novus"]],
    [540,720,4.9,["acidus_acidus","ferus_ferus","novus_novus","dragon_egg"]],
    [720,1020,8,["acidus_acidus","ferus_ferus","ancient_mimic","novus","novus_novus"]],
  ],
  c2_glast: [
    [0,90,1.4,["zombie_prisoner","skeleton_prisoner"]],
    [90,180,2.2,["zombie_prisoner","skeleton_prisoner","raydric"]],
    [180,330,3,["raydric","raydric_archer","wraith","skeleton_prisoner"]],
    [330,540,3.9,["raydric","raydric_archer","evil_druid","wraith"]],
    [540,720,4.9,["evil_druid","khalitzburg","raydric_archer","wraith"]],
    [720,1020,8,["khalitzburg","evil_druid","raydric","raydric_archer","wraith","zombie_prisoner"]],
  ],
  c2_nif: [
    [0,90,1.4,["lude","quve","whisper"]],
    [90,180,2.2,["lude","quve","heirozoist","whisper"]],
    [180,330,3,["quve","heirozoist","gibbet","lude"]],
    [330,540,3.9,["heirozoist","gibbet","disguise","whisper"]],
    [540,720,4.9,["gibbet","disguise","heirozoist","quve"]],
    [720,1020,8,["disguise","gibbet","heirozoist","lude","quve","whisper"]],
  ],
  c3_amatsu: [
    [0,110,1.5,["miyabi_doll","poison_toad"]],
    [110,240,2.4,["miyabi_doll","poison_toad","jing_guai","karakasa"]],
    [240,370,3.2,["jing_guai","firelock_soldier","bloody_butterfly","karakasa"]],
    [370,500,4.2,["firelock_soldier","bloody_butterfly","shinobi","mao_guai"]],
    [500,750,5.4,["shinobi","mao_guai","evil_nymph","firelock_soldier","karakasa"]],
    [750,900,7.2,["evil_nymph","shinobi","mao_guai","bloody_butterfly","miyabi_doll"]],
  ],
  c3_gefenia: [
    [0,110,1.5,["false_angel","diabolic"]],
    [110,240,2.4,["false_angel","diabolic","deleter","alice"]],
    [240,370,3.2,["deleter","violy","medusa","alice"]],
    [370,520,4.2,["violy","medusa","incubus","succubus","mini_demon"]],
    [520,780,5.4,["incubus","succubus","nightmare_terror","banshee","mini_demon"]],
    [780,930,7.2,["nightmare_terror","banshee","succubus","incubus","violy","alice"]],
  ],
  c3_thor: [
    [0,120,1.5,["magmaring","golem"]],
    [120,270,2.4,["magmaring","golem","knocker","bomb_poring"]],
    [270,420,3.2,["knocker","explosion","kaho","bomb_poring"]],
    [420,570,4.1,["explosion","kaho","fire_imp","lava_golem"]],
    [570,810,5.3,["fire_imp","lava_golem","kaho","explosion","bomb_poring"]],
    [810,960,7,["lava_golem","fire_imp","explosion","knocker","magmaring"]],
  ],
  c3_thanatos: [
    [0,120,1.5,["vanberk","isilla"]],
    [120,270,2.4,["vanberk","isilla","hodremlin","seeker"]],
    [270,420,3.2,["hodremlin","agav","echio","seeker"]],
    [420,570,4.1,["agav","echio","baroness_of_retribution","isilla"]],
    [570,840,5.3,["baroness_of_retribution","mistress_of_shelter","echio","agav","seeker"]],
    [840,990,7,["mistress_of_shelter","baroness_of_retribution","agav","hodremlin","vanberk"]],
  ],
  c4_juperos: [
    [0,120,0.6,["venatu","plasma"]],
    [120,270,0.96,["venatu","plasma","dimik"]],
    [270,420,1.28,["dimik","remover","plasma","venatu"]],
    [420,570,1.64,["dimik","archdam","remover"]],
    [570,750,2.12,["archdam","dimik","remover","plasma","venatu"]],
    [750,900,2.8,["archdam","dimik","remover","venatu"]],
  ],
  c4_kiel: [
    [0,120,0.6,["constant","aliza"]],
    [120,270,0.96,["constant","aliza","photon_cannon"]],
    [270,420,1.28,["aliza","photon_cannon","alicel","constant"]],
    [420,570,1.64,["alicel","aliot","photon_cannon"]],
    [570,780,2.12,["aliot","alicel","aliza","photon_cannon","constant"]],
    [780,930,2.8,["aliot","alicel","photon_cannon","aliza"]],
  ],
  c4_biolab: [
    [0,150,0.6,["egnigem_cenia","wickebine_tres"]],
    [150,330,0.96,["egnigem_cenia","wickebine_tres","armeyer_dinze","laurell_weinder"]],
    [330,540,1.28,["armeyer_dinze","errende_ebecee","kavach_icarus","laurell_weinder"]],
    [540,680,1.64,["errende_ebecee","kavach_icarus","egnigem_cenia","wickebine_tres"]],
    [680,810,2.12,["kavach_icarus","armeyer_dinze","errende_ebecee","egnigem_cenia","laurell_weinder"]],
    [810,960,2.8,["egnigem_cenia","wickebine_tres","armeyer_dinze","errende_ebecee","kavach_icarus"]],
  ],
  c4_biolab3: [
    [0,150,0.6,["howard_alt_eisen","margaretha_sorin"]],
    [150,330,0.96,["howard_alt_eisen","margaretha_sorin","cecil_damon"]],
    [330,540,1.28,["margaretha_sorin","cecil_damon","kathryne_keyron"]],
    [540,690,1.64,["cecil_damon","kathryne_keyron","howard_alt_eisen"]],
    [690,840,2.12,["kathryne_keyron","howard_alt_eisen","margaretha_sorin","cecil_damon"]],
    [840,990,2.8,["howard_alt_eisen","margaretha_sorin","cecil_damon","kathryne_keyron"]],
  ],
  solo_dg: [
    [0,90,1.4,["hunter_fly","side_winder"]],
    [90,180,2.2,["hunter_fly","side_winder","argiope"]],
    [180,330,3,["side_winder","argiope","baphomet_jr"]],
    [330,540,3.9,["argiope","baphomet_jr","killer_mantis","hunter_fly"]],
    [540,720,4.9,["baphomet_jr","killer_mantis","side_winder","argiope"]],
    [720,1020,8,["killer_mantis","baphomet_jr","argiope","hunter_fly","side_winder"]],
  ],
};
const waveProfiles = Object.fromEntries(Object.entries(waveRows).map(([id, waves]) => [id, waves.map(([from, to, spawnsPerSecond, monsters]) => ({ from, to, spawnsPerSecond, monsters }))]));

// First-chapter lap factors follow the published growth curves, weighted by the scheduled wave durations.
const expeditionLaps = {
  prontera: [
    {"hp":1,"dmg":1,"gate":0,"tier":1,"exp":1,"lv":0,"mult":1,"jobCap":12},
    {"hp":75.530068,"dmg":7.873718,"gate":933,"tier":4,"exp":9.98127,"lv":49,"mult":1,"jobCap":50},
    {"hp":213.631294,"dmg":14.730378,"gate":1286,"tier":5,"exp":9.98127,"lv":59,"mult":1.25,"jobCap":50},
    {"hp":604.240547,"dmg":27.558014,"gate":1773,"tier":6,"exp":9.98127,"lv":68,"mult":1.5,"jobCap":50},
    {"hp":1709.050352,"dmg":51.556323,"gate":2443,"tier":7,"exp":9.98127,"lv":77,"mult":1.75,"jobCap":50},
    {"hp":4833.924372,"dmg":96.453049,"gate":3367,"tier":8,"exp":9.98127,"lv":85,"mult":2,"jobCap":50},
  ],
  sewer: [
    {"hp":1,"dmg":1,"gate":20,"tier":1,"exp":1,"lv":0,"mult":1,"jobCap":20},
    {"hp":26.770048,"dmg":5.95463,"gate":967,"tier":4,"exp":6.100058,"lv":44,"mult":1,"jobCap":50},
    {"hp":75.71713,"dmg":11.140092,"gate":1333,"tier":5,"exp":6.100058,"lv":54,"mult":1.25,"jobCap":50},
    {"hp":214.160383,"dmg":20.841204,"gate":1837,"tier":6,"exp":6.100058,"lv":63,"mult":1.5,"jobCap":50},
    {"hp":605.737037,"dmg":38.990323,"gate":2532,"tier":7,"exp":6.100058,"lv":72,"mult":1.75,"jobCap":50},
    {"hp":1713.283065,"dmg":72.944215,"gate":3490,"tier":8,"exp":6.100058,"lv":81,"mult":2,"jobCap":50},
  ],
  sunken: [
    {"hp":1,"dmg":1,"gate":40,"tier":1,"exp":1,"lv":0,"mult":1,"jobCap":25},
    {"hp":13.537485,"dmg":4.634868,"gate":1002,"tier":4,"exp":5.085865,"lv":40,"mult":1,"jobCap":50},
    {"hp":38.28979,"dmg":8.671044,"gate":1381,"tier":5,"exp":5.085865,"lv":52,"mult":1.25,"jobCap":50},
    {"hp":108.29988,"dmg":16.222038,"gate":1904,"tier":6,"exp":5.085865,"lv":61,"mult":1.5,"jobCap":50},
    {"hp":306.318317,"dmg":30.348655,"gate":2624,"tier":7,"exp":5.085865,"lv":69,"mult":1.75,"jobCap":50},
    {"hp":866.399037,"dmg":56.777134,"gate":3616,"tier":8,"exp":5.085865,"lv":78,"mult":2,"jobCap":50},
  ],
  byalan: [
    {"hp":1,"dmg":1,"gate":110,"tier":2,"exp":1,"lv":0,"mult":1,"jobCap":31},
    {"hp":9.759316,"dmg":4.946964,"gate":1038,"tier":4,"exp":4.74278,"lv":36,"mult":1,"jobCap":50},
    {"hp":27.603513,"dmg":9.254922,"gate":1431,"tier":5,"exp":4.74278,"lv":49,"mult":1.25,"jobCap":50},
    {"hp":78.074526,"dmg":17.314373,"gate":1973,"tier":6,"exp":4.74278,"lv":58,"mult":1.5,"jobCap":50},
    {"hp":220.828107,"dmg":32.392226,"gate":2719,"tier":7,"exp":4.74278,"lv":66,"mult":1.75,"jobCap":50},
    {"hp":624.596207,"dmg":60.600306,"gate":3748,"tier":8,"exp":4.74278,"lv":75,"mult":2,"jobCap":50},
  ],
  payon: [
    {"hp":1,"dmg":1,"gate":135,"tier":2,"exp":1,"lv":0,"mult":1,"jobCap":38},
    {"hp":7.539403,"dmg":4.010338,"gate":1076,"tier":4,"exp":3.39186,"lv":31,"mult":1,"jobCap":50},
    {"hp":21.324652,"dmg":7.502656,"gate":1483,"tier":5,"exp":3.39186,"lv":45,"mult":1.25,"jobCap":50},
    {"hp":60.315223,"dmg":14.036183,"gate":2044,"tier":6,"exp":3.39186,"lv":53,"mult":1.5,"jobCap":50},
    {"hp":170.597213,"dmg":26.259295,"gate":2818,"tier":7,"exp":3.39186,"lv":62,"mult":1.75,"jobCap":50},
    {"hp":482.521785,"dmg":49.126642,"gate":3884,"tier":8,"exp":3.39186,"lv":71,"mult":2,"jobCap":50},
  ],
  payon_cave: [
    {"hp":1,"dmg":1,"gate":165,"tier":2,"exp":1,"lv":0,"mult":1,"jobCap":49},
    {"hp":4.502442,"dmg":2.829066,"gate":1115,"tier":4,"exp":2.021779,"lv":27,"mult":1,"jobCap":50},
    {"hp":12.73483,"dmg":5.292698,"gate":1537,"tier":5,"exp":2.021779,"lv":41,"mult":1.25,"jobCap":50},
    {"hp":36.019538,"dmg":9.901731,"gate":2118,"tier":6,"exp":2.021779,"lv":50,"mult":1.5,"jobCap":50},
    {"hp":101.878639,"dmg":18.524442,"gate":2920,"tier":7,"exp":2.021779,"lv":59,"mult":1.75,"jobCap":50},
    {"hp":288.156306,"dmg":34.656058,"gate":4025,"tier":8,"exp":2.021779,"lv":68,"mult":2,"jobCap":50},
  ],
  orcs: [
    {"hp":1,"dmg":1,"gate":400,"tier":3,"exp":1,"lv":0,"mult":1,"jobCap":50},
    {"hp":4.080897,"dmg":2.703335,"gate":1156,"tier":4,"exp":1.691724,"lv":22,"mult":1,"jobCap":50},
    {"hp":11.542519,"dmg":5.057476,"gate":1593,"tier":5,"exp":1.691724,"lv":38,"mult":1.25,"jobCap":50},
    {"hp":32.647175,"dmg":9.461671,"gate":2195,"tier":6,"exp":1.691724,"lv":47,"mult":1.5,"jobCap":50},
    {"hp":92.340156,"dmg":17.701166,"gate":3026,"tier":7,"exp":1.691724,"lv":55,"mult":1.75,"jobCap":50},
    {"hp":261.177402,"dmg":33.11585,"gate":4171,"tier":8,"exp":1.691724,"lv":64,"mult":2,"jobCap":50},
  ],
  pyramid: [
    {"hp":1,"dmg":1,"gate":650,"tier":3,"exp":1,"lv":0,"mult":1,"jobCap":50},
    {"hp":3.473271,"dmg":2.309835,"gate":1198,"tier":4,"exp":1.341199,"lv":13,"mult":1,"jobCap":50},
    {"hp":9.823894,"dmg":4.321306,"gate":1651,"tier":5,"exp":1.341199,"lv":29,"mult":1.25,"jobCap":50},
    {"hp":27.786168,"dmg":8.084424,"gate":2275,"tier":6,"exp":1.341199,"lv":38,"mult":1.5,"jobCap":50},
    {"hp":78.59115,"dmg":15.124572,"gate":3136,"tier":7,"exp":1.341199,"lv":47,"mult":1.75,"jobCap":50},
    {"hp":222.289341,"dmg":28.295483,"gate":4322,"tier":8,"exp":1.341199,"lv":56,"mult":2,"jobCap":50},
  ],
  maze: [
    {"hp":1,"dmg":1,"gate":900,"tier":3,"exp":1,"lv":0,"mult":1,"jobCap":50},
    {"hp":2.828427,"dmg":1.870829,"gate":1241,"tier":4,"exp":1,"lv":0,"mult":1,"jobCap":50},
    {"hp":8,"dmg":3.5,"gate":1710,"tier":5,"exp":1,"lv":18,"mult":1.25,"jobCap":50},
    {"hp":22.627417,"dmg":6.5479,"gate":2358,"tier":6,"exp":1,"lv":26,"mult":1.5,"jobCap":50},
    {"hp":64,"dmg":12.25,"gate":3249,"tier":7,"exp":1,"lv":35,"mult":1.75,"jobCap":50},
    {"hp":181.019336,"dmg":22.917651,"gate":4479,"tier":8,"exp":1,"lv":44,"mult":2,"jobCap":50},
  ],
  xmas: [
    {"hp":1,"dmg":1,"gate":900,"tier":3,"exp":1,"lv":0,"mult":1,"jobCap":50},
    {"hp":2.828427,"dmg":1.870829,"gate":1241,"tier":4,"exp":1,"lv":0,"mult":1,"jobCap":50},
    {"hp":8,"dmg":3.5,"gate":1710,"tier":5,"exp":1,"lv":9,"mult":1.25,"jobCap":50},
    {"hp":22.627417,"dmg":6.5479,"gate":2358,"tier":6,"exp":1,"lv":17,"mult":1.5,"jobCap":50},
    {"hp":64,"dmg":12.25,"gate":3249,"tier":7,"exp":1,"lv":26,"mult":1.75,"jobCap":50},
    {"hp":181.019336,"dmg":22.917651,"gate":4479,"tier":8,"exp":1,"lv":35,"mult":2,"jobCap":50},
  ],
  louyang: [
    {"hp":1,"dmg":1,"gate":900,"tier":3,"exp":1,"lv":0,"mult":1,"jobCap":50},
    {"hp":2.828427,"dmg":1.870829,"gate":1241,"tier":4,"exp":1,"lv":0,"mult":1,"jobCap":50},
    {"hp":8,"dmg":3.5,"gate":1710,"tier":5,"exp":1,"lv":8,"mult":1.25,"jobCap":50},
    {"hp":22.627417,"dmg":6.5479,"gate":2358,"tier":6,"exp":1,"lv":17,"mult":1.5,"jobCap":50},
    {"hp":64,"dmg":12.25,"gate":3249,"tier":7,"exp":1,"lv":26,"mult":1.75,"jobCap":50},
    {"hp":181.019336,"dmg":22.917651,"gate":4479,"tier":8,"exp":1,"lv":35,"mult":2,"jobCap":50},
  ],
};

export const COMBAT_REFERENCE = {
  version: 'HANS V0.28.5',
  // 註：version 已升為官方目前版本 HANS V0.28.5（2026-12-14 /hans-news.json 核對）；
  // raid.leaderGsByDifficulty 已與官方
  // /api/gsgate（2026-12-14 抓取，app/assets/official_gsgate.json）逐項核對一致，
  // 官方週期性端點來源見 sources.raidGates（/api/gsgate）。weeklyMedalCap 依
  // V0.28.3 官方公告改為 2500（每週上限；勳章試算器同步用 2500）。
  source: client,
  sources: { client, definitions, announcements: latestAnnouncement, raidGates },
  modes, activities, constants, expeditionSettings, expeditionDrops, towerCurses, waveProfiles, expeditionLaps, stages, story,
  worldBoss: {
    participationKafra: 1000, killBonusKafra: 2000, participationSeconds: 30,
    rotation: ['巨大巴風特', '巨大安東尼奧', '巨大墨蛇君'], headgearTierRange: [4, 8], ranks: worldBossRanks, packs: worldBossPacks,
  },
  solo: {
    chapters: soloChapters, dailyLimit: 3, clearMinimumSeconds: 840, consolationMinimumSeconds: 300,
    guaranteedClearSetCount: 1, extraSetFromChapter: 3, extraSetFromLap: 4, extraSetChance: 0.25,
    setUpgradeChecks: [{ chapter: 3, minLap: 6, tier: 10, chance: 0.1 }, { chapter: 3, minLap: 4, tier: 9, chance: 0.2 }],
    setOptions: ['冥府套裝', '月詠套裝', '魔宴套裝', '炎魔套裝', '夜之貴族套裝', '獵魔人套裝', '時計塔套裝'],
  },
  raid: {
    rewards: raidRewards, minLevel: 50, weeklyMedalCap: 2500, firstClearBonusMultiple: 2,
    failMedalPerClearedZone: 1, failMedalMax: 3, firstClearFeeWaived: true, activitySeconds: 60,
    dailyBuckets: { nightmare: 1, hell: 1 },
    healerJobs: ['acolyte', 'priest', 'arch_bishop'], healerMultiplier: 1.3,
    leaderGsByDifficulty: {
      r1: { 1: 7050, 2: 7100, 3: 7150, 4: 7200, 5: 7300 },
      r2: { 1: 7250, 2: 7350, 3: 7400, 4: 7500, 5: 7600 },
      r3: { 1: 7450, 2: 7550, 3: 7650, 4: 7800, 5: 7950 },
      r4: { 1: 7700, 2: 7850, 3: 8050, 4: 8150, 5: 8300 },
      r5: { 1: 7750, 2: 7900, 3: 8100, 4: 8200, 5: 8350 },
      r6: { 1: 8000, 2: 8250, 3: 8400, 4: 8600, 5: 8800 },
      r7: { 1: 8400, 2: 8550, 3: 8700, 4: 8950, 5: 9100 },
      r8: { 1: 8450, 2: 8650, 3: 8750, 4: 9000, 5: 9150 },
    },
  },
  chapterFour,
  battlefield: { firstEntryCards: 1 },
  festival: { xmas: { qualificationSeconds: 720 }, louyang: { qualificationSeconds: 780 }, winPoints: 1, drawCost: 2, drawCardChance: 0.04, drawEquipmentChance: 0.96, rareIntruderChance: 0.1, intruderWinExtraPoints: 1 },
};
