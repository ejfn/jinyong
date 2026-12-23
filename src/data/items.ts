import type { BookMeta, ItemDef } from '../types.ts';

export const BOOKS: BookMeta[] = [
  { id: 'book_01', char: '飞', name: '飞狐外传', locationId: 'miaorenfeng_home', hint: '前往北地「苗人凤居」相助金面佛或化解胡苗世仇。' },
  { id: 'book_02', char: '雪', name: '雪山飞狐', locationId: 'chuangwang_cave', hint: '集齐「闯王军刀」后北上「闯王宝藏」一探究竟。' },
  { id: 'book_03', char: '连', name: '连城诀', locationId: 'tangshi_cave', hint: '在「唐诗山洞」探寻石壁密码与血刀老祖之乱。' },
  { id: 'book_04', char: '天', name: '天龙八部', locationId: 'yanziwu', hint: '前往江南「燕子坞」与乔峰、段誉共破慕容复阴谋。' },
  { id: 'book_05', char: '射', name: '射雕英雄传', locationId: 'taohua_island', hint: '乘船东渡「桃花岛」参与比试并寻访郭靖黄蓉。' },
  { id: 'book_06', char: '白', name: '白马啸西风', locationId: 'gaochang_maze', hint: '西出阳关入「高昌迷宫」揭开上古秘辛。' },
  { id: 'book_07', char: '鹿', name: '鹿鼎记', locationId: 'shenlong_island', hint: '扬帆驶往东海「神龙岛」力战洪安通。' },
  { id: 'book_08', char: '笑', name: '笑傲江湖', locationId: 'heimu_cliff', hint: '先探「思过崖」助令狐冲，再登「黑木崖」战东方不败。' },
  { id: 'book_09', char: '书', name: '书剑恩仇录', locationId: 'hui_tribe', hint: '前往西域「回族部落」助香香公主退敌。' },
  { id: 'book_10', char: '神', name: '神雕侠侣', locationId: 'jueqing_valley', hint: '赴「绝情谷」寻找断肠草助杨过与小龙女重逢。' },
  { id: 'book_11', char: '侠', name: '侠客行', locationId: 'xiake_island', hint: '持赏善罚恶令渡海至「侠客岛」参悟太玄经。' },
  { id: 'book_12', char: '倚', name: '倚天屠龙记', locationId: 'bright_peak', hint: '西行「光明顶」化解六大门派围攻并败成昆。' },
  { id: 'book_13', char: '碧', name: '碧血剑', locationId: 'jinshe_cave', hint: '往西南「金蛇山洞」拔出金蛇剑并试炼袁承志。' },
  { id: 'book_14', char: '鸳', name: '鸳鸯刀', locationId: 'yuanyang_island', hint: '东海「鸳鸯岛」参悟仁者无敌的夫妻刀法。' },
];

export const BOOK_MAP: Record<string, BookMeta> = Object.fromEntries(BOOKS.map((b) => [b.id, b]));

