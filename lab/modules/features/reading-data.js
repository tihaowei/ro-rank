export const hans = 'https://ro.hans-webgametw.com/';
export const hansClient = `${hans}build/main-BNOcv2PN.hz8777eef7.js`;
export const timeZone = 'Asia/Taipei';

const ledgerKey = 'roweb-local-ledger-v1';
const battleTimerKey = 'roweb-battle-timer-v1';
const maxEntries = 5000;
const limit = 2 * 1024 * 1024;
const assetStates = ['earned', 'pending', 'posted', 'candidate'];
const mainStats = ['str', 'agi', 'vit', 'int', 'dex', 'luk'];
const characterFields = [...mainStats,
  'hp', 'maxHp', 'sp', 'maxSp', 'atk', 'atkRanged', 'matk', 'def', 'mdef', 'armor', 'hit', 'flee', 'crit', 'critMult', 'aspd', 'gearScore',
  'expMult', 'jobExpMult', 'zenyMult', 'damageMult', 'damageReduction', 'doubleChance', 'discovery', 'dropMult', 'haste', 'regen', 'potionMult', 'dps'];
const assetTypes = ['equipment', 'card', 'material', 'pet', 'currency', 'medal', 'experience', 'other'];
const marketTypes = ['gear', 'weapon', 'armor', 'accessory', 'card', 'material', 'pet', 'other'];

let characters = [];
let connectedCharacters = [];
let characterSession = '';
let activeId = '';
let battleTimer;

function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function list(value, cap = maxEntries) {
  if (!Array.isArray(value)) return [];
  if (value.length > cap) throw new Error('too-many');
  return value;
}

export function plain(value, cap = 100) {
  return ['string', 'number'].includes(typeof value) ? String(value).trim().slice(0, cap) : '';
}

const officialCardLabels = new WeakMap();

function cardId(value) {
  const text = plain(value, 24).normalize('NFKC');
  const match = /^#?([1-9]\d{0,8})$/.exec(text);
  return match?.[1] ?? '';
}

export function cardDisplay(value, names) {
  const item = object(value);
  const supplied = plain(item.name ?? value);
  const id = cardId(item.itemId ?? item.cardId ?? item.id) || cardId(supplied);
  const level = Number(item.cardLevel ?? item.level);
  const encoded = id && Number(id) < 1_000_000 && Number.isInteger(level) && level > 1 && level <= 100
    ? String(Number(id) + (level - 1) * 1_000_000) : id;
  const entry = names?.get(encoded);
  if (!encoded && supplied && names && !officialCardLabels.has(names)) {
    officialCardLabels.set(names, new Set([...names.values()].map(card => card.name)));
  }
  return {
    id: encoded,
    name: entry?.name ?? (supplied && !cardId(supplied) ? supplied : encoded ? `未收錄卡片（#${encoded}）` : '未提供卡片名稱'),
    official: Boolean(entry || !encoded && names && officialCardLabels.get(names)?.has(supplied)),
    entry,
  };
}

export function number(value, min = 0) {
  if (value == null || value === '' || typeof value === 'boolean' || typeof value === 'object') return null;
  const valueNumber = Number(value);
  return Number.isFinite(valueNumber) && valueNumber >= min && Math.abs(valueNumber) <= Number.MAX_SAFE_INTEGER ? valueNumber : null;
}

export function instant(value) {
  if (typeof value === 'number') return Number.isSafeInteger(value) && value > 0 && value < 8640000000000000 ? value : null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(value)) return null;
  const day = value.slice(0, 10);
  const stamp = Date.parse(`${day}T00:00:00Z`);
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== day) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function taipeiDay(value = Date.now()) {
  const fields = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(value);
  const field = (name) => fields.find(({ type }) => type === name)?.value;
  return `${field('year')}-${field('month')}-${field('day')}`;
}

export function dayShift(day, offset) {
  const stamp = instant(`${day}T00:00:00+08:00`);
  return stamp == null ? '' : taipeiDay(stamp + offset * 86400000);
}

export function localInstant(value) {
  return value && instant(`${value}+08:00`);
}

