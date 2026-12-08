import { artworkElement } from '../artwork.js';
import { el, local, pageHeading } from '../ui.js';
import { createStrengthModel } from './strength-engine.js';
import { buildClassProfile } from './strength-profile.js';

let modelRequest;
const preferences = local.get('strength', {});
const preference = (key, fallback) => typeof preferences?.[key] === 'string' ? preferences[key] : fallback;
const selection = {
  mode: preference('mode', 'overall'), scenario: preference('scenario', 'overall'),
  metric: preference('metric', 'overall'), job: preference('job', ''),
  pins: new Set(Array.isArray(preferences?.pins) ? preferences.pins.filter(id => typeof id === 'string').slice(0, 3) : []),
};
const combatFields = ['offense', 'survival', 'support'];
const disclaimer = '排行榜為純數值計算，僅供參考，請以實際遊玩體驗為準。';
const budgetLabels = {
  level: 'Base 等級', jobLevel: 'Job 等級', rebirth: '轉生次數', quality: '裝備品質',
  refine: '精煉等級', star: '升星上限', tier: '裝備階級上限', gender: '模擬角色性別',
};
const modeFactorLabels = { base: '基礎係數', eliteAndBoss: '精英與首領係數', raid: '副本專屬係數', nonRaid: '非副本專屬係數' };
let styles;
let rankingWorker;
let rankingSequence = 0;
const pendingRankings = new Map();

function saveSelection() {
  local.set('strength', { ...selection, pins: [...selection.pins] });
}

function loadStrength() {
  if (!styles) {
    styles = el('link', { rel: 'stylesheet', href: new URL('./strength.css', import.meta.url).href });
    document.head.append(styles);
  }
  modelRequest ??= fetch(new URL('../data/catalog.json', import.meta.url))
    .then(response => {
      if (!response.ok) throw new Error('Could not load the HANS catalog');
      return response.json();
    })
    .then(catalog => ({ catalog, model: createStrengthModel(catalog) }))
    .catch(error => {
      modelRequest = undefined;
      throw error;
    });
  return modelRequest;
}

function findRankings(catalog, model, options) {
  try {
    if (!rankingWorker) {
      rankingWorker = new Worker(new URL('./strength-worker.js', import.meta.url), { type: 'module' });
      rankingWorker.addEventListener('message', ({ data }) => {
        const pending = pendingRankings.get(data.id);
        if (!pending) return;
        pendingRankings.delete(data.id);
        if (data.failed) pending.reject(new Error('Could not calculate job strengths'));
        else pending.resolve(data.rows);
      });
      rankingWorker.addEventListener('error', event => {
        event.preventDefault();
        rankingWorker.terminate();
        rankingWorker = undefined;
        for (const request of pendingRankings.values()) request.reject(new Error('Ranking worker unavailable'));
        pendingRankings.clear();
      });
      rankingWorker.postMessage({ catalog });
    }
    return new Promise((resolve, reject) => {
      const id = ++rankingSequence;
      rankingWorker.postMessage({ id, options });
      pendingRankings.set(id, { resolve, reject });
    }).catch(() => model.rank(options));
  } catch {
    return Promise.resolve().then(() => model.rank(options));
  }
}

function control(ctx, key, label, options, value, onChange) {
  const title = ctx.t(label);
  const input = el('select', { 'data-strength-select': key, 'aria-label': title, onchange: event => onChange(event.target.value) },
    options.map(option => el('option', { value: option.id }, ctx.t(option.name))));
  input.value = value;
  return el('label', { class: 'strength-control' }, el('span', {}, title), input);
}

function details(title, content, attrs = {}) {
  return el('details', { class: 'strength-disclosure', ...attrs }, el('summary', {}, title), content);
}

function displayValue(value, ctx, number) {
  if (value == null || value === '') return '—';
  if (typeof value === 'number') return Number.isFinite(value) ? number.format(value) : '—';
  if (typeof value === 'boolean') return ctx.t(value ? '是' : '否');
  if (Array.isArray(value)) return value.map(item => displayValue(item, ctx, number)).join(' · ');
  if (typeof value === 'object') return Object.entries(value)
    .map(([key, item]) => `${ctx.t(key)} ${displayValue(item, ctx, number)}`).join(' · ');
  return ctx.t(String(value));
}

