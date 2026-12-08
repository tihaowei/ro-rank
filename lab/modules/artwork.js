import { tiles, atlasWidth, atlasHeight, tileSize } from './data/artwork-atlas.js';

const atlasUrl = new URL('../assets/game-icons/atlas.webp', import.meta.url).href;
const glyphUrl = new URL('../assets/game-icons/glyph-atlas.webp', import.meta.url).href;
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
    'swordsman': ['broadsword', 'steel'], 'mage': ['magic-hat', 'violet'], 'archer': ['bow-arrow', 'jade'],
    'acolyte': ['first-aid-kit', 'gold'], 'thief': ['cloak-dagger', 'violet'], 'merchant': ['cash', 'gold'],
    'taekwon': ['boot-kick', 'steel'], 'ninja': ['shuriken', 'steel'], 'gunslinger': ['revolver', 'sand'],
    'knight': ['winged-sword', 'steel'], 'crusader': ['cross-shield', 'gold'], 'wizard': ['wizard-staff', 'violet'],
    'sage': ['spell-book', 'aqua'], 'hunter': ['archery-target', 'jade'], 'bard': ['harp', 'aqua'],
    'priest': ['holy-symbol', 'gold'], 'monk': ['mailed-fist', 'ruby'], 'assassin': ['knife-thrust', 'violet'],
    'rogue': ['ninja-mask', 'aqua'], 'blacksmith': ['anvil', 'steel'], 'alchemist': ['potion-ball', 'jade'],
    'star_gladiator': ['round-star', 'gold'], 'soul_linker': ['magic-palm', 'aqua'], 'arch_bishop': ['angel-wings', 'gold'],
    'genetic': ['tree-growth', 'jade'], 'guillotine_cross': ['dripping-blade', 'ruby'], 'kagerou': ['ninja-star', 'violet'],
    'mechanic': ['gears', 'steel'], 'minstrel': ['lyre', 'gold'], 'ranger': ['quiver', 'jade'],
    'rebellion': ['winchester-rifle', 'sand'], 'royal_guard': ['bordered-shield', 'gold'], 'rune_knight': ['rune-sword', 'ruby'],
    'shadow_chaser': ['triple-skulls', 'violet'], 'sorcerer': ['crystal-ball', 'aqua'], 'soul_reaper': ['soul', 'violet'],
    'star_emperor': ['star-formation', 'gold'], 'sura': ['armor-punch', 'ruby'], 'warlock': ['vortex', 'violet'],
    'lord_knight': ['two-handed-sword', 'ruby'], 'paladin': ['checked-shield', 'gold'], 'high_wizard': ['burning-meteor', 'ruby'],
    'professor': ['book-aura', 'violet'], 'dancer': ['feather', 'ruby'], 'sniper': ['high-shot', 'steel'],
    'clown': ['juggler', 'violet'], 'gypsy': ['sunbeams', 'ruby'], 'wanderer': ['wind-slap', 'aqua'],
    'high_priest': ['holy-grail', 'gold'], 'champion': ['gauntlet', 'ruby'], 'archbishop': ['angel-wings', 'gold'],
    'assassin_cross': ['poison-bottle', 'jade'], 'stalker': ['hood', 'violet'], 'whitesmith': ['hammer-drop', 'steel'],
    'creator': ['round-bottom-flask', 'violet'], 'novice': ['light-backpack', 'sand'], 'super_novice': ['backup', 'gold'],
  },
  skills: {
    'bash': ['broadsword', 'steel'], 'magnum': ['fire-breath', 'steel'], 'sword_dance': ['katana', 'steel'],
    'provoke': ['pointy-sword', 'steel'], 'demoralizing_shout': ['wolf-head', 'steel'], 'shield_bash': ['checked-shield', 'steel'],
    'sword_mastery': ['two-handed-sword', 'steel'], 'two_hand': ['ancient-sword', 'steel'], 'endure': ['shield-reflect', 'steel'],
    'hp_recovery': ['regeneration', 'steel'], 'auto_berserk': ['mailed-fist', 'steel'], 'firebolt': ['fire-bomb', 'violet'],
    'coldbolt': ['ice-bolt', 'violet'], 'lightning': ['lightning-arc', 'violet'], 'soul_strike': ['holy-symbol', 'violet'],
    'napalm': ['psychic-waves', 'violet'], 'fire_wall': ['fire-zone', 'violet'], 'frost_diver': ['snowflake-1', 'violet'],
    'sight': ['fire-ring', 'violet'], 'thunderstorm': ['chain-lightning', 'violet'], 'sp_recovery': ['health-increase', 'steel'],
    'energy_coat': ['shining-sword', 'steel'], 'stone_curse': ['triple-skulls', 'steel'], 'double_strafe': ['bow-arrow', 'jade'],
    'arrow_shower': ['high-shot', 'jade'], 'arrow_rain': ['arrow-scope', 'jade'], 'retreat': ['spears', 'jade'],
    'arcane_shot': ['winged-arrow', 'jade'], 'fire_arrow': ['arrow-cluster', 'jade'], 'arrow_repel': ['barbed-spear', 'jade'],
    'owls_eye': ['falcon-moon', 'steel'], 'vultures_eye': ['hawk-emblem', 'steel'], 'concentration': ['brain', 'jade'],
    'making_arrow': ['arrow-flights', 'steel'], 'heal': ['health-normal', 'gold'], 'holy_light': ['holy-grail', 'gold'],
    'ruwach': ['holy-water', 'gold'], 'decrease_agi': ['angel-outfit', 'gold'], 'signum_crucis': ['angel-wings', 'gold'],
    'aqua_benedicta': ['water-splash', 'gold'], 'blessing': ['prayer-beads', 'gold'], 'holy_smite': ['prayer', 'gold'],
    'increase_agi': ['wingfoot', 'steel'], 'angelus': ['shield-bash', 'steel'], 'divine_protection': ['bell-shield', 'steel'],
    'demon_bane': ['energy-sword', 'steel'], 'envenom': ['poison-gas', 'violet'], 'sand_attack': ['rock', 'violet'],
    'throw_stone': ['stone-sphere', 'violet'], 'hiding': ['skull', 'violet'], 'poison_bomb': ['poison-bottle', 'violet'],
    'shadowstep': ['skull-crossed-bones', 'violet'], 'fan_of_knives': ['bowie-knife', 'violet'], 'caltrops': ['caltrops', 'violet'],
    'double_attack': ['fist', 'steel'], 'improve_dodge': ['crowned-skull', 'steel'], 'steal': ['coins', 'steel'],
    'mammonite': ['two-coins', 'gold'], 'cart_revolution': ['wheelbarrow', 'gold'], 'crazy_uproar': ['wolf-howl', 'gold'],
    'overcharge': ['running-shoe', 'steel'], 'discount': ['coinflip', 'steel'], 'enlarge_weight': ['backpack', 'gold'],
    'zeny_rain': ['coins-pile', 'gold'], 'cart_rush': ['running-ninja', 'gold'], 'vending': ['crown-coin', 'gold'],
    'pushcart': ['hand-truck', 'steel'], 'tornado_kick': ['tornado', 'steel'], 'heel_drop': ['boot-kick', 'steel'],
    'roundhouse': ['high-kick', 'steel'], 'counter_kick': ['boot-stomp', 'steel'], 'sprint': ['sprint', 'steel'],
    'peaceful_break': ['sunbeams', 'steel'], 'kihop': ['brain-dump', 'steel'], 'mild_wind': ['whirlwind', 'steel'],
    'shuriken': ['shuriken', 'steel'], 'kunai': ['knife-thrust', 'steel'], 'huuma': ['stone-spear', 'steel'],
    'flaming_petals': ['fire-shield', 'steel'], 'lightning_strike': ['lightning-slashes', 'steel'], 'dagger_throwing': ['stabbed-note', 'steel'],
    'cicada': ['ninja-star', 'steel'], 'ninja_soul': ['death-skull', 'steel'], 'triple_action': ['revolver', 'sand'],
    'rapid_shower': ['winchester-rifle', 'sand'], 'spread_attack': ['fire-wave', 'sand'], 'desperado': ['pistol-gun', 'sand'],
    'ground_drift': ['wolf-trap', 'sand'], 'tracking': ['arrowhead', 'sand'], 'single_action': ['arrow-wings', 'steel'],
    'snake_eye': ['arrow-cursor', 'steel'], 'chain_action': ['breaking-chain', 'steel'], 'madness_canceller': ['rune-sword', 'steel'],
    'peco': ['winged-sword', 'steel'], 'brandish_spear': ['harpoon-trident', 'steel'], 'charge_attack': ['jump-across', 'steel'],
    'pierce': ['trident', 'steel'], 'spear_boomerang': ['sharp-halberd', 'steel'], 'auto_counter': ['magic-swirl', 'steel'],
    'bowling_bash': ['arrow-dunk', 'steel'], 'spear_quicken': ['halberd', 'gold'], 'shield_charge': ['edged-shield', 'gold'],
    'holy_cross': ['bordered-shield', 'gold'], 'grand_cross': ['cross-shield', 'gold'], 'shield_boomerang': ['spiked-shield', 'gold'],
    'auto_guard': ['magic-palm', 'gold'], 'meteor_storm': ['round-star', 'violet'], 'fire_pillar': ['fire-punch', 'violet'],
    'frost_nova': ['star-formation', 'violet'], 'storm_gust': ['snowflake-2', 'violet'], 'jupitel_thunder': ['lightning-shield', 'violet'],
    'lord_of_vermilion': ['lightning-storm', 'violet'], 'volcano': ['fire-ray', 'aqua'], 'deluge': ['water-bolt', 'aqua'],
    'earth_spike': ['stone-tower', 'aqua'], 'heavens_drive': ['stone-pile', 'aqua'], 'hindsight': ['eagle-head', 'aqua'],
    'abracadabra': ['magic-hat', 'aqua'], 'blitz_beat': ['lightning-tree', 'jade'], 'detecting': ['owl', 'jade'],
    'claymore_trap': ['mantrap', 'jade'], 'sandman': ['box-trap', 'jade'], 'beast_strafing': ['barn-owl', 'jade'],
    'phantasmic_arrow': ['glaive', 'jade'], 'adoramus': ['chalice-drops', 'gold'], 'judex': ['sun-priest', 'gold'],
    'epiclesis': ['hand-of-god', 'gold'], 'lauda_ramus': ['candle-holder', 'gold'], 'oratio': ['candlebright', 'gold'],
    'highness_heal': ['health-potion', 'gold'], 'cart_cannon': ['caravan', 'jade'], 'cart_tornado': ['wind-slap', 'jade'],
    'spore_explosion': ['carnivorous-plant', 'jade'], 'acid_demonstration': ['fire-spell-cast', 'jade'], 'hells_plant': ['plant-seed', 'jade'],
    'mandragora_howl': ['crow-dive', 'jade'], 'rolling_cutter': ['saber-slash', 'ruby'], 'cross_ripper_slasher': ['magic-shield', 'ruby'],
    'cross_impact': ['energy-shield', 'ruby'], 'dark_claw': ['brainstorm', 'ruby'], 'poison_smoke': ['poison-cloud', 'ruby'],
    'hallucination_walk': ['daemon-skull', 'ruby'], 'swirling_petal': ['ninja-mask', 'violet'], 'spirit_charm': ['fire-tail', 'violet'],
    'kunai_explosion': ['thrown-daggers', 'violet'], 'kunai_splash': ['pitchfork', 'violet'], 'cross_slash': ['riot-shield', 'violet'],
    'shadow_warrior': ['horned-skull', 'violet'], 'arms_cannon': ['machine-gun', 'steel'], 'flame_launcher': ['fire-flower', 'steel'],
    'vulcan_arm': ['shotgun', 'steel'], 'silver_sniper': ['arrowed', 'steel'], 'cold_slower': ['ice-shield', 'steel'],
    'neutral_barrier': ['roman-shield', 'steel'], 'severe_rainstorm': ['harp', 'gold'], 'reverberation': ['lyre', 'gold'],
    'metallic_sound': ['musical-notes', 'gold'], 'great_echo': ['direwolf', 'gold'], 'windmill_rush': ['wind-hole', 'gold'],
    'frigg_song': ['musical-score', 'gold'], 'arrow_storm': ['barbed-arrow', 'jade'], 'cluster_bomb': ['fire-silhouette', 'jade'],
    'warg_strike': ['raven', 'jade'], 'aimed_bolt': ['sun-spear', 'jade'], 'fear_breeze': ['windsock', 'jade'],
    'electric_shocker': ['gift-trap', 'jade'], 'fire_dance': ['fireball', 'sand'], 'round_trip': ['harpoon-chain', 'sand'],
    'crimson_marker': ['bleeding-wound', 'sand'], 'dragon_tail': ['fireflake', 'sand'], 'hammer_of_god': ['hammer-drop', 'sand'],
    'howling_mine': ['sinking-trap', 'sand'], 'cannon_spear': ['spear-feather', 'gold'], 'earth_drive': ['stone-tablet', 'gold'],
    'shield_press': ['round-shield', 'gold'], 'genesis_ray': ['candles', 'gold'], 'prestige': ['crenulated-shield', 'gold'],
    'inspiration': ['attached-shield', 'gold'], 'ignition_break': ['fire-dash', 'ruby'], 'wind_cutter': ['windy-stripes', 'ruby'],
    'dragon_breath': ['fire-gem', 'ruby'], 'hundred_spear': ['war-axe', 'ruby'], 'giant_growth': ['sword-brandish', 'ruby'],
    'dragon_howling': ['feather', 'ruby'], 'triangle_shot': ['thrown-spear', 'violet'], 'fatal_menace': ['burning-skull', 'violet'],
    'feint_bomb': ['fire-iris', 'violet'], 'reproduce': ['magic-portal', 'violet'], 'masquerade': ['broken-skull', 'violet'],
    'auto_shadow_spell': ['brain-freeze', 'violet'], 'elemental_spirit': ['fairy', 'aqua'], 'varetyr_spear': ['ice-spear', 'aqua'],
    'psychic_wave': ['brain-leak', 'aqua'], 'vacuum_extreme': ['wind-turbine', 'aqua'], 'fire_walk': ['fire-shrine', 'aqua'],
    'diamond_dust': ['frozen-orb', 'aqua'], 'espa': ['magic-gate', 'violet'], 'eswhoo': ['chewed-skull', 'violet'],
    'soul_curse': ['dread-skull', 'violet'], 'curse_explosion': ['fanged-skull', 'violet'], 'soul_collect': ['goo-skull', 'violet'],
    'soul_explosion': ['leaky-skull', 'violet'], 'prominence_kick': ['flame', 'gold'], 'flash_kick': ['boot-prints', 'gold'],
    'star_emperor_advent': ['star-swirl', 'gold'], 'nova_explosion': ['star-cycle', 'gold'], 'universe_stance': ['star-gate', 'gold'],
    'gravity_control': ['brain-stem', 'gold'], 'skynet_blow': ['crossed-chains', 'ruby'], 'rampage_blaster': ['thor-fist', 'ruby'],
    'tiger_cannon': ['sawed-off-shotgun', 'ruby'], 'knuckle_arrow': ['branch-arrow', 'ruby'], 'raising_dragon': ['dragon-head', 'ruby'],
    'howling_of_lion': ['feather-necklace', 'ruby'], 'comet': ['star-altar', 'violet'], 'crimson_rock': ['flame-claws', 'violet'],
    'jack_frost': ['ice-bomb', 'violet'], 'tetra_vortex': ['magic-lamp', 'violet'], 'summon_spheres': ['fairy-wings', 'violet'],
    'frost_misty': ['ice-cube', 'violet'], 'arrow_vulcan': ['broadhead-arrow', 'aqua'], 'dissonance': ['musical-keyboard', 'aqua'],
    'lullaby': ['music', 'aqua'], 'lokis_veil': ['music-spell', 'aqua'], 'drum_battlefield': ['drum', 'aqua'],
    'siegfried': ['cherish', 'aqua'], 'sanctuary': ['ankh', 'gold'], 'safety_wall': ['arrows-shield', 'gold'],
    'benedictio': ['aspergillum', 'gold'], 'magnus_exorcismus': ['caduceus', 'gold'], 'impositio': ['holy-hand-grenade', 'gold'],
    'magnificat': ['dove', 'gold'], 'call_spirits': ['brain-tentacle', 'ruby'], 'finger_offensive': ['gauntlet', 'ruby'],
    'chain_combo': ['armor-punch', 'ruby'], 'combo_finish': ['brass-knuckles', 'ruby'], 'fury': ['boxing-glove', 'ruby'],
    'asura_strike': ['boxing-glove-surprise', 'ruby'], 'sonic_blow': ['drum-kit', 'violet'], 'grimtooth': ['skull-bolt', 'violet'],
    'enchant_poison': ['poison', 'violet'], 'venom_dust': ['acid', 'violet'], 'cloaking': ['skull-crack', 'violet'],
    'venom_knife': ['acid-blob', 'violet'], 'back_stab': ['thrown-knife', 'aqua'], 'raid': ['butterfly-knife', 'aqua'],
    'divest_weapon': ['bolt-shield', 'aqua'], 'intimidate': ['skull-mask', 'aqua'], 'steal_coin': ['cash', 'aqua'],
    'graffiti': ['book-aura', 'aqua'], 'axe_tornado': ['battle-axe', 'steel'], 'axe_boomerang': ['sharp-axe', 'steel'],
    'weapon_perfection': ['sun', 'steel'], 'rush_quake': ['thor-hammer', 'steel'], 'greed': ['banknote', 'steel'],
    'ore_discovery': ['gears', 'steel'], 'acid_terror': ['hand', 'jade'], 'demonstration': ['flaming-claw', 'jade'],
    'homunculus': ['striped-sword', 'steel'], 'call_homunculus': ['fairy-wand', 'jade'], 'summon_flora': ['soul', 'jade'],
    'potion_pitcher': ['big-wave', 'jade'], 'chemical_protection': ['dragon-shield', 'jade'], 'warmth_sun': ['flaming-arrow', 'gold'],
    'solar_burst': ['inferno-bomb', 'gold'], 'full_moon_kick': ['foot-trip', 'gold'], 'new_moon_kick': ['footprint', 'gold'],
    'falling_star': ['star-flag', 'gold'], 'union': ['falling-star', 'gold'], 'esma': ['skull-signet', 'aqua'],
    'estin': ['windmill', 'aqua'], 'estun': ['skull-staff', 'aqua'], 'kaizel': ['sun-radiations', 'aqua'],
    'kaahi': ['sunrise', 'aqua'], 'kaupe': ['sunset', 'aqua'], 'firewall': ['wall-light', 'ruby'],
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

const round = value => Math.round(value * 1000) / 1000;

export function artworkMarkup(kind, row, { size = 36, className = '', label = '' } = {}) {
  const { icon, palette, x, y } = tileFor(kind, row);
  const dimension = Number.isFinite(Number(size)) ? Math.max(12, Math.min(160, Number(size))) : 36;
  const scale = dimension / tileSize;
  const style = [
    `--gi:${round(dimension)}px`,
    `--gx:${round(-x * scale)}px`,
    `--gy:${round(-y * scale)}px`,
    `--gw:${round(atlasWidth * scale)}px`,
    `--gh:${round(atlasHeight * scale)}px`,
  ].join(';');
  return `<span class="game-art art-${palette} ${escape(className)}" data-game-art="${escape(icon)}" ${label ? `role="img" aria-label="${escape(label)}"` : 'aria-hidden="true"'} style="${style}"></span>`;
}

export function artworkElement(kind, row, options) {
  const template = document.createElement('template');
  template.innerHTML = artworkMarkup(kind, row, options);
  return template.content.firstElementChild;
}

export function preloadArtwork() {
  loading ??= fetch(glyphUrl, { signal: AbortSignal.timeout(12_000) }).then(async response => {
    if (!response.ok) return false;
    const url = URL.createObjectURL(await response.blob());
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
      objectUrl = url;
      document.documentElement.style.setProperty('--atlas-img', `url("${url}")`);
      document.documentElement.classList.add('atlas-ready');
    } catch {
      URL.revokeObjectURL(url);
      return false;
    }
    // 彩色图集仅用于 canvas 导出（paintArtwork），失败不影响页面图标
    await fetch(atlasUrl, { signal: AbortSignal.timeout(12_000) }).then(async response => {
      if (!response.ok) return;
      const blob = await response.blob();
      const fallback = new Image();
      fallback.src = URL.createObjectURL(blob);
      await fallback.decode();
      atlas = fallback;
    }).catch(() => {});
    return true;
  }).catch(() => false);
  return loading;
}

export function paintArtwork(context, kind, row, dx, dy, width, height) {
  if (!atlas) return false;
  const { x, y } = tileFor(kind, row);
  context.drawImage(atlas, x, y, tileSize, tileSize, dx, dy, width, height);
  return true;
}