export function dateRange(from, to, fromTime = '', toTime = '') {
  const start = localInstant(`${from}T${fromTime || '00:00'}`);
  const end = toTime ? localInstant(`${to}T${toTime}`) : localInstant(`${dayShift(to, 1)}T00:00`);
  if (start == null || end == null || start >= end) return null;
  return { start, end };
}

function selectFields(data, names) {
  return Object.fromEntries(names.flatMap((name) => {
    const value = number(data[name] ?? data[name.toUpperCase()]);
    return value == null ? [] : [[name, value]];
  }));
}

function panelValues(value) {
  return Object.fromEntries(Object.entries(object(value)).slice(0, 120).flatMap(([key, raw]) => {
    const amount = number(raw, -1e9);
    return /^[a-z][a-z0-9_.-]{0,60}$/i.test(key) && !['constructor', 'prototype'].includes(key) && amount != null ? [[key, amount]] : [];
  }));
}

function affixRecord(value) {
  const item = object(value);
  const stat = plain(item.stat, 50);
  const amount = number(item.value, -1e9);
  return stat && amount != null ? { stat, value: amount, skill: plain(item.skill, 80) } : null;
}

function cardRecord(raw) {
  if (raw == null || raw === '') return null;
  if (typeof raw === 'number') return number(raw, 1);
  if (typeof raw === 'string') return plain(raw, 100) || null;
  const item = object(raw);
  const itemId = number(item.itemId ?? item.cardId ?? item.id, 1);
  const id = itemId ?? plain(item.id ?? item.itemId ?? item.cardId, 64);
  const name = plain(item.name);
  return id || name ? { id, itemId, name, level: number(item.level) } : null;
}

function equipmentRecord(value) {
  const record = typeof value === 'string' ? { name: value } : typeof value === 'number' ? { itemId: value } : object(value);
  const itemId = number(record.itemId ?? record.definitionId ?? record.id, 1);
  return {
    id: plain(record.id ?? record.definitionId ?? itemId), itemId, name: plain(record.name), slot: plain(record.slot ?? record.part, 48),
    atk: number(record.atk), matk: number(record.matk), def: number(record.def),
    refine: number(record.refine), stars: number(record.stars ?? record.star),
    tier: number(record.tier), quality: number(record.quality), holes: number(record.holes ?? record.slots),
    difficulty: number(record.difficulty ?? record.dg), raidGrade: record.raidGrade === true || record.rg === 1,
    ...(record.chapterFourEnhanced === true || typeof record.srvsrc === 'string' && /:d6$/.test(record.srvsrc) ? { chapterFourEnhanced: true } : {}),
    cards: list(record.cards, 16).map(cardRecord),
    affixes: list(record.affixes, 40).map(affixRecord).filter(Boolean),
    engraving: affixRecord(record.engraving ?? record.ex), difficultyAffix: affixRecord(record.difficultyAffix ?? record.dx),
  };
}

function capturedGs(row) {
  const source = object(row.sourceGs);
  const observed = source.value ?? row.gearScore ?? row.gs ?? row.stats?.gearScore ?? row.panel?.gearScore ?? row.observed?.gearScore;
  const value = typeof observed === 'string' && /^\d{1,16}$/.test(observed.trim()) ? Number(observed) : observed;
  if (!Number.isSafeInteger(value) || value < 0) return null;
  const capturedAt = instant(source.capturedAt ?? row.capturedAt);
  return {
    value,
    capturedAt: capturedAt == null ? '' : new Date(capturedAt).toISOString(),
    label: plain(source.label ?? row.source, 100),
  };
}

export function publicCharacterRecord(input) {
  const row = object(input);
  const profile = object(row.p);
  const look = object(row.look);
  if (!plain(row.name, 72) || !plain(look.job ?? profile.job, 48) || !Array.isArray(profile.gear)
    || [row, profile].some(part => part.public === false || part.private === true
      || ['hidden', 'private', 'denied'].includes(plain(part.visibility, 20).toLowerCase()))) {
    throw new Error('public-character-format');
  }
  return {
    id: row.id, name: row.name, job: look.job ?? profile.job, promotion: look.promotion ?? profile.promotion,
    level: profile.level, jobLevel: profile.jobLevel, rebirth: profile.reb, look,
    stats: profile.stats, talents: profile.talents, equipment: profile.gear,
    pet: profile.pet, gearScore: profile.gs,
    source: 'HANS 公開角色資料', capturedAt: row.capturedAt,
  };
}

