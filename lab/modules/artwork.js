import { tiles, atlasWidth, atlasHeight, tileSize } from './data/artwork-atlas.js';

const atlasUrl = new URL('../assets/game-icons/atlas.webp', import.meta.url).href;
let atlas;
let objectUrl;
let loading;
const named = [
  [/天使|angel|白翼|羽翼/, 'angel-wings', 'gold'], [/光環|光环|halo/, 'sunbeams', 'gold'],
  [/惡魔髮|恶魔发|惡魔帽|小惡魔|devil|demon/, 'imp', 'ruby'], [/亡者髮|亡者发|骷髏髮|骷髅发|骷髏|骷髅|skeleton|skull/, 'skull-crack', 'pearl'],
  [/麋鹿|鹿鼻|馴鹿|驯鹿|reindeer|rudolph/, 'snout', 'ruby'], [/南瓜|pumpkin/, 'mine-explosion', 'gold'],
  [/后冠|皇后|后冠|王冠|皇冠|crown/, 'crown', 'gold'], [/黃金帽|黄金帽|黃金冠|golden|goldhead/, 'tiara', 'gold'],
  [/兔|rabbit|lunatic/, 'rabbit', 'pearl'], [/貓|猫|cat\b|kitty/, 'beast-eye', 'violet'], [/波利|波力|poring|drops|slime|泡泡|史萊姆|史莱姆/, 'slime', 'ruby'],
  [/骨頭頭盔|骨头头盔|bone helm/, 'skull-shield', 'pearl'], [/獸人頭盔|兽人头盔|orc helm/, 'viking-helmet', 'jade'],
  [/獸人|兽人|ork|\borc/, 'minotaur', 'jade'], [/山羊|牛角|卡浩|牛冠|羊角|goat|kaho|horn/, 'horned-helm', 'sand'],
  [/蘋果|苹果|apple/, 'targeted', 'jade'], [/神聖之帽|神圣之帽|biretta|聖帽|圣帽/, 'holy-symbol', 'gold'],
  [/魔法帽|魔導帽|魔导帽|巫師帽|巫师帽|學士帽|学士帽|wizard hat|mage hat|graduat/, 'magic-hat', 'violet'],
  [/草帽|涼帽|凉帽|斗笠|straw hat/, 'straw', 'sand'], [/太陽眼鏡|太阳眼镜|小眼鏡|小眼镜|眼鏡|眼镜|glasses|goggle/, 'sunglasses', 'aqua'],
  [/口罩|面具|面罩|mask|圍巾|围巾|scarf/, 'ninja-mask', 'violet'], [/海盜|海盗|頭巾|头巾|髮帶|发带|pirate|bandana/, 'bandana', 'ruby'],
  [/精靈耳|精灵耳|耳環|耳环|耳飾|耳饰|earring|elf ear/, 'feather', 'aqua'], [/髮箍|发箍|髮圈|发圈|髮飾|发饰|髮夾|发夹|hairband|ribbon/, 'tiara', 'violet'],
  [/蛙|蜥蜴|龜|龟|turtle|frog/, 'turtle', 'jade'], [/龍|龙|dragon|wyvern|drake/, 'dragon-head', 'ruby'],
  [/鯊|鲨|shark/, 'shark-jaws', 'aqua'], [/海星|海馬|海马|水母|人魚|人鱼|魚|鱼|mermaid|fish|marina/, 'fish-monster', 'aqua'],
  [/章魚|章鱼|octopus|tentacle|觸手|触手/, 'tentacle-strike', 'violet'], [/蝙蝠|bat\b/, 'bat', 'violet'],
  [/蜘蛛|蚊|蒼蠅|苍蝇|蠅|蝇|蛛|fly\b|spider/, 'spider-web', 'aqua'], [/蟲|虫|毛虫|worm|fabre|hornet|insect/, 'worm-mouth', 'jade'],
  [/蛾|蜂|甲蟲|甲虫|scarab|bee|beetle/, 'scarab-beetle', 'gold'], [/蝴蝶|蝶|butterfly/, 'butterfly', 'aqua'],
  [/雞|鸡|啄|鳥|鸟|picky|bird|chicken/, 'chicken', 'gold'], [/狼|狗|鬣|獵犬|猎犬|wolf|hound/, 'wolf-head', 'steel'],
  [/花|菇|蘑|蘚|藓|草精|mushroom|spore|flower/, 'mushroom', 'jade'], [/天馬|天马|馬|马|horse|unicorn/, 'unicorn', 'aqua'],
  [/藍色藥水|蓝色药水|blue potion/, 'potion-ball', 'aqua'], [/綠色藥水|绿色药水|green potion/, 'potion-ball', 'jade'],
  [/藥水|药水|藥瓶|药瓶|藥劑|药剂|potion|elixir/, 'potion-ball', 'ruby'], [/毒|poison|venom/, 'poison-bottle', 'jade'],
  [/精煉|精炼|濃縮|浓缩|神之金屬|神之金属|refin|orid|elun|礦石|矿石|ore\b/, 'stone-pile', 'steel'],
  [/寶石|宝石|水晶|crystal|翡翠|gem|鑽石|钻石/, 'gems', 'aqua'], [/金屬|金属|合金|metal|alloy/, 'crystal-bars', 'steel'],
  [/勳章|勋章|徽章|medal|badge/, 'medal', 'gold'], [/貨幣|货币|點數|点数|卡普拉|金幣|金币|zeny|coin|token|currency/, 'coins', 'gold'],
];

