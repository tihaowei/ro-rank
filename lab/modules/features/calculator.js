import { el, icon, pageHeading } from '../ui.js';
import { artworkElement } from '../artwork.js';
import { getBattleTimer, hansClient, loadLedger, startBattleTimer } from './reading-data.js';
import { readerErrorText, readerStatus, readerStatusEvent } from './reading-extension.js';
import { createCalculator, DEFAULT_ROLE, METRICS, ROLE_FIELDS } from './calculator-engine.js';
import { COMBAT_REFERENCE } from '../data/combat-reference.js';

const catalogueUrl = new URL('../data/catalog.json', import.meta.url);
let catalogueRequest;
const schedule = { minutes: 60 };
const view = {
  screen: 'detail', mode: 'expedition', activityId: '', metric: 'baseXp', basis: 'perHour',
  role: { ...DEFAULT_ROLE }, origin: 'default', identity: null, roleEdited: false, useLedger: true, roleRevision: '',
  trials: new Map(), selections: new Map(), activityByMode: new Map(), roleExpanded: false, detailsExpanded: false,
  rewardsExpanded: false, observationsExpanded: false, killExpanded: false, difficultyExpanded: false,
  specialExpanded: false, curseExpanded: false, rankLimit: 12, rankScope: 'mode', rankBaseline: true,
};

function restoreRoleState() {
  view.role = { ...DEFAULT_ROLE };
  view.identity = null;
  view.origin = 'default';
  view.roleEdited = false;
  view.roleRevision = '';
}

const artworkKinds = {
  expedition: 'stages', raid: 'dungeons', solo: 'dungeons', tower: 'dungeons', boss: 'monsters',
};
const metricArt = {
  baseXp: ['sections', 'earning'], jobXp: ['sections', 'gear'], currency: ['currency', 'coins'],
  netCurrency: ['sections', 'transactions'], medal: ['sections', 'medals'], towerPoints: ['sections', 'tower'],
  rating: ['sections', 'rank'], equipment: ['slots', 'armor'], card: ['slots', 'card'], material: ['materials', '礦石'],
  pet: ['sections', 'pets'], rewards: ['sections', 'drop'],
};

const inputs = {
  minutes: { name: '遊玩時間（分鐘）', min: 1, max: 10080, step: 1 },
  durationSeconds: { name: '戰鬥時間（秒／場）', min: 1, max: 86400, step: 1 },
  overheadSeconds: { name: '排隊與整備（秒／場）', min: 0, max: 86400, step: 1 },
  successRate: { name: '通關／勝率（%）', min: 0, max: 100, step: .1 },
  kills: { name: '單場預計擊殺數', min: 0, max: 100000, step: 1 },
  killsPerMinute: { name: '每分鐘擊殺數', min: 0, max: 10000, step: .1 },
  attempts: { name: '預計挑戰場數', min: 0, max: 10000, step: 1 },
  entries: { name: '可挑戰場數上限', min: 0, max: 10000, step: 1 },
  partySize: { name: '隊伍人數', min: 1, max: 100, step: 1 },
  expPercent: { name: '額外 Base EXP（%）', min: 0, max: 99999, step: .1 },
  jobExpPercent: { name: '額外 Job EXP（%）', min: 0, max: 99999, step: .1 },
  bonusPercent: { name: '額外收益加成（%）', min: 0, max: 99999, step: .1 },
  costPerRun: { name: '自訂單場成本', min: 0, max: 1e15, step: .01 },
  enemyCountMultiplier: { name: '怪物數量倍率', min: 0, max: 100, step: .01 },
  eventExpMultiplier: { name: '活動永久 EXP 倍率', min: 0, max: 100, step: .01 },
  eliteKills: { name: '每場菁英敵人擊殺', min: 0, max: 10000, step: 1 },
  clearedZones: { name: '失敗前通過區域數', min: 0, max: 100, step: 1 },
  remainingMedalCap: { name: '本週勳章剩餘上限', min: 0, max: 1e6, step: 1 },
  bossRank: { name: '預計世界王傷害名次', min: 1, max: 1000000, step: 1 },
  participationRate: { name: '可獲獎參與率（%）', min: 0, max: 100, step: .1 },
  drawRate: { name: '平手率（%）', min: 0, max: 100, step: .1 },
  baseTowerScore: { name: '詛咒前分數', min: 0, max: 1e15, step: 1 },
  baseTowerPoints: { name: '詛咒前塔點', min: 0, max: 1e15, step: 1 },
  highestFloor: { name: '挑戰最高樓層', min: 1, max: 1000000, step: 1 },
  intruderKillRate: { name: '擊殺亂入者機率（%）', min: 0, max: 100, step: .1 },
};

function loadCatalogue() {
  catalogueRequest ??= fetch(catalogueUrl).then(async response => {
    if (!response.ok) throw new Error(`Catalogue HTTP ${response.status}`);
    return response.json();
  }).catch(error => { catalogueRequest = undefined; throw error; });
  return catalogueRequest;
}