function selectedPet(value) {
  if (value === null) return null;
  const row = object(value);
  const id = plain(row.id ?? row.itemId ?? row.petId ?? value, 80);
  if (!id) return undefined;
  const intimacy = number(row.intimacy);
  const lap = number(row.lap, 1);
  return {
    id, intimacy: intimacy != null && intimacy <= 1000 ? intimacy : null,
    lap: lap != null && lap <= 6 ? lap : null,
    acc: typeof row.acc === 'boolean' ? row.acc : row.acc === 0 || row.acc === 1 ? Boolean(row.acc) : undefined,
  };
}

function characterRecord(row, account) {
  const name = plain(row.name, 72);
  if (!name || !account) throw new Error('character-required');
  const pieces = row.equipment ?? row.gear ?? row.equipped ?? row.equips;
  const normalizedPieces = Array.isArray(pieces) ? pieces : Object.entries(object(pieces)).map(([slot, item]) => ({
    slot, ...object(item), id: object(item).id ?? (typeof item === 'number' ? item : undefined), name: object(item).name ?? (typeof item === 'string' ? item : undefined),
  }));
  const stats = selectFields(object(row.allocation ?? row.stats), characterFields);
  const level = number(row.level ?? row.baseLevel, 1);
  const thirdChapterLap = number(row.chapterThreeClearedLap);
  const gender = row.gender ?? row.look?.gender;
  return {
    id: plain(row.id, 80) || name, name, account, job: plain(row.job, 48),
    level, baseLevel: level, jobLevel: number(row.jobLevel, 1), rebirth: number(row.rebirth ?? row.reb),
    lap: number(row.lap ?? row.ng ?? row.laps),
    ...(Number.isInteger(thirdChapterLap) && thirdChapterLap <= 6 ? { chapterThreeClearedLap: thirdChapterLap } : {}),
    promotion: plain(row.promotion, 80), gender: ['m', 'f'].includes(gender) ? gender : '',
    stats, panel: panelValues(row.panel ?? row.observed), manual: list(row.manual, 40).map(affixRecord).filter(Boolean),
    sourceGs: capturedGs(row), pet: selectedPet(row.pet),
    scoreEquipmentIncomplete: row.scoreEquipmentIncomplete === true || pieces == null,
    incomplete: row.incomplete === true || pieces == null || row.talents == null || !mainStats.every(key => Object.hasOwn(stats, key)),
    talents: Object.fromEntries(Object.entries(object(row.talents)).slice(0, 800).flatMap(([key, rank]) => {
      const clean = plain(key, 100);
      const value = number(rank);
      return /^[\p{L}\p{N} _.\-]+$/u.test(clean) && !['constructor', '__proto__', 'prototype'].includes(clean) && value != null ? [[clean, value]] : [];
    })),
    equipment: list(normalizedPieces, 40).map(equipmentRecord).filter((item) => item.name || item.id),
  };
}

export function normalizePublicBuild(record, row = {}) {
  const profile = object(record);
  const rank = object(row);
  const roleId = plain(profile.id, 80);
  const rankId = plain(rank.id, 80);
  const name = plain(profile.name, 72);
  const rankName = plain(rank.name, 72);
  if (roleId && rankId ? roleId !== rankId : name && rankName && name !== rankName) return null;
  if (!name && !rankName) return null;
  const merged = {
    ...profile, id: roleId || rankId, name: name || rankName,
    job: profile.job ?? rank.job, promotion: profile.promotion ?? rank.promotion,
    gender: profile.gender ?? profile.look?.gender ?? profile.g ?? rank.gender ?? rank.g,
    level: profile.level ?? profile.baseLevel ?? rank.level,
    jobLevel: profile.jobLevel ?? rank.jobLevel, rebirth: profile.rebirth ?? rank.rebirth,
    sourceGs: capturedGs(profile) ?? capturedGs(rank),
  };
  return characterRecord(merged, 'HANS 公開角色');
}