const action = [
  [/凍|冻|寒冰|霜|冰|ice|frost|freez|cold/, 'ice-bolt', 'aqua'],
  [/燃|炎|焰|火|爆破|怒爆|fire|flame|burn|tempere|meteor/, 'fire-breath', 'ruby'],
  [/雷|閃電|闪电|電擊|电击|spark|thunder|lightning|shock/, 'lightning-arc', 'gold'],
  [/藥|药|恢復|恢复|治癒|治愈|治療|治疗|補血|补血|急救|heal|recover|first.aid|regen/, 'first-aid-kit', 'jade'],
  [/護甲|护甲|護盾|护盾|盾|防禦|防御|格擋|格挡|防護|防护|堅|坚|壁|shield|guard|armor|defen|parry|block|tough|fortif/, 'shield-reflect', 'steel'],
  [/屠龍|屠龙|龍|龙|dragon/, 'dragon-breath', 'ruby'], [/毒|灑毒|洒毒|poison|venom/, 'poison-gas', 'jade'],
  [/聖|圣|神佑|祈|祝福|holy|bless|prayer|divine|sanct|angel/, 'holy-symbol', 'gold'],
  [/詛咒|诅咒|靈魂|灵魂|死神|亡魂|curse|soul|reaper|undead|doom|shadow/, 'triple-skulls', 'violet'],
  [/出血|吸血|血|撕裂|blood|bleed|leech|lacer|deep.?cut/, 'dripping-blade', 'ruby'],
  [/水|海浪|潮|water|aqua|tide|splash/, 'water-bolt', 'aqua'], [/風|风|旋|暴風|暴风|wind|gale|cyclone|tornado|whirl/, 'tornado', 'jade'],
  [/地震|石化|崩|岩|quake|petrif|rock|earth|smash/, 'mine-explosion', 'sand'],
  [/專注|专注|狙|準|准|精準|精准|弱點|弱点|aim|fatal.?blow|precision|accuracy|target|sniper/, 'archery-target', 'aqua'],
  [/箭|弓|射|arrow|archery|archer|bow|shot/, 'winged-arrow', 'jade'],
  [/呼喊|恐懼|恐惧|嚇|吓|咆哮|吶喊|呐喊|指揮|指挥|挑釁|挑衅|shout|roar|provoke|command|taunt|intimid/, 'wolf-head', 'ruby'],
  [/翻滾|翻滚|衝|冲|速|跳|閃避|闪避|移動|移动|舞步|speed|rush|slide|evasion|dodge|dash|charge|jump|quick/, 'wingfoot', 'aqua'],
  [/幸運|幸运|機率|机率|抽|擲|掷|掉寶|掉宝|luck|chance|roll|lottery/, 'rolling-dices', 'gold'],
  [/修練|修练|熟練|熟练|mastery|training|proficiency|study|learn/, 'book-aura', 'steel'],
  [/雙手劍|双手剑|two.?hand(ed)?|greatsword|巨人殺|巨人杀/, 'two-handed-sword', 'steel'],
  [/單手劍|单手剑|長劍|长剑|one.?hand(ed)?|broadsword/, 'broadsword', 'steel'],
  [/匕首|短劍|短剑|刺|dagger|stab|pierce|Thrust/, 'knife-thrust', 'ruby'],
  [/劍|剑|斬|斩|刀|刃|狂擊|狂击|切|sword|slash|blade|bash|rend|cut|saber/, 'sword-slice', 'steel'],
  [/槍|枪|火炮|槍手|枪手|gun|rifle|bullet|shotgun|pistol/, 'silver-bullet', 'sand'],
  [/拳|擊退|击退|爆氣|爆气|力量|暴走|阿修羅|阿修罗|fist|punch|knock|power|berserk|strength|feroc/, 'fist', 'ruby'],
  [/召喚|召唤|咒語|咒语|術|术|魔|魔法|mind|magic|spell|summon|psychic|sorcer|element/, 'magic-swirl', 'violet'],
  [/生命|體力|体力|耐力|體質|体质|health|life|stamina|vital|enduran/, 'heart-bottle', 'jade'],
  [/抵抗|脫|脱|鐵|铁|抗性|resist|stead|iron|persistence/, 'checked-shield', 'steel'],
  [/陷阱|時間|时间|冷卻|冷却|c[dD]\b|trap|slow|cooldown|time/, 'time-trap', 'violet'],
];