function showFacts(ctx, rows, number) {
  return el('dl', { class: 'strength-facts' }, rows.map(({ label, value, formula }) =>
    el('div', {}, el('dt', {}, ctx.t(label)), el('dd', {}, displayValue(value, ctx, number),
      formula && el('small', {}, ctx.t(formula))))));
}

function sourceLinks(ctx, sources) {
  return sources.flatMap(source => {
    let link;
    try { link = new URL(source.url); } catch { return []; }
    if (link.protocol !== 'https:' || link.hostname !== 'ro.hans-webgametw.com') return [];
    return [el('a', { href: link.href, target: '_blank', rel: 'noopener noreferrer' }, ctx.t(source.label ?? source.name))];
  });
}

export async function mountStrength(root, ctx, detail) {
  const { model, catalog } = await loadStrength();
  if (!root.isConnected) return;
  const { t } = ctx;
  const isProfile = detail === 'stats' || detail.startsWith('stats/');
  const requested = detail.startsWith('stats/') ? detail.slice(6) : selection.job;
  if (model.jobs.some(job => job.id === requested)) selection.job = requested;
  else if (!model.jobs.some(job => job.id === selection.job)) selection.job = model.jobs[0]?.id ?? '';
  if (!model.metrics.some(metric => metric.id === selection.metric)) selection.metric = 'overall';
  for (const pin of selection.pins) if (!model.jobs.some(job => job.id === pin)) selection.pins.delete(pin);
  saveSelection();
  const number = new Intl.NumberFormat(ctx.lang, { maximumFractionDigits: 4 });
  const scoreNumber = new Intl.NumberFormat(ctx.lang, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const label = id => model.metrics.find(metric => metric.id === id)?.name ?? id;
  const overall = { id: 'overall', name: '全部玩法' };
  const side = el('nav', { class: 'panel strength-nav', 'aria-label': t('職業強度導覽') },
    [
      ['ranking', '排行榜', 'chart', ''],
      ['stats', '角色數值', 'book', selection.job ? `stats/${selection.job}` : 'stats'],
    ].map(([key, title, icon, target]) => el('a', {
      href: ctx.href('strength', target), 'data-strength-view': key,
      'aria-current': (key === 'stats') === isProfile ? 'page' : null,
    }, ctx.icon(icon, 18), t(title))));
  const content = el('div', { class: 'strength-content' });
  let rankingVersion = 0;
  let lastRanking;
  root.replaceChildren(
    pageHeading(t('強度排行榜'), t(disclaimer), el('span', { class: 'pill' }, catalog.version)),
    el('div', { class: 'strength-layout' }, side, content),
  );
  if (isProfile) showProfile();
  else showRankings();

  function openProfile(job) {
    ctx.navigate('strength', `stats/${job.id}`);
  }

  async function showRankings(focusKey, focusJob) {
    const revision = ++rankingVersion;
    const modes = [overall, ...model.modes.filter(mode => mode.id !== 'overall')];
    if (!modes.some(mode => mode.id === selection.mode)) selection.mode = 'overall';
    const scenarios = model.scenarios.filter(scenario => scenario.mode === selection.mode);
    const options = selection.mode === 'overall' ? [overall] : scenarios;
    if (!options.some(scenario => scenario.id === selection.scenario)) selection.scenario = options[0]?.id ?? overall.id;
    saveSelection();
    const scenario = options.find(item => item.id === selection.scenario) ?? overall;
    const rankingKey = `${selection.metric}\n${selection.scenario}`;
    const method = model.method ?? {};
    const metricUnit = model.metrics.find(metric => metric.id === selection.metric)?.unit;
    const formatRaw = value => metricUnit === 'percent' ? `${number.format(value * 100)}%` : displayValue(value, ctx, number);
    const set = (key, value) => { selection[key] = value; showRankings(key); };
    const filters = el('div', { class: 'strength-controls' },
      control(ctx, 'metric', '評分維度', model.metrics, selection.metric, value => set('metric', value)),
      control(ctx, 'mode', '玩法類型', modes, selection.mode, value => set('mode', value)),
      control(ctx, 'scenario', '場景／地圖', options, selection.scenario, value => set('scenario', value)));
    const results = el('div', { class: 'strength-results' });
    const head = el('div', { class: 'strength-panel-head' }, el('div', {}, el('h2', {}, t('三轉職業排行')),
      el('p', { class: 'muted' }, `${model.jobs.length} ${t('個職業')} · ${t('畢業配置')}`)));
    content.replaceChildren(el('section', { class: 'panel strength-card' }, head, filters, results));
    if (focusKey && focusKey !== 'pin') content.querySelector(`[data-strength-select="${focusKey}"]`)?.focus({ preventScroll: true });
    let rows = lastRanking?.key === rankingKey ? lastRanking.rows : null;
    if (!rows) {
      results.append(el('p', { class: 'strength-status muted', role: 'status' }, t('正在本機計算畢業配置與分數…')));
      try {
        rows = await findRankings(catalog, model, { metric: selection.metric, scenario: selection.scenario });
      } catch {
        if (revision === rankingVersion && root.isConnected) results.replaceChildren(el('p', { class: 'strength-status', role: 'alert' },
          t('無法計算這組排行。'), ' ', el('button', { type: 'button', onclick: () => showRankings() }, t('重試'))));
        return;
      }
      if (revision !== rankingVersion || !root.isConnected) return;
      lastRanking = { key: rankingKey, rows };
    }
    const peaks = Object.fromEntries(combatFields.map(field => [field, Math.max(0, ...rows.map(row => row.components?.[field] ?? 0))]));
    const componentScore = (row, field) => Number.isFinite(row.components?.[field])
      ? peaks[field] ? 100 * row.components[field] / peaks[field] : 0 : null;
    const headers = ['排名', '三轉職業', '分數 / 100', ...combatFields.map(label), '操作'];
    const table = el('table', { class: 'strength-table', 'aria-label': t('三轉職業強度排行') },
      el('thead', {}, el('tr', {}, headers.map(title => el('th', { scope: 'col' }, t(title))))),
      el('tbody', {}, rows.map(row => {
        const { job, rank, score } = row;
        const hasScore = Number.isFinite(score);
        const pinned = selection.pins.has(job.id);
        const title = t(job.name);
        return el('tr', { 'data-strength-row': job.id, 'data-job': job.id, 'data-score': hasScore ? score : null },
          el('td', { class: 'strength-place' }, rank ?? '—'),
          el('th', { scope: 'row' }, el('button', { type: 'button', class: 'strength-job', onclick: () => openProfile(job) },
            artworkElement('classes', job, { size: 32 }), el('span', {}, title))),
          el('td', {}, el('div', { class: 'strength-score' }, el('strong', {}, hasScore ? scoreNumber.format(score) : '—'),
            hasScore && el('meter', { value: score, min: 0, max: 100, 'aria-label': `${title} ${t('分數')}` })),
            selection.metric !== 'overall' && row.raw != null && el('small', { class: 'muted strength-raw' },
              `${t('原值')} ${formatRaw(row.raw)}`),
            row.eligible === false && el('small', { class: 'strength-raw muted' }, t('低於可查 GS 門檻'))),
          combatFields.map(field => el('td', { class: 'strength-factor' },
            componentScore(row, field) == null ? '—' : scoreNumber.format(componentScore(row, field)))),
          el('td', {}, el('div', { class: 'strength-actions' },
            el('button', { type: 'button', class: 'button', 'data-strength-pin': job.id, 'aria-pressed': pinned,
              'aria-label': `${t(pinned ? '取消對比' : '加入對比')} ${title}`, disabled: !pinned && selection.pins.size >= 3,
              onclick: () => { if (pinned) selection.pins.delete(job.id); else selection.pins.add(job.id); showRankings('pin', job.id); },
            }, t(pinned ? '已選' : '對比')),
            el('button', { type: 'button', class: 'button', 'data-strength-send-bd': job.id, 'aria-label': `${t('帶入 BD')} ${title}`,
              onclick: () => ctx.openExampleBuild(row.build, `${title} · ${t('畢業配置')}`) }, t('帶入 BD')))));
      })));
    const assumptions = Array.isArray(method.notes) ? method.notes : [];
    const scenarioNotes = Array.isArray(scenario.notes) ? scenario.notes : scenario.notes ? [scenario.notes] : [];
    const compare = compareJobs(rows, componentScore);
    const weights = method.weights?.[selection.mode];
    head.append(el('button', { type: 'button', class: 'button strength-math-link',
      onclick: () => {
        const disclosure = results.querySelector('#strength-method');
        disclosure.open = true;
        disclosure.scrollIntoView({ block: 'nearest' });
      },
    }, t('評分怎麼算')));
    results.replaceChildren(...[
      scenarioNotes.length > 0 && el('ul', { class: 'strength-scenario muted' }, scenarioNotes.map(note => el('li', {}, t(note)))),
      compare,
      el('div', { class: 'strength-table-wrap' }, table),
      details(t('評分方法與畢業條件'), el('div', { class: 'strength-detail-body' },
        method.budget && showFacts(ctx, Object.entries(method.budget).map(([key, value]) => ({
          label: budgetLabels[key] ?? key,
          value: key === 'quality' && value === 4 ? '傳說' : key === 'gender' && value === 'm' ? '男性' : value,
        })), number),
        weights && el('p', { class: 'muted' }, `${t('此玩法的綜合權重')} · ${combatFields.map(field =>
          `${t(label(field))} ${number.format(100 * (weights[field] ?? 0))}%`).join(' · ')}`),
        el('p', { class: 'muted' }, t('各欄分數以該欄最高的樣本為 100 分。更換評分維度時，職業可能改用另一套畢業配置。')),
        assumptions.length > 0 && el('ul', {}, assumptions.map(note => el('li', {}, t(note)))),
        el('p', { class: 'muted' }, t(disclaimer)),
        el('div', { class: 'strength-sources' }, sourceLinks(ctx, [catalog.sources?.news, catalog.sources?.main].filter(Boolean)))),
      { id: 'strength-method' }),
    ].filter(Boolean));
    if (focusKey === 'pin') content.querySelector(`[data-strength-pin="${CSS.escape(focusJob)}"]`)?.focus({ preventScroll: true });
  }

  function compareJobs(rows, componentScore) {
    const compared = rows.filter(row => selection.pins.has(row.job.id));
    if (!compared.length) return null;
    return el('section', { class: 'strength-compare', 'data-strength-compare': true, 'aria-label': t('並排比較') },
      el('h3', {}, t('並排比較')),
      el('div', { class: 'strength-compare-grid' }, compared.map(row => {
        const { job, score, gs, panel, validation } = row;
        return el('article', {},
          el('strong', {}, t(job.name)),
          showFacts(ctx, [
            { label: label(selection.metric), value: Number.isFinite(score) ? `${scoreNumber.format(score)} / 100` : '—' },
            ...combatFields.filter(field => field !== selection.metric)
              .map(field => ({ label: label(field), value: componentScore(row, field)?.toFixed(1) })),
            { label: '戰力 GS', value: gs?.points ?? gs }, { label: '生命上限', value: panel?.maxHp },
            { label: '物理攻擊', value: panel?.atk }, { label: '魔法攻擊', value: panel?.matk },
          ], number),
          validation?.issues?.length > 0 && el('small', { class: 'muted' }, displayValue(validation.issues, ctx, number)));
      })));
  }

  function showProfile() {
    const profile = buildClassProfile(catalog, selection.job);
    if (!profile) return;
    const { job, sections, skills, talents } = profile;
    const withUnit = (value, unit) => Number.isFinite(value)
      ? `${number.format(unit === '%' ? 100 * value : value)}${t(unit ?? '')}` : '—';
    const effectRows = skill => [
      { label: '技能類型', value: skill.kind === 'passive' ? '被動' : '主動' },
      { label: '作用方式', value: skill.type }, { label: '技能標記', value: skill.tags?.length ? skill.tags : undefined },
      { label: '適用條件', value: skill.conditions?.length ? skill.conditions : undefined },
      { label: '基礎冷卻（秒）', value: skill.baseCooldown }, { label: '可升等級', value: skill.maxLevel },
      ...Object.entries(skill.modeFactors ?? {}).map(([key, value]) => ({ label: modeFactorLabels[key] ?? key, value })),
      ...(skill.rankForms ?? []).map(form => ({ label: form.label,
        value: form.values?.length === 1 ? withUnit(form.values[0], form.unit)
          : form.values?.map((value, index) => `Lv${index + 1} ${withUnit(value, form.unit)}`), formula: form.formula })),
      ...(skill.upgradeForms ?? []).map(form => ({ label: `${form.label} · ${t('局內升級')}`,
        value: [[t('基礎'), form.base], [t('每級'), form.increment], [t('上限'), form.max]]
          .filter(([, value]) => Number.isFinite(value)).map(([key, value]) => `${key} ${withUnit(value, form.unit)}`).join(' · ') })),
    ].filter(row => row.value != null);
    const talentRows = talent => [
      { label: '天賦上限', value: talent.maxRank }, { label: '前置分支點數', value: talent.rowRequirement },
      { label: '前置天賦', value: talent.requires?.length ? talent.requires.map(id => catalog.talents.find(candidate => candidate.id === id)?.name ?? id) : undefined },
      { label: '互斥路線', value: talent.path }, { label: '取得技能', value: talent.learn },
      { label: '每級素質與屬性', value: talent.stats }, { label: '技能調整', value: talent.modifications },
      { label: '裝備要求', value: talent.weapons },
    ].filter(row => row.value != null);
    const list = (rows, type, extract) => {
      const records = rows.map(row => details(el('span', { class: 'strength-record-title' },
        artworkElement(type, row, { size: 26 }), t(row.name),
        row.originClassId && el('small', { class: 'muted' }, t(catalog.classes.find(entry => entry.id === row.originClassId)?.name ?? row.originClassId))),
      showFacts(ctx, extract(row), number)));
      const prompt = t(type === 'skills' ? '搜尋技能名稱或 ID' : '搜尋天賦名稱或 ID');
      return el('div', { class: 'strength-profile-list' }, el('input', {
        type: 'search', class: 'strength-record-search', placeholder: prompt, 'aria-label': prompt,
        oninput: ({ target }) => {
          const pattern = target.value.trim().toLocaleLowerCase();
          records.forEach((record, index) => { record.hidden = !`${rows[index].id} ${rows[index].name} ${t(rows[index].name)}`.toLocaleLowerCase().includes(pattern); });
        },
      }), records);
    };
    const profileSections = [0, 1].map(parity => el('div', { class: 'strength-profile-col' }, sections
      .filter((_, index) => index % 2 === parity).map(section =>
        el('section', {}, el('h3', {}, t(section.title)), showFacts(ctx, section.rows, number)))));
    content.replaceChildren(el('section', { class: 'panel strength-card' },
      el('div', { class: 'strength-panel-head' },
        el('div', {}, el('h2', {}, t('角色數值')), el('p', { class: 'muted' }, t('查閱目前版本三轉職業的公開數值、係數與適用條件。'))),
        control(ctx, 'job', '選擇三轉職業', model.jobs, job.id, id => ctx.navigate('strength', `stats/${id}`))),
      el('div', { class: 'strength-profile-title' }, artworkElement('classes', job, { size: 46 }), el('h3', {}, t(job.name))),
      el('div', { class: 'strength-profile-sections' }, profileSections),
      details(`${t('技能數值與公式')} · ${skills.length}`, list(skills, 'skills', effectRows), { 'data-strength-section': 'skills' }),
      details(`${t('天賦與前置條件')} · ${talents.length}`, list(talents, 'talents', talentRows), { 'data-strength-section': 'talents' }),
      el('div', { class: 'strength-profile-footer' }, profile.gaps?.length > 0 && el('ul', { class: 'muted' },
        profile.gaps.map(gap => el('li', {}, t(gap)))),
      el('div', { class: 'strength-sources' }, sourceLinks(ctx, profile.sources ?? [])))));
  }
}