export function loadCharacters(input) {
  const data = object(input);
  const publicProfile = Boolean(data.p);
  const account = publicProfile ? 'HANS 公開角色' : plain(data.account, 72);
  const records = list(Array.isArray(input) ? input : publicProfile ? [publicCharacterRecord(data)] : data.characters, 100);
  const normalized = records.map((raw) => {
    const row = object(raw);
    return characterRecord(row, plain(row.account, 72) || account);
  });
  if (!normalized.length) throw new Error('character-required');
  const old = new Map(characters.map((item) => [roleKey(item), item]));
  normalized.forEach((item) => old.set(roleKey(item), item));
  characters = [...old.values()];
  if (!activeId) activeId = roleKey(normalized[0]);
  notifyCharacter();
  return normalized.length;
}

export function setConnectedCharacters(input, session) {
  const data = object(input);
  const account = plain(data.account, 72);
  if (!session || !Array.isArray(data.characters)) throw new Error('character-required');
  const next = list(data.characters, 100).map((raw) => ({
    ...characterRecord({ ...object(raw), chapterThreeClearedLap: data.chapterThreeClearedLap }, account),
    connected: true,
    cached: data.cached === true,
  }));
  const changedSession = session !== characterSession;
  const changedRoles = JSON.stringify(connectedCharacters) !== JSON.stringify(next);
  if (!changedSession && !changedRoles) return;
  connectedCharacters = next;
  characterSession = session;
  if (changedSession && next.length) {
    activeId = roleKey(next.find(role => role.id === plain(data.selectedRoleId, 80)) ?? next[0]);
  } else if (!availableCharacters().some(role => roleKey(role) === activeId)) {
    activeId = roleKey(availableCharacters()[0]);
  }
  notifyCharacter();
}

export function clearConnectedCharacters() {
  if (!characterSession) return;
  connectedCharacters = [];
  characterSession = '';
  if (!characters.some(role => roleKey(role) === activeId)) activeId = roleKey(characters[0]);
  notifyCharacter();
}

export function roleKey(role) {
  return role ? JSON.stringify([role.account, role.id]) : '';
}

function availableCharacters() {
  return [...new Map([...characters, ...connectedCharacters].map(role => [roleKey(role), role])).values()];
}

export function getCharacters() {
  return structuredClone(availableCharacters());
}

export function hasImportedCharacters() {
  return characters.length > 0;
}

export function getActiveCharacter() {
  const active = availableCharacters().find((role) => roleKey(role) === activeId);
  return active ? structuredClone(active) : null;
}

export function chooseCharacter(key) {
  if (!availableCharacters().some((role) => roleKey(role) === key)) return;
  if (activeId === key) return;
  activeId = key;
  notifyCharacter();
}

function notifyCharacter() {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('roweb:character', { detail: getActiveCharacter() }));
}

export function clearCharacters() {
  characters = [];
  if (!connectedCharacters.some(role => roleKey(role) === activeId)) activeId = roleKey(connectedCharacters[0]);
  notifyCharacter();
}

export async function readJson(file) {
  if (!file || file.size > limit) throw new Error('file-size');
  return readJsonText(await file.text());
}

export function readJsonText(text) {
  if (text.length > limit || new TextEncoder().encode(text).length > limit) throw new Error('file-size');
  return JSON.parse(text.trim());
}