const slots = {
  weapon: ['broadsword', 'steel'], shield: ['checked-shield', 'steel'], offhand: ['checked-shield', 'steel'],
  head: ['viking-helmet', 'sand'], head_top: ['viking-helmet', 'gold'], head_mid: ['sunglasses', 'aqua'], head_low: ['ninja-mask', 'violet'],
  armor: ['breastplate', 'steel'], garment: ['cape', 'ruby'], shoes: ['boots', 'sand'], footwear: ['boots', 'sand'],
  acc: ['ring', 'gold'], accessory: ['ring', 'gold'], acc1: ['ring', 'gold'], acc2: ['gem-necklace', 'violet'], card: ['book-cover', 'violet'],
};

const weapons = {
  dagger: ['knife-thrust', 'ruby'], sword: ['broadsword', 'steel'], twohand_sword: ['two-handed-sword', 'steel'],
  spear: ['trident', 'steel'], twohand_spear: ['halberd', 'steel'], axe: ['magic-axe', 'sand'], twohand_axe: ['broken-axe', 'sand'],
  mace: ['flail', 'gold'], rod: ['wizard-staff', 'violet'], staff: ['wizard-staff', 'violet'], bow: ['bow-arrow', 'jade'],
  knuckle: ['gauntlet', 'ruby'], katar: ['cloak-dagger', 'violet'], book: ['spell-book', 'violet'],
  instrument: ['harp', 'aqua'], whip: ['dripping-blade', 'ruby'], fuuma: ['shuriken', 'steel'], shuriken: ['shuriken', 'steel'],
  pistol: ['silver-bullet', 'sand'], rifle: ['high-shot', 'sand'], shotgun: ['high-shot', 'gold'], gatling: ['silver-bullet', 'steel'], grenade: ['mine-explosion', 'ruby'],
};

