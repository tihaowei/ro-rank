import { paintArtwork } from '../artwork.js';
import { BASE_STATS, GEAR_SLOTS, VERSION, cardDetails, classDetails, itemDetails, talentLinks } from './bd-rules.js';

export const EXPORT_SIZE = Object.freeze([1800, 2400]);

export async function exportBuildPNG({ build, derived, baseline, index, t, metrics, labels, number, gearScore }) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = EXPORT_SIZE;
  const gfx = canvas.getContext('2d');
  if (!gfx) throw new Error('Canvas unavailable');
  const colors = { text: '#142a47', muted: '#526780', line: '#ccd9e8', pale: '#eef4fb', blue: '#255c9b', white: '#fff' };

  function text(value, x, y, { size = 26, minSize = size, bold = false, color = colors.text, width = Infinity } = {}) {
    gfx.fillStyle = color;
    const original = String(value ?? '');
    const font = amount => `${bold ? '650' : '400'} ${amount}px "Microsoft JhengHei", "Noto Sans CJK TC", sans-serif`;
    gfx.font = font(size);
    while (size > minSize && gfx.measureText(original).width > width) { size--; gfx.font = font(size); }
    const chars = Array.from(original);
    let label = original;
    while (label && gfx.measureText(label).width > width) {
      chars.pop();
      label = chars.length ? chars.join('') + '…' : '';
    }
    gfx.fillText(label, x, y);
  }

  function box(x, y, width, height, fill = colors.white, border = colors.line) {
    gfx.beginPath();
    gfx.roundRect(x, y, width, height, 14);
    gfx.fillStyle = fill;
    gfx.fill();
    if (border) { gfx.strokeStyle = border; gfx.lineWidth = 2; gfx.stroke(); }
  }

  function line(x, y, x2, y2, color = colors.line) {
    gfx.beginPath();
    gfx.moveTo(x, y);
    gfx.lineTo(x2, y2);
    gfx.strokeStyle = color;
    gfx.lineWidth = 2;
    gfx.stroke();
  }

  function glyph(kind, row, x, y, size, label) {
    box(x, y, size, size, colors.pale, null);
    if (!paintArtwork(gfx, kind, row, x, y, size, size)) {
      text(label, x + 9, y + size * .67, { size: size * .48, color: colors.blue, bold: true });
    }
  }

  gfx.fillStyle = '#f0f5fb';
  gfx.fillRect(0, 0, canvas.width, canvas.height);
  gfx.fillStyle = '#b9d0ee';
  gfx.fillRect(0, 0, canvas.width, 12);
  text(t('ROHANS 萬能瀏覽器／BD 模擬器', 'ROHANS 万能浏览器／BD 模拟器'), 62, 73, { size: 27, bold: true, color: colors.blue });
  const job = classDetails(build.job, index);
  glyph('classes', job, 64, 108, 87, job.name?.slice(0, 1) ?? '◇');
  text(build.name || job.name, 173, 153, { size: 64, bold: true, width: 1550 });
  text(`${job.name}  ·  Base Lv ${build.level}  ·  Job Lv ${build.jobLevel}  ·  ${t('轉生', '转生')} ${build.rebirth}  ·  ${VERSION}`, 173, 204,
    { size: 29, color: colors.muted, width: 1520 });
  if (gearScore) {
    const title = gearScore.status === 'partial' ? t('已核對的 GS 小計', '已核对的 GS 小计') :
      gearScore.status === 'original' ? t('目前配裝 GS', '当前配装 GS') : t('目前配裝 GS 試算', '当前配装 GS 试算');
    const score = [`${title} ${number(gearScore.points)}`,
      gearScore.original && `${t('遊戲快照 GS', '游戏快照 GS')} ${number(gearScore.original.value)}`,
      gearScore.source].filter(Boolean).join(' · ');
    text(score, 173, 238, { size: 23, minSize: 18, color: colors.blue, width: build.pet ? 920 : 1520 });
  }
  if (build.pet) {
    const pet = index.pets.get(build.pet.id) ?? { id: build.pet.id };
    paintArtwork(gfx, 'pets', pet, 1117, 217, 24, 24);
    const choice = [t(pet.name ?? pet.id), build.pet.lap && `${t('周目')} ${build.pet.lap}`,
      build.pet.intimacy != null && `${t('親密度', '亲密度')} ${number(build.pet.intimacy)}`,
      build.pet.acc && t('已配飾品', '已配饰品')].filter(Boolean).join(' · ');
    text(choice, 1151, 238, { size: 23, minSize: 18, color: colors.muted, width: 585 });
  }

  text(t('素質與天賦', '素质与天赋'), 64, 269, { size: 36, bold: true });
  BASE_STATS.forEach((key, i) => {
    const x = 64 + i * 282;
    box(x, 293, 263, 92);
    paintArtwork(gfx, 'stats', { id: key }, x + 16, 309, 29, 29);
    text(key.toUpperCase(), x + 54, 332, { size: 23, bold: true, color: colors.muted });
    text(`${number(derived.stats[key])}`, x + 125, 334, { size: 31, bold: true });
    text(`${t('分配', '分配')} ${build.stats[key]}  ·  ${t('附加', '附加')} ${number(derived.stats[key] - build.stats[key])}`, x + 16, 366,
      { size: 20, color: colors.muted });
  });

  const groups = new Map();
  const jobs = new Set([build.job]);
  for (const [id, rank] of Object.entries(build.talents)) {
    if (rank > 0 && index.talents.has(id)) jobs.add(index.talents.get(id).classId);
  }
  for (const talent of index.talents.values()) {
    if (!jobs.has(talent.classId)) continue;
    const key = `${talent.classId}.${talent.branch}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(talent);
  }
  const branches = [...groups.values()];
  if (!branches.length) {
    box(64, 409, 1672, 700);
    text(t('目前沒有可用的天賦資料', '目前没有可用的天赋数据'), 92, 479, { size: 30, color: colors.muted });
  } else {
    const columns = Math.min(3, branches.length);
    const rows = Math.ceil(branches.length / columns);
    const branchWidth = Math.floor((1672 - (columns - 1) * 14) / columns);
    const branchHeight = Math.floor((700 - (rows - 1) * 14) / rows);
    branches.forEach((nodes, i) => {
      const x = 64 + i % columns * (branchWidth + 14);
      const y = 409 + Math.floor(i / columns) * (branchHeight + 14);
      const leaf = nodes[0];
      const classInfo = classDetails(leaf.classId, index);
      const branch = classInfo.branches?.[leaf.branch];
      const caption = `${classInfo.name} · ${branch?.name ?? t('天賦分支', '天赋分支')}`;
      box(x, y, branchWidth, branchHeight);
      text(caption, x + 13, y + 30, { size: 25, bold: true, width: branchWidth - 26 });
      const distinctRows = [...new Set(nodes.map(node => node.row))].sort((a, b) => a - b);
      const colCount = Math.max(4, Math.ceil(Math.max(...nodes.map(node => node.col))) + 1);
      const rowHeight = Math.min(65, (branchHeight - 49) / distinctRows.length);
      const colWidth = (branchWidth - 24) / colCount;
      const point = node => [x + 12 + node.col * colWidth, y + 43 + distinctRows.indexOf(node.row) * rowHeight];
      const lookup = new Map(nodes.map(node => [String(node.id), node]));
      for (const node of nodes) for (const parentId of talentLinks(node)) {
        const parent = lookup.get(parentId);
        if (!parent) continue;
        const [ax, ay] = point(parent), [bx, by] = point(node);
        line(ax + colWidth * .45, ay + rowHeight * .60, ax + colWidth * .45, by + 1, '#86a9d4');
        line(ax + colWidth * .45, by + 1, bx + colWidth * .45, by + 1, '#86a9d4');
      }
      for (const node of nodes) {
        const [lx, ly] = point(node);
        const nodeHeight = Math.min(55, rowHeight - 3);
        const rank = build.talents[node.id] ?? 0;
        box(lx, ly, colWidth - 7, nodeHeight, rank ? '#dceafc' : colors.pale, rank ? colors.blue : colors.line);
        const iconSize = Math.min(34, nodeHeight - 4, colWidth * .29);
        const hasArtwork = paintArtwork(gfx, 'talents', node, lx + 3, ly + (nodeHeight - iconSize) / 2, iconSize, iconSize);
        const nameInset = hasArtwork ? iconSize + 7 : 5;
        if (nodeHeight < 30) {
          const size = Math.max(8, Math.min(15, nodeHeight - 3));
          const baseline = ly + Math.min(nodeHeight - 1, size + 2);
          text(t(node.name), lx + nameInset, baseline, { size, minSize: 8, width: colWidth - 40 - nameInset });
          text(`${rank}/${node.maxRank}`, lx + colWidth - 37, baseline, { size, color: rank ? colors.blue : colors.muted, bold: !!rank });
        } else {
          const size = Math.min(19, (nodeHeight - 5) / 2);
          text(t(node.name), lx + nameInset, ly + size + 2, { size, minSize: 10, width: colWidth - 13 - nameInset });
          text(`${rank}/${node.maxRank}`, lx + nameInset, ly + size * 2 + 2, { size, color: rank ? colors.blue : colors.muted, bold: !!rank });
        }
      }
    });
  }

  text(t('裝備與卡片', '装备与卡片'), 64, 1158, { size: 36, bold: true });
  GEAR_SLOTS.forEach((slot, i) => {
    const x = 64 + i % 2 * 844, y = 1180 + Math.floor(i / 2) * 130;
    const gear = build.equipment[slot];
    const item = gear ? itemDetails(gear.id, index) : null;
    box(x, y, 824, 122);
    const kind = gear ? 'equipment' : 'slots';
    const row = gear ? { ...item, id: gear.id, slot } : { id: slot, slot, name: labels[slot] };
    glyph(kind, row, x + 13, y + 13, 66, labels[slot]?.slice(0, 1) ?? '◇');
    const refinement = gear?.refine ? `+${gear.refine} ` : '';
    const title = item ? `${refinement}${t(item.name)}${gear.star ? ` ★${gear.star}` : ''}` : gear ? `#${gear.id}` : t('空欄位', '空栏位');
    const qualifier = gear?.tier ? ` · T${gear.tier}` : '';
    text(`${labels[slot]}${qualifier}`, x + 96, y + 29, { size: 18, color: colors.muted });
    text(title, x + 96, y + 56, { size: 27, minSize: 18, bold: true, width: 710 });
    const cards = (gear?.cards ?? []).filter(Boolean).map(id => cardDetails(id, index) ?? { id });
    cards.forEach((card, position) => {
      const left = x + 96 + position % 3 * 235;
      const top = y + 64 + Math.floor(position / 3) * 19;
      paintArtwork(gfx, 'cards', card, left, top, 16, 16);
      text(card.name ?? t('卡片名稱待核對', '卡片名称待核对'), left + 21, top + 15, { size: 18, minSize: 13, color: colors.muted, width: 204 });
    });
    const affixes = [...(gear?.affixes ?? []), gear?.engraving, gear?.difficultyAffix].filter(Boolean).map(entry => {
      const flat = BASE_STATS.includes(entry.stat) || ['hp', 'armor', 'regen'].includes(entry.stat);
      return `${entry.skill ? t(index.skills.get(entry.skill)?.name ?? entry.skill) : entry.stat.toUpperCase()} ${entry.value > 0 ? '+' : ''}${number(entry.value, flat ? undefined : 'percent')}`;
    });
    if (affixes.length) text(affixes.join(' · '), x + 96, y + 116, { size: 17, minSize: 13, color: colors.muted, width: 710 });
  });

  text(t('最終屬性', '最终属性'), 64, 1870, { size: 36, bold: true });
  metrics.forEach(({ key, label, format }, i) => {
    const x = 64 + i % 4 * 422, y = 1895 + Math.floor(i / 4) * 66;
    const value = derived.stats[key];
    const reference = baseline.stats[key];
    const delta = value != null && reference != null ? value - reference : null;
    box(x, y, 404, 58);
    text(label, x + 14, y + 22, { size: 19, color: colors.muted });
    text(number(value, format), x + 14, y + 47, { size: 24, bold: true });
    if (delta != null) text(`${delta > 0 ? '+' : ''}${number(delta, format)}`, x + 216, y + 47, { size: 21, color: colors.blue });
  });

  line(64, 2297, 1736, 2297);
  const note = derived.sourceGaps.length
    ? t('部分效果待核對。圖中數值為已確認規則的試算。', '部分效果待核对。图中数值为已确认规则的试算。')
    : t('數值依已核對的遊戲規則自行試算。', '数值依已核对的游戏规则自行试算。');
  text(note, 64, 2335, { size: 24, color: colors.muted });
  text(t('圖標：Lorc、Delapouite · Game-icons.net · CC BY 3.0（配色調整）', '图标：Lorc、Delapouite · Game-icons.net · CC BY 3.0（配色调整）'),
    64, 2370, { size: 20, color: colors.muted });
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG encoding failed');
  return blob;
}