export function marketRecords(input) {
  const data = object(input);
  const items = list(Array.isArray(input) ? input : data.items);
  if (!Array.isArray(input) && !Array.isArray(data.items)) throw new Error('market-format');
  const rows = items.map((raw) => {
    const item = object(raw);
    const name = plain(item.name);
    const price = number(item.price ?? item.unitPrice);
    const quantity = number(item.quantity, 0);
    if (!name || price == null || quantity == null) throw new Error('market-required');
    const itemType = item.type === 'ore' ? 'material' : item.type;
    const type = marketTypes.includes(itemType) ? itemType : 'other';
    return {
      id: plain(item.id, 140) || JSON.stringify([name, item.seller, price, item.listedAt, type]),
      name, type, price, quantity, nameCN: plain(item.nameCN), nameEn: plain(item.nameEn), itemId: plain(item.itemId, 64),
      cardBaseId: plain(item.cardBaseId, 64),
      unitPrice: number(item.unitPrice), availableFor: list(item.availableFor, 40).map((job) => plain(job, 48)).filter(Boolean),
      channel: item.channel === 'stall' ? 'stall' : 'auction', seller: plain(item.seller, 80),
      stallId: plain(item.stallId, 80), state: plain(item.state, 32),
      sold: number(item.sold), received: number(item.received), pending: number(item.pending),
      slot: plain(item.slot, 48), tier: plain(item.tier, 32), quality: plain(item.quality, 48), weaponType: plain(item.weaponType, 48),
      raidDifficulty: number(item.raidDifficulty, 1), materialGroup: plain(item.materialGroup, 48),
      ...(item.chapterFourEnhanced === true ? { chapterFourEnhanced: true } : {}),
      description: plain(item.description, 320), origin: plain(item.origin, 80),
      refine: number(item.refine), stars: number(item.stars), score: number(item.score),
      rawScore: number(item.rawScore), improvement: number(item.improvement, -1e9),
      cardStrength: number(item.cardStrength), cardLevel: plain(item.cardLevel, 48), cardLevelLabel: plain(item.cardLevelLabel, 48),
      officialCardName: item.officialCardName === true,
      officialSocketNames: list(item.officialSocketNames, 16).map(part => plain(part)).filter(Boolean),
      tradeAverage: number(item.tradeAverage), tradeSamples: number(item.tradeSamples),
      material: plain(item.material, 48), slots: number(item.slots),
      affixes: list(item.affixes, 30).map((part) => plain(part, 180)).filter(Boolean),
      cards: list(item.cards, 16).map((part) => plain(object(part).name || object(part).itemId || object(part).id || part)).filter(Boolean),
      skills: list(item.skills, 30).map((part) => plain(part, 120)).filter(Boolean),
      listedAt: instant(item.listedAt), expiresAt: instant(item.expiresAt),
      history: list(item.history, 300).map((entry) => ({ time: instant(object(entry).time), price: number(object(entry).price) }))
        .filter((entry) => entry.time != null && entry.price != null).sort((a, b) => a.time - b.time),
    };
  });
  return { rows: [...new Map(rows.map((item) => [item.id, item])).values()], capturedAt: instant(data.capturedAt) };
}

function assetRecord(raw) {
  const row = object(raw);
  const itemId = row.type === 'card' ? cardId(row.itemId ?? row.cardId) || cardId(row.name) : '';
  const name = plain(row.name) || (itemId ? `#${itemId}` : '');
  const quantity = number(row.quantity, Number.EPSILON);
  if (!name || quantity == null) throw new Error('asset-required');
  return {
    name, quantity, type: assetTypes.includes(row.type) ? row.type : 'other',
    ...(itemId ? { itemId } : {}),
    status: assetStates.includes(row.status) ? row.status : 'earned',
    eventId: plain(row.eventId, 120),
  };
}

function runRecord(raw) {
  const row = object(raw);
  const account = plain(row.account, 72);
  const roleId = plain(row.roleId, 80);
  const stage = plain(row.stage, 120);
  const endedAt = instant(row.endedAt);
  const startedAt = instant(row.startedAt);
  const source = plain(row.source, 120);
  if (!account || !roleId || !stage || endedAt == null || !source) throw new Error('run-required');
  if (startedAt != null && startedAt > endedAt) throw new Error('invalid-range');
  return {
    id: plain(row.id, 120) || JSON.stringify([endedAt, stage, plain(row.mode), plain(row.difficulty)]),
    account, roleId, roleName: plain(row.roleName, 72), stage, stageLabel: plain(row.stageLabel, 120), endedAt, startedAt, source,
    mode: plain(row.mode, 48), difficulty: plain(row.difficulty, 48), lap: plain(row.lap, 48),
    difficultyLabel: plain(row.difficultyLabel, 48), lapLabel: plain(row.lapLabel, 48),
    result: plain(row.result, 48), duration: number(row.duration), kills: number(row.kills), damage: number(row.damage),
    note: plain(row.note, 420), loot: list(row.loot, 600).map(assetRecord),
  };
}