const stock = {
  stats: { str: ['strong', 'ruby'], agi: ['wingfoot', 'jade'], vit: ['heart-bottle', 'ruby'], int: ['spell-book', 'violet'], dex: ['archery-target', 'aqua'], luk: ['rolling-dices', 'gold'] },
  sections: {
    home: ['castle', 'steel'], reading: ['treasure-map', 'steel'], wiki: ['open-book', 'jade'], bd: ['sword-clash', 'violet'], tools: ['anvil', 'gold'], adventure: ['treasure-map', 'steel'], bookmarks: ['scroll-unfurled', 'violet'], account: ['hood', 'steel'],
    roles: ['viking-helmet', 'steel'], players: ['three-friends', 'aqua'], character: ['hood', 'steel'], gear: ['breastplate', 'steel'], inventory: ['light-backpack', 'sand'], pets: ['chicken', 'gold'], social: ['three-friends', 'jade'], market: ['cash', 'gold'], auction: ['cash', 'gold'], stalls: ['village', 'sand'], 'own-market': ['two-coins', 'gold'], 'card-trades': ['book-cover', 'aqua'], rank: ['podium', 'gold'], 'gear-rank': ['sword-clash', 'ruby'], 'guild-rank': ['trophy', 'gold'], 'tower-rank': ['white-tower', 'violet'],
    expedition: ['treasure-map', 'jade'], raid: ['dungeon-gate', 'violet'], solo: ['mountain-cave', 'sand'], tower: ['white-tower', 'violet'], boss: ['crowned-skull', 'ruby'], battlefield: ['sword-clash', 'ruby'], arena: ['sword-brandish', 'ruby'], 'guild-war': ['castle', 'steel'], activity: ['campfire', 'gold'],
    records: ['scroll-unfurled', 'sand'], earning: ['coins', 'gold'], drop: ['treasure', 'gold'], mail: ['scroll-unfurled', 'aqua'], transactions: ['two-coins', 'gold'], medals: ['medal', 'gold'], bonuses: ['laurels', 'jade'], festival: ['rolling-dices', 'ruby'], recycle: ['gears', 'steel'], announcement: ['scroll-unfurled', 'steel'],
    refine: ['anvil', 'sand'], materials: ['crystal-bars', 'aqua'], trade: ['coins', 'gold'], daily: ['sunbeams', 'gold'], weekly: ['hourglass', 'violet'], custom: ['scroll-unfurled', 'aqua'],
  },
  classes: {
    swordsman: ['broadsword', 'steel'], knight: ['winged-sword', 'steel'], crusader: ['holy-symbol', 'gold'], lord_knight: ['two-handed-sword', 'ruby'], paladin: ['checked-shield', 'gold'], rune_knight: ['dragon-head', 'ruby'], royal_guard: ['shield-reflect', 'gold'],
    mage: ['magic-hat', 'violet'], wizard: ['wizard-staff', 'violet'], sage: ['spell-book', 'aqua'], high_wizard: ['burning-meteor', 'ruby'], professor: ['book-aura', 'violet'], warlock: ['vortex', 'violet'], sorcerer: ['crystal-ball', 'aqua'],
    archer: ['bow-arrow', 'jade'], hunter: ['archery-target', 'jade'], bard: ['harp', 'aqua'], dancer: ['feather', 'ruby'], sniper: ['high-shot', 'steel'], clown: ['juggler', 'violet'], gypsy: ['sunbeams', 'ruby'], ranger: ['quiver', 'jade'], minstrel: ['harp', 'gold'], wanderer: ['wind-slap', 'aqua'],
    acolyte: ['first-aid-kit', 'gold'], priest: ['holy-symbol', 'gold'], monk: ['fist', 'ruby'], high_priest: ['holy-grail', 'gold'], champion: ['gauntlet', 'ruby'], arch_bishop: ['angel-wings', 'gold'], archbishop: ['angel-wings', 'gold'], sura: ['armor-punch', 'ruby'],
    thief: ['cloak-dagger', 'violet'], assassin: ['knife-thrust', 'violet'], rogue: ['ninja-mask', 'aqua'], assassin_cross: ['poison-bottle', 'jade'], stalker: ['hood', 'violet'], guillotine_cross: ['dripping-blade', 'ruby'], shadow_chaser: ['triple-skulls', 'violet'],
    merchant: ['cash', 'gold'], blacksmith: ['anvil', 'steel'], alchemist: ['potion-ball', 'jade'], whitesmith: ['hammer-drop', 'steel'], creator: ['round-bottom-flask', 'violet'], mechanic: ['gears', 'steel'], genetic: ['tree-growth', 'jade'],
    taekwon: ['wingfoot', 'steel'], star_gladiator: ['round-star', 'gold'], soul_linker: ['magic-palm', 'aqua'], ninja: ['shuriken', 'steel'], gunslinger: ['silver-bullet', 'sand'], novice: ['light-backpack', 'sand'], super_novice: ['backup', 'gold'],
  },
  skills: {
    bash: ['sword-wound', 'steel'], sword_dance: ['sword-clash', 'steel'],
    shield_bash: ['shield-bash', 'steel'], magnum: ['fire-breath', 'ruby'],
    firebolt: ['burning-meteor', 'ruby'], firewall: ['wall-light', 'ruby'], fire_wall: ['wall-light', 'ruby'],
    coldbolt: ['ice-bolt', 'aqua'], frost_diver: ['snowflake-2', 'aqua'],
    lightning: ['lightning-arc', 'gold'], thunderstorm: ['lightning-arc', 'violet'],
    napalm: ['magic-palm', 'violet'], soul_strike: ['holy-symbol', 'gold'],
    double_strafe: ['winged-arrow', 'jade'], stone_curse: ['stone-pile', 'violet'],
    provoke: ['wolf-head', 'ruby'], demoralizing_shout: ['wolf-head', 'violet'],
  },
  dungeons: { r1: ['minotaur', 'jade'], r2: ['tentacle-strike', 'aqua'], r3: ['factory', 'ruby'], r4: ['dragon-head', 'ruby'], r5: ['forest-camp', 'jade'], r6: ['tower', 'violet'], r7: ['dungeon-gate', 'steel'], r8: ['vortex', 'violet'] },
  stages: { prontera: ['castle', 'jade'], sewer: ['water-splash', 'aqua'], sunken: ['anchor', 'aqua'], byalan: ['fish-monster', 'aqua'], payon: ['pine-tree', 'jade'] },
  mechanics: { laps: ['hourglass', 'violet'], 'solo-trial': ['mountain-cave', 'sand'], raids: ['dungeon-gate', 'steel'], loot: ['treasure', 'gold'], 'card-fusion': ['book-cover', 'violet'] },
};