function selectionFor(activity) {
  if (!view.selections.has(activity.id)) {
    view.selections.set(activity.id, { difficultyId: activity.difficulties?.[0]?.id ?? '', lapId: activity.laps?.[0]?.id ?? '' });
  }
  return view.selections.get(activity.id);
}

function scenarioFor(activity) {
  const selection = selectionFor(activity);
  const key = JSON.stringify([activity.id, selection.difficultyId, selection.lapId]);
  if (!view.trials.has(key)) view.trials.set(key, { settings: {}, rewards: {} });
  return { ...selection, ...view.trials.get(key) };
}

function numField(ctx, spec, value, onValue, options = {}) {
  const input = el('input', {
    type: 'number', inputmode: 'decimal', placeholder: options.placeholder ?? '—', min: spec.min, max: spec.max,
    step: spec.step ?? 'any', value, 'data-calc-field': options.key ?? spec.id,
  });
  input.addEventListener('input', () => {
    if (!input.value) onValue(undefined);
    else if (!input.validity.badInput && !input.validity.rangeOverflow && !input.validity.rangeUnderflow && Number.isFinite(input.valueAsNumber)) onValue(input.valueAsNumber);
  });
  return el('label', { class: `calc-field${options.compact ? ' calc-field-compact' : ''}` }, el('span', {}, ctx.t(spec.name)), input);
}

function selectField(ctx, name, choices, selected, onChange, key) {
  const select = el('select', { 'data-calc-select': key, onchange: event => onChange(event.target.value) }, choices.map(({ id, name: label }) =>
    el('option', { value: id, selected: String(id) === String(selected) }, ctx.t(label))));
  return el('label', { class: 'calc-field' }, el('span', {}, ctx.t(name)), select);
}

function button(label, onClick, traits = {}) {
  return el('button', { type: 'button', class: traits.className ?? 'button', onclick: onClick, ...traits.attrs }, traits.art, label);
}

function section(title, art, ...content) {
  return el('section', { class: 'panel calc-panel' }, el('header', { class: 'calc-panel-head' }, art, el('h2', {}, title)), content);
}

function disclosure(label, key, child) {
  return el('details', { class: 'calc-disclosure', open: view[key], ontoggle: event => { view[key] = event.currentTarget.open; } },
    el('summary', {}, label), child);
}

function sourceLabel(ctx, source) {
  const sources = {
    verified: '遊戲規則', catalog: '遊戲圖鑑', rule: '遊戲規則', client: '遊戲規則', reference: '遊戲參考',
    modeled: '條件估算', model: '條件估算', estimated: '條件估算', computed: '條件估算',
    ledger: '本機實戰', observed: '本機實戰', actual: '本機實戰', manual: '手動輸入', input: '手動輸入',
    mixed: '混合資料', unknown: '資料不足', unknownCurrency: '幣別待確認',
  };
  return ctx.t(Object.hasOwn(sources, source) ? sources[source] : source || '資料不足');
}

function noteText(note) {
  return note?.text ?? (typeof note === 'string' ? note : '');
}

function drawScreenSelector(toolbar, ctx, active, onSelect) {
  const screens = [
    ['detail', '單場試算', 'sliders'], ['ranking', '收益排行', 'chart'], ['drops', '掉落期望', 'package'],
  ];
  toolbar.replaceChildren(...screens.map(([screen, label, symbol]) => button(ctx.t(label), () => onSelect(screen), {
    className: 'calc-segment-button', attrs: { 'aria-pressed': active === screen, 'data-calc-view': screen },
    art: icon(symbol, 16),
  })));
}

function assignField(object, key, value) {
  if (value === undefined || value === '') delete object[key];
  else object[key] = value;
}