function entryRecord(raw) {
  const row = object(raw);
  const account = plain(row.account, 72);
  const occurredAt = instant(row.occurredAt);
  const source = plain(row.source, 120);
  const asset = assetRecord(row);
  if (!account || occurredAt == null || !source) throw new Error('entry-required');
  if (!plain(row.id, 120) && !asset.eventId) throw new Error('entry-id-required');
  return {
    ...asset, id: plain(row.id, 120) || asset.eventId, account,
    roleId: plain(row.roleId, 80), roleName: plain(row.roleName, 72), occurredAt, source,
    direction: row.direction === 'out' ? 'out' : 'in',
    note: plain(row.note, 420),
  };
}

export function loadLedger() {
  try {
    const saved = object(JSON.parse(localStorage.getItem(ledgerKey) || '{}'));
    return { runs: list(saved.runs), entries: list(saved.entries) };
  } catch {
    return { runs: [], entries: [] };
  }
}

export function clearLedger() {
  localStorage.removeItem(ledgerKey);
  clearBattleTimer();
}

export function getBattleTimer() {
  if (battleTimer !== undefined) return battleTimer;
  try {
    const saved = object(JSON.parse(sessionStorage.getItem(battleTimerKey) || '{}'));
    battleTimer = instant(saved.startedAt) ? saved : null;
  } catch {
    battleTimer = null;
  }
  return battleTimer;
}

function setBattleTimer(timer) {
  battleTimer = timer;
  try {
    if (timer) sessionStorage.setItem(battleTimerKey, JSON.stringify(timer));
    else sessionStorage.removeItem(battleTimerKey);
  } catch {
    // Keep the timer available in the open tab if session storage is disabled.
  }
}

export function startBattleTimer(role, activity = {}) {
  if (getBattleTimer()) return false;
  setBattleTimer({
    startedAt: Date.now(), endedAt: null, account: plain(role?.account, 72),
    roleId: plain(role?.roleId ?? role?.id, 80), roleName: plain(role?.name, 72),
    mode: plain(activity.mode, 48), stage: plain(activity.stage, 120), stageLabel: plain(activity.stageLabel, 120),
    difficulty: plain(activity.difficulty, 48), lap: plain(activity.lap, 48),
    difficultyLabel: plain(activity.difficultyLabel, 48), lapLabel: plain(activity.lapLabel, 48),
  });
  return true;
}

export function finishBattleTimer() {
  const timer = getBattleTimer();
  if (timer && !timer.endedAt) setBattleTimer({ ...timer, endedAt: Math.max(Date.now(), timer.startedAt) });
}

export function clearBattleTimer() {
  setBattleTimer(null);
}

export function recordKey(row) {
  return JSON.stringify([row.account, row.roleId, row.id]);
}

export function saveLedger(input) {
  const data = object(input);
  const runs = list(data.runs).map(runRecord);
  const entries = list(data.entries).map(entryRecord);
  if (!runs.length && !entries.length) throw new Error('ledger-format');
  const old = loadLedger();
  const merge = (current, incoming) => {
    const records = new Map(current.map((row) => [recordKey(row), row]));
    for (const row of incoming) records.set(recordKey(row), row);
    if (records.size > maxEntries) throw new Error('too-many');
    return [...records.values()];
  };
  const next = { runs: merge(old.runs, runs), entries: merge(old.entries, entries) };
  const added = next.runs.length + next.entries.length - old.runs.length - old.entries.length;
  localStorage.setItem(ledgerKey, JSON.stringify(next));
  return { added, updated: runs.length + entries.length - added };
}

export function removeRun(key) {
  const saved = loadLedger();
  saved.runs = saved.runs.filter((row) => recordKey(row) !== key);
  localStorage.setItem(ledgerKey, JSON.stringify(saved));
}

function eventKey(row, asset) {
  return asset.eventId ? JSON.stringify([row.account, asset.eventId, asset.name, asset.type]) : '';
}

function inRange(stamp, range) {
  return range && stamp >= range.start && stamp < range.end;
}

function countAssets(values) {
  const totals = new Map();
  for (const asset of values) {
    const key = JSON.stringify([asset.name, asset.type]);
    const previous = totals.get(key)?.quantity ?? 0;
    totals.set(key, { name: asset.name, type: asset.type, quantity: previous + asset.quantity,
      ...(asset.officialCardName ? { officialCardName: true, itemId: asset.itemId } : {}) });
  }
  return [...totals.values()].sort((first, second) => second.quantity - first.quantity);
}