const place = [
  [/地下|洞|礦|矿|隧|cave|tunnel|mines|dun/, 'mountain-cave', 'sand'],
  [/森林|樹|树|森|原野|forest|jungle|woods|thicket|field/, 'pine-tree', 'jade'],
  [/海|水|輪|轮|島|岛|sea|ocean|isle|island|bay|lake|ship/, 'anchor', 'aqua'],
  [/塔|tower/, 'white-tower', 'violet'], [/沙|荒|山|desert|mountain|peak/, 'mountains', 'sand'],
  [/工廠|工厂|研究所|實驗|实验|lab|factory/, 'factory', 'steel'], [/村|鎮|镇|village|town/, 'village', 'jade'],
  [/城|堡|殿|castle|keep|fort|palace/, 'castle', 'steel'], [/門|门|寺|gate|temple/, 'gate', 'gold'],
];

const variants = {
  skills: [['magic-palm', 'violet'], ['sword-wound', 'ruby'], ['round-star', 'gold'], ['magic-swirl', 'aqua'], ['book-aura', 'steel']],
  talents: [['magic-palm', 'violet'], ['awareness', 'aqua'], ['sword-tie', 'steel'], ['round-star', 'gold'], ['laurels', 'jade']],
  equipment: [['armor-upgrade', 'steel'], ['sword-tie', 'gold']], cards: [['book-cover', 'violet'], ['scroll-unfurled', 'aqua'], ['beast-eye', 'gold']],
  monsters: [['evil-minion', 'violet'], ['beast-eye', 'ruby'], ['skull-crossed-bones', 'steel'], ['food-chain', 'jade']], pets: [['chicken', 'gold'], ['unicorn', 'violet'], ['rabbit', 'sand']],
  stages: [['treasure-map', 'jade'], ['path-tile', 'sand'], ['gate', 'steel']], dungeons: [['dungeon-gate', 'violet'], ['cave-entrance', 'sand']],
  classes: [['viking-helmet', 'steel']], sets: [['armor-upgrade', 'steel'], ['cape', 'ruby'], ['scale-mail', 'jade'], ['gem-necklace', 'violet']], mechanics: [['gears', 'steel'], ['scroll-unfurled', 'aqua']],
  slots: [['breastplate', 'steel']], sections: [['scroll-unfurled', 'steel']], materials: [['stone-pile', 'sand']], currency: [['two-coins', 'gold']], loot: [['treasure', 'gold']],
};