export async function mountCalculator(root, ctx, detail = '') {
  const { t } = ctx;
  const toolbar = el('div', { class: 'calc-segment', role: 'group', 'aria-label': t('計算器頁籤') });
  const ready = el('p', { class: 'loading', role: 'status' }, t('正在讀取玩法與地圖資料'));
  const showingDrops = detail === 'drops';
  if (showingDrops) drawScreenSelector(toolbar, ctx, 'drops', screen => {
    if (screen === 'drops') return;
    view.screen = screen;
    view.rankLimit = 12;
    ctx.navigate('calculator');
  });
  root.append(pageHeading(t('萬能計算器'), null, showingDrops ? toolbar : null), ready);
  let catalogue;
  try { catalogue = await loadCatalogue(); }
  catch {
    if (root.isConnected) ready.replaceWith(el('section', { class: 'panel empty-state' }, el('p', {}, t('無法讀取玩法資料，請重新載入頁面。'))));
    return;
  }
  if (!root.isConnected) return;

  if (showingDrops) {
    const { mountDropExpectation } = await import('./drop-expectation.js');
    if (!root.isConnected) return;
    const panel = el('div', { 'data-calc-drops': '' });
    root.replaceChildren(pageHeading(t('萬能計算器'), t('比較遠征難度對指定道具的掉落影響。'), toolbar), panel);
    return mountDropExpectation(panel, ctx, catalogue);
  }

  const calculator = createCalculator(catalogue);
  const activities = new Map(calculator.activities.map(activity => [activity.id, activity]));
  const metrics = new Map(METRICS.map(metric => [metric.id, metric]));
  const classes = (Array.isArray(catalogue.classes) ? catalogue.classes : []).map(({ id, name }) => ({ id, name }));
  const knownItems = Object.fromEntries(['equipment', 'cards'].map(type => [type, new Map((catalogue[type] ?? []).map(item => [String(item.id), item]))]));
  const formatter = new Intl.NumberFormat(ctx.lang, { maximumFractionDigits: 2 });
  const valueText = value => Number.isFinite(value) ? formatter.format(value) : '—';
  const metricName = id => t(metrics.get(id)?.name ?? id);
  const metricIcon = id => artworkElement(...(metricArt[id] ?? ['sections', 'earning']), { size: 29 });
  const side = el('div', { class: 'calc-side' });
  const output = el('div', { class: 'calc-output', 'aria-label': t('收益結果') });
  const status = el('p', { class: 'calc-status', role: 'status', hidden: true });
  let task;
  let closed = false;
  let characterRequest = 0;
  let records = ctx.getCombatLedger?.() ?? loadLedger();

  const active = () => activities.get(view.activityId);
  const choicesInMode = () => calculator.activities.filter(activity => activity.mode === view.mode);

  function statusText(message = '') {
    status.hidden = !message;
    status.textContent = message;
  }

  function selectActivity(id) {
    const activity = activities.get(id);
    if (!activity) return;
    view.activityId = id;
    view.mode = activity.mode;
    view.activityByMode.set(view.mode, id);
    const selection = selectionFor(activity);
    if (!activity.difficulties?.some(item => String(item.id) === String(selection.difficultyId))) selection.difficultyId = activity.difficulties?.[0]?.id ?? '';
    if (!activity.laps?.some(item => String(item.id) === String(selection.lapId))) selection.lapId = activity.laps?.[0]?.id ?? '';
  }

  const defaultActivity = activities.get(view.activityId) ?? choicesInMode()[0] ?? calculator.activities[0];
  if (defaultActivity) selectActivity(defaultActivity.id);

  function scheduleOutput() {
    if (task) return;
    task = requestAnimationFrame(() => {
      task = null;
      if (!closed) drawOutput();
    });
  }

  function editRole(key, value) {
    assignField(view.role, key, value);
    if (view.origin === 'default') view.origin = 'manual';
    else if (view.origin === 'account') view.roleEdited = true;
    if (view.origin === 'manual') side.querySelector('[data-calc-role-name]').textContent = t('自訂角色');
    if (view.roleEdited) side.querySelector('[data-calc-edited-role]')?.removeAttribute('hidden');
    scheduleOutput();
  }

  async function useCharacter(character) {
    const turn = ++characterRequest;
    let profile;
    try {
      profile = character ?? await ctx.getCharacter?.();
      if (!profile && ctx.refreshCharacter) profile = await ctx.refreshCharacter();
    } catch (error) {
      if (!closed && turn === characterRequest) statusText(readerErrorText(error, ctx));
      return;
    }
    if (closed || turn !== characterRequest) return;
    if (!profile) { statusText(t('請先在帳號頁連結 HANS 或匯入並選擇角色。')); return; }
    view.role = { ...DEFAULT_ROLE, ...calculator.roleFromSnapshot(profile) };
    view.identity = { roleId: profile.id, account: profile.account, name: profile.name };
    view.roleRevision = profile.connected ? readerStatus().sessionRevision : '';
    records = ctx.getCombatLedger?.() ?? loadLedger();
    view.origin = 'account';
    view.roleEdited = false;
    statusText(t('已帶入目前角色的資料。'));
    drawPanels();
  }

  function resetRole() {
    characterRequest++;
    restoreRoleState();
    statusText(t('已還原預設角色。'));
    drawPanels();
  }

  function resetDisconnected() {
    if (!view.roleRevision || view.roleRevision === readerStatus().sessionRevision) return;
    characterRequest++;
    restoreRoleState();
    statusText(t('HANS 連結已變更，已還原預設角色。', 'HANS 连接已变更，已恢复默认角色。'));
    if (root.isConnected) drawPanels();
  }

  function roleSection() {
    const localRoles = ctx.getCharacters?.() ?? [];
    const job = view.role.job ?? DEFAULT_ROLE.job;
    const baseFields = ROLE_FIELDS.filter(field => ['level', 'jobLevel', 'gs'].includes(field.id));
    const advancedFields = ROLE_FIELDS.filter(field => !['job', 'level', 'jobLevel', 'gs'].includes(field.id));
    const roleLabel = view.origin === 'account' ? view.identity?.name : view.origin === 'manual' ? t('自訂角色') : t('預設角色');
    const localPicker = localRoles.length > 1 && selectField(ctx, '其他本機角色', [
      { id: '', name: '選擇角色' },
      ...localRoles.map((role, i) => ({ id: i + 1, name: role.name ?? '' })),
    ], '', value => { if (value) void useCharacter(localRoles[Number(value) - 1]); }, 'account-role');
    return section(t('角色面板'), icon('user', 19),
      el('div', { class: 'calc-role-chip' }, artworkElement('classes', { id: job, name: job }, { size: 35 }), el('div', {},
        el('strong', { 'data-calc-role-name': '' }, roleLabel), el('span', { class: 'muted' }, t(classes.find(entry => entry.id === job)?.name ?? job))),
        el('small', {}, t(view.origin === 'account' ? view.roleRevision ? 'HANS 角色' : '本機快照' : '可手動設定'))),
      el('div', { class: 'calc-actions' }, button(t('帶入目前角色'), () => void useCharacter(), { className: 'button primary', art: icon('user', 17), attrs: { 'data-calc-use-character': '' } }),
        button(t('還原預設'), resetRole, { attrs: { 'data-calc-reset-role': '' } })),
      !localRoles.length && el('p', { class: 'calc-help' }, el('a', { href: ctx.href('account') }, t('前往帳號頁')), ' · ', t('可帶入 HANS、本機匯入或手動建立的角色。')),
      localPicker,
      el('div', { class: 'calc-fields calc-role-fields' },
        selectField(ctx, '職業', classes.length ? classes : [{ id: job, name: job }], job, value => { editRole('job', value); drawPanels(); }, 'job'),
        baseFields.map(field => numField(ctx, field, view.role[field.id], value => editRole(field.id, value), { placeholder: field.id === 'gs' ? t('未提供') : '—' }))),
      advancedFields.length ? disclosure(t('更多角色屬性與加成'), 'roleExpanded', el('div', { class: 'calc-fields' },
        advancedFields.map(field => numField(ctx, field, view.role[field.id], value => editRole(field.id, value))))) : null,
    );
  }

  function changeSetting(scenario, key, value) {
    assignField(scenario.settings, key, value);
    scheduleOutput();
  }

  function settingsFields(scenario, keys, placeholder = {}) {
    return keys.map(key => numField(ctx, inputs[key], scenario.settings[key], value => changeSetting(scenario, key, value), { key, placeholder: placeholder[key] }));
  }

  function exactDifficulty(scenario) {
    return disclosure(t('遠征難度細項'), 'difficultyExpanded', el('div', {},
      el('div', { class: 'calc-fields' }, COMBAT_REFERENCE.expeditionSettings.map(setting => {
        const key = `expedition-${setting.id}`;
        const value = setting.id === 'count' ? scenario.settings.enemyCountMultiplier : scenario.settings.expeditionModifiers?.[setting.id];
        return numField(ctx, { ...setting, name: `${setting.name}（倍）`, step: .01 }, value, amount => {
          if (setting.id === 'count') changeSetting(scenario, 'enemyCountMultiplier', amount);
          else {
            scenario.settings.expeditionModifiers ??= {};
            assignField(scenario.settings.expeditionModifiers, setting.id, amount);
            scheduleOutput();
          }
        }, { key, placeholder: '1' });
      })),
      el('p', { class: 'calc-help' }, t('依選擇保留各倍率。怪物數量參與已知經驗規則，其餘難度對實戰效率的影響可填入耗時和擊殺數。'))));
  }

  function towerSettings(scenario) {
    return el('div', {}, el('div', { class: 'calc-fields' }, settingsFields(scenario, ['highestFloor', 'baseTowerScore', 'baseTowerPoints'])),
      disclosure(t('詛咒等級'), 'curseExpanded', el('div', {}, el('p', { class: 'calc-help' },
        t('最多同時啟用八個詛咒。輸入詛咒前分數或塔點可試算加成。')),
        el('div', { class: 'calc-kill-fields' }, COMBAT_REFERENCE.towerCurses.map(curse => selectField(ctx, curse.name,
          [{ id: 0, name: '未啟用' }, ...curse.scoreBonuses.map((_, i) => ({ id: i + 1, name: `Lv. ${i + 1}` }))], scenario.settings.curseLevels?.[curse.id] ?? 0, value => {
            scenario.settings.curseLevels ??= {};
            const active = Object.entries(scenario.settings.curseLevels).filter(([id, level]) => id !== curse.id && level > 0).length;
            if (Number(value) && active >= (COMBAT_REFERENCE.constants.towerCurseSlotMax ?? 8)) {
              statusText(t('這個配置已啟用八個詛咒。'));
              drawPanels();
              side.querySelector(`[data-calc-select="curse-${curse.id}"]`)?.focus();
              return;
            }
            assignField(scenario.settings.curseLevels, curse.id, Number(value) || undefined);
            statusText();
            scheduleOutput();
          }, `curse-${curse.id}`))))));
  }

  function specialSection(activity, scenario) {
    const byMode = {
      raid: ['clearedZones', 'remainingMedalCap'], boss: ['bossRank', 'participationRate'],
      battlefield: ['participationRate'], 'guild-war': ['drawRate'], festival: ['intruderKillRate'],
    };
    const fields = byMode[activity.mode];
    if (!fields && activity.mode !== 'tower') return null;
    return disclosure(t('此玩法的結算條件'), 'specialExpanded', activity.mode === 'tower' ? towerSettings(scenario) : el('div', { class: 'calc-fields' },
      settingsFields(scenario, fields), activity.mode === 'boss' && selectField(ctx, '世界王禮包', [
        { id: '', name: '按遊戲名次規則' }, { id: 'gold', name: '金禮包' }, { id: 'silver', name: '銀禮包' }, { id: 'bronze', name: '銅禮包' },
      ], scenario.settings.bossPack ?? '', value => changeSetting(scenario, 'bossPack', value), 'boss-pack')));
  }

  function battleSection(activity, scenario) {
    const zone = activity.zone ?? '';
    const selections = choicesInMode();
    const setScope = (key, value, keyName) => {
      selectionFor(activity)[key] = value;
      drawPanels();
      side.querySelector(`[data-calc-select="${keyName}"]`)?.focus();
    };
    return section(t('玩法配置'), icon('swords', 19),
      el('div', { class: 'calc-fields' },
        selectField(ctx, '戰鬥玩法', calculator.modes, view.mode, value => {
          view.mode = value;
          const id = view.activityByMode.get(value) ?? choicesInMode()[0]?.id;
          if (id) selectActivity(id);
          drawPanels();
        }, 'mode'),
        selectField(ctx, '地圖／關卡', selections, activity.id, value => { selectActivity(value); drawPanels(); }, 'activity'),
        (activity.difficulties?.length ?? 0) > 0 && selectField(ctx, '難度', activity.difficulties, scenario.difficultyId, value => setScope('difficultyId', value, 'difficulty'), 'difficulty'),
        (activity.laps?.length ?? 0) > 0 && selectField(ctx, activity.mode === 'tower' ? '樓層／進度' : '週目', activity.laps, scenario.lapId, value => setScope('lapId', value, 'lap'), 'lap')),
      zone && el('p', { class: 'calc-help' }, t(zone)),
      el('div', { class: 'calc-fields' },
        numField(ctx, inputs.minutes, schedule.minutes, value => { schedule.minutes = value; scheduleOutput(); }, { key: 'minutes' }),
        settingsFields(scenario, ['durationSeconds', 'killsPerMinute', 'successRate'], { durationSeconds: activity.durationSeconds ? `${activity.durationSeconds} ${t('秒上限')}` : t('未提供') })),
      activity.mode === 'expedition' && exactDifficulty(scenario),
      specialSection(activity, scenario),
      disclosure(t('時間、機會與收益加成'), 'detailsExpanded', el('div', { class: 'calc-fields' },
        settingsFields(scenario, ['overheadSeconds', 'attempts', 'entries', 'partySize', 'kills', 'eliteKills', 'eventExpMultiplier', 'expPercent', 'jobExpPercent', 'bonusPercent', 'costPerRun']),
        el('p', { class: 'calc-help calc-full' }, t('Base／Job 加成指角色永久經驗，局內經驗球單獨顯示在角色面板。')),
        el('label', { class: 'calc-check' }, el('input', { type: 'checkbox', checked: scenario.settings.firstClear === true, onchange: event => changeSetting(scenario, 'firstClear', event.target.checked), 'data-calc-first-clear': '' }), t(activity.mode === 'battlefield' ? '計入首場入場獎勵' : '計入首通條件')))),
      activity.monsters?.length > 0 && disclosure(t('指定各種怪物的擊殺數'), 'killExpanded',
        el('div', { class: 'calc-kill-fields' }, activity.monsters.map(monster => numField(ctx, { name: monster.name, min: 0, max: 100000, step: 1, id: monster.id },
          scenario.settings.killSample?.[monster.id], value => {
            scenario.settings.killSample ??= {};
            if (value === undefined) delete scenario.settings.killSample[monster.id];
            else scenario.settings.killSample[monster.id] = value;
            scheduleOutput();
          }, { compact: true })))),
      el('div', { class: 'calc-ledger' }, el('label', { class: 'calc-check' }, el('input', {
        type: 'checkbox', checked: view.useLedger, 'data-calc-ledger': '', onchange: event => { view.useLedger = event.target.checked; scheduleOutput(); },
      }), t('參考角色的本機實戰紀錄')), el('a', { href: ctx.href('reading', 'earning') }, t('查看紀錄'))),
      el('p', { class: 'calc-help', 'data-calc-edited-role': '', hidden: !view.roleEdited }, t('角色面板有改動時，暫停套用原角色紀錄。')),
    );
  }

  function rewardSection(activity, scenario) {
    const available = availableMetrics(activity).filter(({ id }) => id !== 'netCurrency');
    return section(t('自訂獎勵'), icon('package', 19),
      disclosure(t('設定勝敗獎勵或掉落機會'), 'rewardsExpanded',
        el('div', { class: 'calc-reward-config' }, el('p', { class: 'calc-help' }, t('每場固定數量可直接計算。勝敗或掉率估算會套用輸入的通關率，首通加成單獨列入期間總計。')),
          available.map(metric => {
            const update = (key, value) => {
              const rule = scenario.rewards[metric.id] ?? {};
              if (value === undefined) delete rule[key];
              else rule[key] = value;
              if (Object.keys(rule).length) scenario.rewards[metric.id] = rule;
              else delete scenario.rewards[metric.id];
              scheduleOutput();
            };
            const rule = scenario.rewards[metric.id] ?? {};
            const spec = (name, limit = 1e15, min = 0) => ({ name, min, max: limit, step: .01 });
            return el('fieldset', { class: 'calc-reward-rule' }, el('legend', {}, metricName(metric.id)), el('div', { class: 'calc-fields' },
              numField(ctx, spec('每場固定數量', 1e15, metric.id === 'rating' ? -100000 : 0), rule.perRun, value => update('perRun', value), { key: `${metric.id}-per-run`, compact: true }),
              numField(ctx, spec('首通額外數量'), scenario.settings.firstClearRewards?.[metric.id], value => {
                scenario.settings.firstClearRewards ??= {};
                assignField(scenario.settings.firstClearRewards, metric.id, value);
                scheduleOutput();
              }, { key: `${metric.id}-first-clear`, compact: true }),
              numField(ctx, spec('勝利／通關時'), rule.win, value => update('win', value), { key: `${metric.id}-win`, compact: true }),
              numField(ctx, spec('失敗時', 1e15, metric.id === 'rating' ? -100000 : 0), rule.loss, value => update('loss', value), { key: `${metric.id}-loss`, compact: true }),
              numField(ctx, spec('掉率（%）', 100), rule.chance, value => update('chance', value), { key: `${metric.id}-chance`, compact: true }),
              numField(ctx, spec('中獎數量'), rule.count, value => update('count', value), { key: `${metric.id}-count`, compact: true })));
          }))),
    );
  }

  function availableMetrics(activity) {
    return Array.isArray(activity?.metrics) && activity.metrics.length ? activity.metrics.map(id => metrics.get(id)).filter(Boolean) : METRICS;
  }

  function routeMode(screen) {
    if (screen === 'drops') {
      ctx.navigate('calculator', 'drops');
      return;
    }
    view.screen = screen;
    view.rankLimit = 12;
    drawPanels();
  }

  function drawPanels() {
    const activity = active();
    if (!activity) return;
    const scenario = scenarioFor(activity);
    drawScreenSelector(toolbar, ctx, view.screen, routeMode);
    side.replaceChildren(roleSection(), battleSection(activity, scenario), rewardSection(activity, scenario));
    drawOutput();
  }

  function engineArgs() {
    return {
      role: view.role,
      ledger: view.useLedger && view.identity && !view.roleEdited ? records : undefined,
      roleId: view.identity?.roleId,
      account: view.identity?.account,
    };
  }

  function commonSettings() {
    return { ...schedule, fallbackKills: view.rankBaseline ? 100 : undefined };
  }

  function estimate(activity) {
    const scenario = scenarioFor(activity);
    return calculator.estimate({
      ...engineArgs(), activityId: activity.id, difficultyId: scenario.difficultyId, lapId: scenario.lapId,
      settings: { ...commonSettings(), ...scenario.settings }, rewards: scenario.rewards,
    });
  }

  function gateMarkup(gates = []) {
    if (!gates.length) return null;
    return el('ul', { class: 'calc-gates' }, gates.map(gate => el('li', { class: gate.met === false ? 'calc-gate-unmet' : '' },
      el('strong', {}, t(gate.name)), el('span', {}, valueText(gate.actual), ' / ', valueText(gate.required), ' · ', t(gate.met == null ? '待核對' : gate.met ? '已達門檻' : '未達門檻')))));
  }

  function lootPool(activity) {
    const entries = [['equipment', activity.loot?.equipment, '裝備'], ['cards', activity.loot?.card, '卡片']];
    if (!entries.some(([, list]) => list?.length)) return null;
    return el('details', { class: 'calc-disclosure' }, el('summary', {}, t('已知掉落清單')),
      el('p', { class: 'calc-help' }, t('圖鑑清單列出可能掉落的道具。實際掉率以取得的資料為準。')),
      entries.map(([kind, ids, title]) => ids?.length > 0 && el('div', { class: 'calc-loot-group' }, el('h3', {}, t(title)),
        el('ul', { class: 'calc-loot' }, ids.map(value => {
          const id = String(value?.id ?? value);
          const isCard = kind === 'cards';
          const data = knownItems[kind].get(id) ?? { id };
          const officialCardName = isCard && /\p{Script=Han}/u.test(data.name ?? '');
          const text = officialCardName ? data.name : t(isCard ? '卡片名稱未確認' : data.name ?? id);
          return el('li', {}, artworkElement(kind, data, { size: 23 }), el('span', { 'data-no-translate': officialCardName }, text));
        })))));
  }

  function rewardRow(id, metric) {
    const unit = (metric?.unit ?? metric?.currencyUnit) ? ` ${t(metric.unit ?? metric.currencyUnit)}` : '';
    const formatValue = value => Number.isFinite(value) ? `${valueText(value)}${unit}` : '—';
    return el('tr', { 'data-calc-metric': id }, el('th', { scope: 'row' }, el('span', { class: 'calc-reward-name' }, metricIcon(id), el('span', {}, metricName(id)))),
      el('td', {}, formatValue(metric?.perRun)), el('td', {}, formatValue(metric?.perHour)), el('td', {}, formatValue(metric?.total)),
      el('td', {}, el('span', { class: 'calc-source' }, sourceLabel(ctx, metric?.source)), metric?.samples > 0 && el('small', {}, t('樣本'), ' ', valueText(metric.samples))));
  }

  function estimateMarkup(result) {
    const activity = result.activity ?? active();
    const included = new Set([...availableMetrics(activity).map(metric => metric.id), ...Object.values(result.metrics ?? {}).filter(metric => metric.perRun != null).map(metric => metric.id)]);
    const listed = [...included].filter(id => metrics.has(id));
    const mapArt = artworkKinds[activity.mode] ? artworkElement(artworkKinds[activity.mode], activity, { size: 43 }) : artworkElement('sections', 'adventure', { size: 43 });
    const timing = result.seconds == null ? '—' : `${valueText(result.seconds / 60)} ${t('分')}`;
    const notes = (result.notes ?? []).map(noteText).filter(Boolean);
    const startTimer = () => {
      startBattleTimer(view.identity, {
        mode: activity.mode, stage: activity.id, stageLabel: activity.name,
        difficulty: result.difficulty?.id, lap: result.lap?.id,
        difficultyLabel: result.difficulty?.name, lapLabel: result.lap?.name,
      });
      ctx.navigate('reading', 'earning');
    };
    return el('section', { class: 'panel calc-panel calc-result', 'data-calc-result': '' },
      el('header', { class: 'calc-result-head' }, mapArt, el('div', {}, el('h2', {}, t(activity.name)),
        el('p', { class: 'muted' }, [result.difficulty?.name, result.lap?.name].filter(Boolean).map(name => t(name)).join(' · '))),
        button(t(getBattleTimer() ? '查看對局計時' : '計時並記錄'), startTimer, { className: 'button calc-timer-link', attrs: { 'data-calc-battle-timer': '' } })),
      el('div', { class: 'calc-summaries' }, [['每場時間', timing], ['通關／勝率', result.successRate == null ? '—' : `${valueText(result.successRate)}%`], ['期間可挑戰', valueText(result.attempts)]].map(([caption, val]) =>
        el('div', {}, el('span', {}, t(caption)), el('strong', {}, val)))),
      gateMarkup(result.gates),
      result.notes?.some(note => note.code === 'standardized-kills') && el('p', { class: 'calc-basis-note' }, t('此預覽以每場 100 擊殺估算，實戰紀錄與自訂條件優先。')),
      el('div', { class: 'calc-table-wrap' }, el('table', { class: 'calc-table' },
        el('thead', {}, el('tr', {}, ['收益', '每場', '每小時', '期間總計', '資料來源'].map(label => el('th', { scope: 'col' }, t(label))))),
        el('tbody', {}, listed.map(id => rewardRow(id, result.metrics?.[id]))))),
      result.itemRewards?.length > 0 && el('details', { class: 'calc-disclosure' }, el('summary', {}, t('道具收益明細')),
        el('ul', { class: 'calc-loot' }, result.itemRewards.map(item => el('li', {},
          el('strong', {}, t(item.name ?? item.id)), ' · ', valueText(item.perRun ?? item.quantity))))),
      notes.length ? disclosure(t('計算依據與資料缺口'), 'observationsExpanded', el('ul', { class: 'calc-notes' }, notes.map(text => el('li', {}, t(text))))) : null,
      lootPool(activity));
  }

  function rankingMarkup(activity) {
    const comparing = view.rankScope === 'all' ? calculator.activities : choicesInMode();
    const scenarios = comparing.map(item => [item.id, scenarioFor(item)]);
    const rank = calculator.rank({
      ...engineArgs(), mode: view.rankScope === 'all' ? 'all' : view.mode, metric: view.metric, basis: view.basis,
      settings: commonSettings(),
      settingsByActivity: Object.fromEntries(scenarios.map(([id, entry]) => [id, entry.settings])),
      selectionByActivity: Object.fromEntries(scenarios.map(([id, entry]) => [id, { difficultyId: entry.difficultyId, lapId: entry.lapId }])),
      rewardsByActivity: Object.fromEntries(scenarios.map(([id, entry]) => [id, entry.rewards])),
    });
    const rows = rank.rows ?? [];
    const excluded = rank.excluded ?? [];
    const metricChoices = METRICS.map(metric => ({ id: metric.id, name: metric.name }));
    const basisLabels = { perHour: '每小時', perRun: '每場', total: '期間總計', perKill: '每次擊殺' };
    const maximum = Math.max(0, ...rows.map(row => row.value).filter(Number.isFinite));
    return el('section', { class: 'panel calc-panel calc-result', 'data-calc-ranking': '' },
      el('header', { class: 'calc-result-head calc-ranking-head' }, metricIcon(view.metric),
        el('div', {}, el('h2', {}, t('收益排行')), el('p', { class: 'muted' }, t(view.rankScope === 'all' ? '全部戰鬥玩法' : calculator.modes.find(mode => mode.id === activity.mode)?.name ?? activity.name)))),
      el('div', { class: 'calc-fields calc-ranking-filters' },
        selectField(ctx, '比較收益', metricChoices, view.metric, value => { view.metric = value; view.rankLimit = 12; redrawRankingControl('metric'); }, 'metric'),
        selectField(ctx, '排行基準', Object.entries(basisLabels).map(([id, name]) => ({ id, name })), view.basis, value => { view.basis = value; view.rankLimit = 12; redrawRankingControl('basis'); }, 'basis'),
        selectField(ctx, '排行範圍', [{id:'mode',name:'目前玩法'}, {id:'all',name:'全部戰鬥玩法'}], view.rankScope, value => { view.rankScope = value; view.rankLimit = 12; redrawRankingControl('scope'); }, 'scope')),
      el('div', { class: 'calc-comparison-basis' }, el('label', { class: 'calc-check' }, el('input', { type: 'checkbox', checked: view.rankBaseline, 'data-calc-baseline': '', onchange: event => {
        view.rankBaseline = event.target.checked;
        drawOutput();
        output.querySelector('[data-calc-baseline]')?.focus();
      } }), t('缺少擊殺資料時，以每場 100 擊殺估算經驗')),
      el('p', { class: 'calc-help' }, t('比較使用同一個角色與遊玩時間，各地圖保留自己的難度、週目和收益設定。'))),
      rows.length ? el('div', { class: 'calc-rank-list' }, rows.slice(0, view.rankLimit).map((row, index) => {
        const item = row.activity;
        if (!item) return null;
        const source = row.metrics?.[view.metric];
        const barWidth = maximum > 0 ? Math.max(0, row.value) / maximum : 0;
        return el('article', { class: 'calc-rank-row', 'data-calc-rank-row': item.id },
          el('span', { class: 'calc-place' }, index + 1), artworkKinds[item.mode] ? artworkElement(artworkKinds[item.mode], item, { size: 33 }) : icon('swords', 21),
          el('div', { class: 'calc-rank-entry' }, el('strong', {}, t(item.name)), el('small', {},
            [row.difficulty?.name, row.lap?.name, sourceLabel(ctx, source?.source), row.eligible === null ? '門檻待核對' : ''].filter(Boolean).map(name => t(name)).join(' · ')),
            el('progress', { class: 'calc-rank-bar', max: 1, value: barWidth, 'aria-label': t('相對收益') })),
          el('div', { class: 'calc-rank-number' }, el('strong', {}, valueText(row.value)), el('small', {}, t(basisLabels[view.basis]))),
          button(t('查看'), () => { selectActivity(item.id); routeMode('detail'); }, { attrs: { 'aria-label': `${t('查看')} ${t(item.name)}` } }));
      })) : el('div', { class: 'empty-state calc-empty' }, icon('chart', 38), el('strong', {}, t('目前沒有可比較的數值')),
        el('p', { class: 'muted' }, t('選擇已知收益，或在單場試算中填入戰鬥時間及獎勵。'))),
      rows.length > view.rankLimit && button(t('顯示更多'), () => { view.rankLimit += 12; drawOutput(); }, { className: 'button calc-more' }),
      excluded.length > 0 && el('details', { class: 'calc-disclosure' }, el('summary', {}, `${t('未列入排名')}（${excluded.length}）`),
        el('ul', { class: 'calc-notes' }, excluded.map(row => {
          const item = row.activity;
          if (!item) return null;
          const reason = row.eligible === false ? '未達進入門檻' : '這項收益或必要條件未取得';
          return el('li', {}, el('strong', {}, t(item.name)), ' · ', t(reason), ' ', button(t('配置'), () => { selectActivity(item.id); routeMode('detail'); }, { className: 'calc-text-button' }));
        }))));
  }

  function redrawRankingControl(key) {
    drawOutput();
    output.querySelector(`[data-calc-select="${key}"]`)?.focus();
  }

  function drawOutput() {
    const activity = active();
    if (!activity) return;
    output.replaceChildren(view.screen === 'ranking' ? rankingMarkup(activity) : estimateMarkup(estimate(activity)));
  }

  root.replaceChildren(pageHeading(t('萬能計算器'), t('依角色與玩法試算收益，或比較不同關卡的刷取效率。'), toolbar), status,
    el('div', { class: 'calc-layout', 'data-calc-layout': '' }, side, output),
    el('footer', { class: 'calc-footer' }, el('a', { href: hansClient, target: '_blank', rel: 'noopener noreferrer' }, t('HANS 公開客戶端資料')), el('span', { class: 'muted' }, t('角色與實戰紀錄留在這台裝置。'))));
  resetDisconnected();
  window.addEventListener(readerStatusEvent, resetDisconnected);
  if (!defaultActivity) output.append(el('section', { class: 'panel empty-state' }, t('目前沒有可用的玩法資料。')));
  else drawPanels();
  return () => {
    closed = true;
    if (task) cancelAnimationFrame(task);
    window.removeEventListener(readerStatusEvent, resetDisconnected);
  };
}