export function analyzeLedger(ledger, { range, account = '', role = '', mode = '', stage = '', difficulty = '', type = '' } = {}) {
  const legacyModes = { pvp: 'arena', guild: 'guild-war', other: 'custom' };
  const lane = value => Object.hasOwn(legacyModes, value) ? legacyModes[value] : value;
  const belongs = (row) => (!account || row.account === account) && (!role || row.roleId === role || !row.roleId && account === row.account);
  const belongsToRun = (row) => belongs(row) && (!mode || lane(row.mode) === lane(mode)) && (!difficulty || row.difficulty === difficulty)
    && (!stage || [row.stage, row.stageLabel].some(value => value?.toLocaleLowerCase().includes(stage.toLocaleLowerCase())));
  const covered = ledger.runs.filter(belongsToRun).sort((a, b) => b.endedAt - a.endedAt);
  const runs = covered.filter((row) => inRange(row.endedAt, range));
  const posted = new Map(ledger.entries.filter((row) => row.status === 'posted' && eventKey(row, row)).map((row) => [eventKey(row, row), row]));
  const runEvents = new Set(covered.flatMap((run) => run.loot.map((asset) => eventKey(run, asset)).filter(Boolean)));
  const hasRunFilter = Boolean(mode || stage || difficulty);
  const coveredEntries = ledger.entries.filter((row) => belongs(row) && (!hasRunFilter || runEvents.has(eventKey(row, row))) && (!type || row.type === type))
    .sort((a, b) => b.occurredAt - a.occurredAt);
  const entries = coveredEntries.filter((row) => inRange(row.occurredAt, range));
  const runAssets = runs.flatMap((run) => run.loot.flatMap((asset, index) => (!type || asset.type === type) ? [{ run, asset, index }] : []));
  const ledgerEvents = new Map();
  for (const row of entries) {
    if (row.status === 'posted' && ['currency', 'medal'].includes(row.type)) {
      const match = eventKey(row, row) || recordKey(row);
      if (!ledgerEvents.has(match)) ledgerEvents.set(match, { ...row, quantity: row.direction === 'out' ? -row.quantity : row.quantity });
    }
  }
  for (const { run, asset, index } of runAssets) {
    if (asset.status !== 'posted' || !['currency', 'medal'].includes(asset.type)) continue;
    const match = eventKey(run, asset);
    if (match && posted.has(match)) continue;
    ledgerEvents.set(match || JSON.stringify([recordKey(run), index]), asset);
  }
  const pendingRuns = runAssets.filter(({ run, asset }) => asset.status === 'pending' && !posted.has(eventKey(run, asset)));
  const pending = new Map(pendingRuns.map(({ run, asset, index }) => [eventKey(run, asset) || JSON.stringify([recordKey(run), index]), asset]));
  for (const row of entries) {
    if (row.status !== 'pending' || posted.has(eventKey(row, row))) continue;
    pending.set(eventKey(row, row) || recordKey(row), row);
  }
  const earned = new Map(entries.filter((row) => row.direction === 'in' && ['earned', 'posted'].includes(row.status) && !['currency', 'medal'].includes(row.type))
    .map((row) => [eventKey(row, row) || recordKey(row), row]));
  for (const { run, asset, index } of runAssets) {
    if (!['earned', 'posted'].includes(asset.status) || ['currency', 'medal'].includes(asset.type)) continue;
    const match = eventKey(run, asset);
    if (match && (posted.has(match) || earned.has(match))) continue;
    earned.set(match || JSON.stringify([recordKey(run), index]), asset);
  }
  const dates = [covered.at(-1)?.endedAt, covered[0]?.endedAt, coveredEntries.at(-1)?.occurredAt, coveredEntries[0]?.occurredAt].filter((value) => value != null);
  return {
    runs, entries, earliest: dates.length ? Math.min(...dates) : null, latest: dates.length ? Math.max(...dates) : null,
    earned: countAssets([...earned.values()].filter((asset) => asset.type !== 'experience')),
    experience: countAssets([...earned.values()].filter((asset) => asset.type === 'experience')),
    income: countAssets(ledgerEvents.values()), pending: countAssets(pending.values()),
  };
}