export const ITEMS = {
  // === 补品 Consumables ===
  zhixue_cao: { id: 'zhixue_cao', name: '止血草', type: 'consumable', price: 25, hpRestore: 60, description: '常见草药，恢复气血 60。' },
  xiaohuan_dan: { id: 'xiaohuan_dan', name: '小还丹', type: 'consumable', price: 45, mpRestore: 65, description: '少林灵药，恢复内力 65。' },
  yuzhen_san: { id: 'yuzhen_san', name: '玉真散', type: 'consumable', price: 70, hpRestore: 130, description: '疗伤良药，恢复气血 130。' },
  jiuhua_pill: { id: 'jiuhua_pill', name: '九花玉露丸', type: 'consumable', price: 140, hpRestore: 220, mpRestore: 150, description: '桃花岛奇药，恢复气血 220、内力 150。' },
  heiyu_ointment: { id: 'heiyu_ointment', name: '黑玉断续膏', type: 'consumable', price: 200, hpRestore: 380, staminaRestore: 30, description: '西域秘药，恢复气血 380、体力 30。' },
  shengsheng_pill: { id: 'shengsheng_pill', name: '生生造化丹', type: 'consumable', price: 260, hpRestore: 300, mpRestore: 300, staminaRestore: 40, description: '绝世丹药，大幅恢复气血内力与体力。' },
  tianwang_pill: { id: 'tianwang_pill', name: '天王保命丹', type: 'consumable', price: 320, hpRestore: 600, mpRestore: 400, curePoison: true, description: '回生妙药，恢复大量气血内力并解百毒。' },
  jiedu_san: { id: 'jiedu_san', name: '解毒散', type: 'consumable', price: 35, curePoison: true, hpRestore: 30, description: '祛除中毒状态并恢复气血 30。' },

  // === 暗器 Throwing Weapons ===
  feihuang_shi: { id: 'feihuang_shi', name: '飞蝗石', type: 'throwing', price: 15, damage: 55, range: 4, description: '江湖常见暗器，远距造成 55 点伤害。' },
  bingpo_needle: { id: 'bingpo_needle', name: '冰魄银针', type: 'throwing', price: 65, damage: 120, poisonPower: 22, range: 5, description: '李莫愁剧毒银针，造成伤害并附带剧毒。' },
  hansha_sheying: { id: 'hansha_sheying', name: '含沙射影', type: 'throwing', price: 90, damage: 165, range: 5, description: '机关暗器，势若飞蝗难以闪避。' },
  pili_bomb: { id: 'pili_bomb', name: '霹雳弹', type: 'throwing', price: 120, damage: 220, radius: 1, range: 4, description: '霹雳堂火器，炸裂范围造成重创。' },

  // === 武器 Weapons ===
  jiachuan_jian: { id: 'jiachuan_jian', name: '家传宝剑', type: 'weapon', price: 100, atkBonus: 12, spdBonus: 2, description: '先辈留下的青锋长剑。攻击+12，轻功+2。' },
  jinshe_jian: { id: 'jinshe_jian', name: '金蛇剑', type: 'weapon', price: 450, atkBonus: 36, spdBonus: 6, description: '奇形蛇信宝剑，削铁如泥。攻击+36，轻功+6。' },
  lengyue_dao: { id: 'lengyue_dao', name: '冷月宝刀', type: 'weapon', price: 420, atkBonus: 34, defBonus: 6, description: '胡斐家传神兵，刀光如秋水。攻击+34，防御+6。' },
  xuedao: { id: 'xuedao', name: '血刀', type: 'weapon', price: 380, atkBonus: 38, description: '邪门宝刀，煞气惊人。攻击+38。' },
  dagou_stick: { id: 'dagou_stick', name: '打狗棒', type: 'weapon', price: 520, atkBonus: 42, spdBonus: 8, description: '丐帮帮主信物，晶莹翠竹。攻击+42，轻功+8。' },
  xuantie_jian: { id: 'xuantie_jian', name: '玄铁重剑', type: 'weapon', price: 680, atkBonus: 62, defBonus: 12, description: '重剑无锋，大巧不工。攻击+62，防御+12。' },
  yitian_jian: { id: 'yitian_jian', name: '倚天剑', type: 'weapon', price: 820, atkBonus: 72, spdBonus: 10, description: '武林至尊，倚天不出谁与争锋。攻击+72，轻功+10。' },
  tulong_dao: { id: 'tulong_dao', name: '屠龙刀', type: 'weapon', price: 880, atkBonus: 84, defBonus: 14, description: '宝刀屠龙，号令天下。攻击+84，防御+14。' },
  ezui_jian: { id: 'ezui_jian', name: '鳄嘴剪', type: 'weapon', price: 300, atkBonus: 26, description: '岳老三独门兵刃。攻击+26。' },

  // === 防具 Armor ===
  jinsi_vest: { id: 'jinsi_vest', name: '金丝背心', type: 'armor', price: 240, defBonus: 18, description: '细密金丝织就的贴身软甲。防御+18。' },
  wucan_cloth: { id: 'wucan_cloth', name: '乌蚕衣', type: 'armor', price: 480, defBonus: 38, description: '雪山乌蚕丝所制，刀枪不入。防御+38。' },
  ruanwei_armor: { id: 'ruanwei_armor', name: '软猬甲', type: 'armor', price: 650, defBonus: 54, atkBonus: 10, description: '桃花岛至宝，外生倒刺。防御+54，攻击+10。' },

  // === 秘籍 Manuals ===
  manual_baseball: { id: 'manual_baseball', name: '野球拳心得', type: 'manual', skillId: 'baseball_fist', expPerBattle: 28, statGrowth: { atk: 1, fist: 1 }, description: '反复演练野球拳，第十级质变为天下第一神功！' },
  manual_huashan_sword: { id: 'manual_huashan_sword', name: '华山剑谱', type: 'manual', skillId: 'huashan_sword', expPerBattle: 25, statGrowth: { atk: 1, sword: 2 }, description: '华山派入门剑法秘籍。' },
  manual_taiji_fist: { id: 'manual_taiji_fist', name: '太极拳经', type: 'manual', skillId: 'taiji_fist', expPerBattle: 22, statGrowth: { atk: 1, def: 2, fist: 2 }, description: '武当张三丰所传拳经，以柔克刚。' },
  manual_taiji_sword: { id: 'manual_taiji_sword', name: '太极剑谱', type: 'manual', skillId: 'taiji_sword', expPerBattle: 22, statGrowth: { atk: 2, def: 1, sword: 2 }, description: '得意忘形，圆转自如的剑道至理。' },
  manual_dragon_palm: { id: 'manual_dragon_palm', name: '降龙十八掌谱', type: 'manual', skillId: 'dragon_palm', expPerBattle: 20, statGrowth: { atk: 3, fist: 2 }, description: '丐帮至刚掌法秘籍，阳刚威力无双。' },
  manual_jiuyang: { id: 'manual_jiuyang', name: '九阳真经', type: 'manual', skillId: 'jiuyang_gong', expPerBattle: 20, statGrowth: { atk: 2, def: 2, maxMp: 18 }, description: '护体神功绝学，阳刚沛然。' },
  manual_qiankun: { id: 'manual_qiankun', name: '乾坤大挪移心法', type: 'manual', skillId: 'qiankun_shift', expPerBattle: 20, statGrowth: { atk: 2, def: 2, spd: 1 }, description: '明教至宝羊皮卷，激发潜能。' },
  manual_dugu: { id: 'manual_dugu', name: '独孤九剑秘籍', type: 'manual', skillId: 'dugu_nine_swords', expPerBattle: 20, statGrowth: { atk: 3, sword: 3 }, minAptitude: 55, description: '风清扬亲授无招剑意（需资质≥55）。' },
  manual_bixie: { id: 'manual_bixie', name: '辟邪剑谱', type: 'manual', skillId: 'bixie_sword', expPerBattle: 24, statGrowth: { atk: 3, spd: 3, sword: 2 }, description: '福威镖局林家至宝，迅疾无匹。' },
  manual_sunflower: { id: 'manual_sunflower', name: '葵花宝典', type: 'manual', skillId: 'sunflower_manual', expPerBattle: 18, statGrowth: { atk: 4, spd: 4 }, description: '前朝宫廷绝学，鬼神莫测。' },
  manual_zuoyou: { id: 'manual_zuoyou', name: '左右互搏术', type: 'manual', skillId: 'zuoyou_hubo', expPerBattle: 35, statGrowth: { fist: 1, special: 1 }, maxAptitude: 45, description: '老顽童绝学（仅限资质<45者修习）：每回合自动双倍出招！' },
  manual_lingbo: { id: 'manual_lingbo', name: '凌波微步', type: 'manual', skillId: 'lingbo_steps', expPerBattle: 28, statGrowth: { spd: 3, def: 1 }, description: '逍遥派绝世轻功。' },
  manual_beiming: { id: 'manual_beiming', name: '北冥神功', type: 'manual', skillId: 'beiming_gong', expPerBattle: 22, statGrowth: { maxMp: 22, atk: 2 }, description: '吸纳真气化为己用的绝世神功。' },
  manual_taixuan: { id: 'manual_taixuan', name: '太玄经石刻', type: 'manual', skillId: 'taixuan_jing', expPerBattle: 18, statGrowth: { atk: 4, def: 3, maxHp: 25, maxMp: 25 }, description: '侠客岛神功，无上绝学。' },
  manual_hujia: { id: 'manual_hujia', name: '胡家刀谱', type: 'manual', skillId: 'hujia_blade', expPerBattle: 24, statGrowth: { atk: 2, blade: 3 }, description: '胡一刀家传精妙刀谱。' },
  manual_jinshe: { id: 'manual_jinshe', name: '金蛇秘笈', type: 'manual', skillId: 'jinshe_sword', expPerBattle: 24, statGrowth: { atk: 2, spd: 2, sword: 2 }, description: '夏雪宜留下的诡奇剑谱。' },
  manual_healing: { id: 'manual_healing', name: '子午针灸经', type: 'manual', skillId: 'healing_art', expPerBattle: 26, statGrowth: { medical: 4, maxMp: 10 }, description: '提升医疗术与内力修为。' },
  manual_poison: { id: 'manual_poison', name: '毒经', type: 'manual', skillId: 'five_poisons', expPerBattle: 26, statGrowth: { poison: 4 }, description: '记载百毒奇方，提升用毒造诣。' },
  manual_six_meridian: { id: 'manual_six_meridian', name: '六脉神剑谱', type: 'manual', skillId: 'six_meridian_sword', expPerBattle: 20, statGrowth: { atk: 3, sword: 2, maxMp: 15 }, description: '大理天龙寺绝学剑气法门。' },

  // === 任务信物 Key Items ===
  chuangwang_blade: { id: 'chuangwang_blade', name: '闯王军刀', type: 'key', price: 0, description: '开启北地「闯王宝藏」的关键信物。' },
  shangshan_token: { id: 'shangshan_token', name: '赏善罚恶令', type: 'key', price: 0, description: '持此令牌可乘船前往「侠客岛」。' },
  hero_invite: { id: 'hero_invite', name: '英雄帖', type: 'key', price: 0, description: '华山论剑与圣堂之邀。' },
  duanchang_herb: { id: 'duanchang_herb', name: '断肠草', type: 'key', price: 0, description: '绝情谷奇草，能解情花之毒。' },
  goat_scroll: { id: 'goat_scroll', name: '高昌残卷', type: 'key', price: 0, description: '指引高昌迷宫宝库的羊皮地图。' },
  boat_deed: { id: 'boat_deed', name: '船契', type: 'key', price: 0, description: '南贤所赠渡海凭证，可驾船前往各座海岛。' },
  sacred_key: { id: 'sacred_key', name: '圣堂金钥', type: 'key', price: 0, description: '集齐十四天书后开启华山圣堂归乡之门。' },

  // === 十四天书 ===
  book_01: { id: 'book_01', name: '《飞狐外传》', type: 'book', bookId: 'book_01', description: '十四天书之一：「飞」。' },
  book_02: { id: 'book_02', name: '《雪山飞狐》', type: 'book', bookId: 'book_02', description: '十四天书之一：「雪」。' },
  book_03: { id: 'book_03', name: '《连城诀》', type: 'book', bookId: 'book_03', description: '十四天书之一：「连」。' },
  book_04: { id: 'book_04', name: '《天龙八部》', type: 'book', bookId: 'book_04', description: '十四天书之一：「天」。' },
  book_05: { id: 'book_05', name: '《射雕英雄传》', type: 'book', bookId: 'book_05', description: '十四天书之一：「射」。' },
  book_06: { id: 'book_06', name: '《白马啸西风》', type: 'book', bookId: 'book_06', description: '十四天书之一：「白」。' },
  book_07: { id: 'book_07', name: '《鹿鼎记》', type: 'book', bookId: 'book_07', description: '十四天书之一：「鹿」。' },
  book_08: { id: 'book_08', name: '《笑傲江湖》', type: 'book', bookId: 'book_08', description: '十四天书之一：「笑」。' },
  book_09: { id: 'book_09', name: '《书剑恩仇录》', type: 'book', bookId: 'book_09', description: '十四天书之一：「书」。' },
  book_10: { id: 'book_10', name: '《神雕侠侣》', type: 'book', bookId: 'book_10', description: '十四天书之一：「神」。' },
  book_11: { id: 'book_11', name: '《侠客行》', type: 'book', bookId: 'book_11', description: '十四天书之一：「侠」。' },
  book_12: { id: 'book_12', name: '《倚天屠龙记》', type: 'book', bookId: 'book_12', description: '十四天书之一：「倚」。' },
  book_13: { id: 'book_13', name: '《碧血剑》', type: 'book', bookId: 'book_13', description: '十四天书之一：「碧」。' },
  book_14: { id: 'book_14', name: '《鸳鸯刀》', type: 'book', bookId: 'book_14', description: '十四天书之一：「鸳」。' },
} satisfies Record<string, ItemDef>;

export type ItemId = keyof typeof ITEMS;