const nameMatch = (choices, text) => choices.find(([test]) => test.test(text))?.slice(1);
const mapped = (table, key) => Object.hasOwn(table, key) ? table[key] : undefined;

function normalized(value) {
  return String(value ?? '').toLowerCase().replace(/[-\s]+/g, '_');
}

function variant(group, value) {
  const choices = mapped(variants, group) ?? variants.sections;
  let seed = 0;
  for (const symbol of String(value ?? '')) seed = ((seed * 31) + symbol.codePointAt(0)) >>> 0;
  return choices[seed % choices.length];
}

function itemSlot(row) {
  const slot = normalized(row.slot ?? row.part ?? row.kind ?? row.type);
  if (mapped(slots, slot)) return slot;
  if (/上段|頭上|头上/.test(slot)) return 'head_top';
  if (/中段|頭中|头中/.test(slot)) return 'head_mid';
  if (/下段|頭下|头下/.test(slot)) return 'head_low';
  if (/頭盔|头盔|頭飾|头饰/.test(slot)) return 'head';
  if (/副手|盾/.test(slot)) return 'shield';
  if (/披肩|披風|披风/.test(slot)) return 'garment';
  if (/鎧甲|铠甲|衣|防具/.test(slot)) return 'armor';
  if (/鞋|靴/.test(slot)) return 'shoes';
  if (/飾品|饰品/.test(slot)) return 'accessory';
  return /武器/.test(slot) ? 'weapon' : '';
}

function selectArt(kind, row) {
  const key = String(row.id ?? row.key ?? '').toLowerCase();
  const id = normalized(key);
  const text = [row.name, row.nameEn, row.title, row.monsterId, row.startSkillId, row.skillId, row.weaponType, row.stage, row.topic, row.id].filter(value => typeof value === 'string').join(' ').toLowerCase();
  const table = mapped(stock, kind) ?? {};
  const fixed = mapped(table, key) ?? mapped(table, id);
  if (fixed) return fixed;
  if (kind === 'classes') {
    const profession = normalized(row.classId ?? row.job);
    return mapped(stock.classes, profession) ?? nameMatch(action, text) ?? variant(kind, text);
  }
  if (kind === 'slots') return mapped(slots, itemSlot(row) || id) ?? variants.slots[0];
  if (kind === 'stages' || kind === 'dungeons') return nameMatch(place, text) ?? variant(kind, text);
  if (kind === 'skills' || kind === 'talents') {
    const related = normalized(row.skillId ?? row.learn ?? key.split('.').at(-1));
    const tags = Array.isArray(row.tags) ? row.tags.join(' ') : '';
    return mapped(stock.skills, related) ?? nameMatch(action, text) ?? nameMatch(action, tags) ?? nameMatch(named, text) ?? variant(kind, text);
  }
  if (kind === 'equipment') {
    const slot = itemSlot(row);
    const weapon = normalized(row.weaponType);
    return nameMatch(named, text) ?? mapped(weapons, weapon) ?? (slot === 'weapon' ? nameMatch(action, text) : null) ?? mapped(slots, slot) ?? variant(kind, text);
  }
  if (kind === 'loot') {
    const type = normalized(row.type);
    if (['currency', 'card', 'equipment', 'material', 'pet'].includes(type)) return selectArt({ card: 'cards', material: 'materials', pet: 'pets' }[type] ?? type, row);
    if (type === 'experience' || type === 'exp') return ['round-star', 'gold'];
  }
  if (['cards', 'monsters', 'pets', 'sets', 'materials', 'currency', 'loot'].includes(kind)) return nameMatch(named, text) ?? variant(kind, text);
  return variant(kind, text);
}

function tileFor(kind, entry) {
  const row = typeof entry === 'string' ? { id: entry, name: entry } : entry ?? {};
  const [icon, palette] = selectArt(kind, row);
  return { icon, palette, ...(tiles[`${icon}:${palette}`] ?? tiles['open-book:steel']) };
}

const escape = text => String(text ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

export function artworkMarkup(kind, row, { size = 36, className = '', label = '' } = {}) {
  const { icon, palette, x, y } = tileFor(kind, row);
  const dimension = Number.isFinite(Number(size)) ? Math.max(12, Math.min(160, Number(size))) : 36;
  const picture = objectUrl ? `<image href="${escape(objectUrl)}" width="${atlasWidth}" height="${atlasHeight}"/>`
    : `<rect data-artwork-placeholder width="${tileSize}" height="${tileSize}" x="${x}" y="${y}" rx="9" fill="currentColor" opacity=".14"/>`;
  return `<span class="game-art art-${palette} ${escape(className)}" data-game-art="${escape(icon)}" ${label ? `role="img" aria-label="${escape(label)}"` : 'aria-hidden="true"'}><svg width="${dimension}" height="${dimension}" viewBox="${x} ${y} ${tileSize} ${tileSize}" focusable="false" aria-hidden="true">${picture}</svg></span>`;
}

export function artworkElement(kind, row, options) {
  const template = document.createElement('template');
  template.innerHTML = artworkMarkup(kind, row, options);
  return template.content.firstElementChild;
}

export function preloadArtwork() {
  loading ??= fetch(atlasUrl, { signal: AbortSignal.timeout(12_000) }).then(async response => {
    if (!response.ok) return false;
    const url = URL.createObjectURL(await response.blob());
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
      atlas = image;
      objectUrl = url;
      for (const placeholder of document.querySelectorAll('rect[data-artwork-placeholder]')) {
        const tile = document.createElementNS('http://www.w3.org/2000/svg', 'image');
        tile.setAttribute('href', url);
        tile.setAttribute('width', atlasWidth);
        tile.setAttribute('height', atlasHeight);
        placeholder.replaceWith(tile);
      }
      return true;
    } catch {
      URL.revokeObjectURL(url);
      return false;
    }
  }).catch(() => false);
  return loading;
}

export function paintArtwork(context, kind, row, dx, dy, width, height) {
  if (!atlas) return false;
  const { x, y } = tileFor(kind, row);
  context.drawImage(atlas, x, y, tileSize, tileSize, dx, dy, width, height);
  return true;
}
