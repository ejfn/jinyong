import type { BattleDef, EventStep } from '../types.ts';
import { BALANCE } from '../config/balance.ts';

export const BATTLES = {
  sparring_heluo: {
    id: 'sparring_heluo',
    name: '河洛客栈 · 切磋比试',
    arena: 'inn',
    enemies: ['inn_sparrer', 'bandit'],
    silverReward: 140,
    expReward: 120,
    isSparring: true,
    drops: [{ id: 'zhixue_cao', qty: 2 }, { id: 'xiaohuan_dan', qty: 1 }],
  },
  fuwei_bandits: {
    id: 'fuwei_bandits',
    name: '福威镖局 · 击退强敌',
    arena: 'plains',
    enemies: ['bully', 'bully'],
    silverReward: 200,
    expReward: 150,
    drops: [{ id: 'yuzhen_san', qty: 2 }],
    onVictoryFlags: ['fuwei_done'],
    moralityDelta: 3,
  },
  shaolin_spar: {
    id: 'shaolin_spar',
    name: '少林寺 · 罗汉阵试炼',
    arena: 'temple',
    enemies: ['shaolin_monk', 'shaolin_monk'],
    silverReward: 180,
    expReward: 220,
    isSparring: true,
    onVictoryFlags: ['shaolin_spar_won'],
    drops: [{ id: 'xiaohuan_dan', qty: 3 }],
  },
  wudang_spar: {
    id: 'wudang_spar',
    name: '武当山 · 请教张三丰',
    arena: 'temple',
    enemies: ['zhang_sanfeng'],
    silverReward: 300,
    expReward: 380,
    isSparring: true,
    onVictoryFlags: ['wudang_spar_won'],
    firstClearDrops: [{ id: 'manual_taiji_fist', qty: 1 }],
  },
  feng_qingyang_spar: {
    id: 'feng_qingyang_spar',
    name: '思过崖 · 剑宗试招',
    arena: 'cliff',
    enemies: ['feng_qingyang'],
    silverReward: 250,
    expReward: 340,
    isSparring: true,
    onVictoryFlags: ['feng_qingyang_won'],
    firstClearDrops: [{ id: 'manual_dugu', qty: 1 }],
  },
  zhou_botong_spar: {
    id: 'zhou_botong_spar',
    name: '桃花岛 · 老顽童试招',
    arena: 'island',
    enemies: ['zhou_botong'],
    silverReward: 220,
    expReward: 300,
    isSparring: true,
    firstClearDrops: [{ id: 'manual_jiuyin', qty: 1 }],
    drops: [{ id: 'yuzhen_san', qty: 2 }],
  },
  saodi_spar: {
    id: 'saodi_spar',
    name: '少林寺 · 请教扫地僧',
    arena: 'temple',
    enemies: ['saodi_monk'],
    silverReward: 360,
    expReward: 480,
    isSparring: true,
    onVictoryFlags: ['saodi_spar_won'],
    firstClearDrops: [{ id: 'tianwang_pill', qty: 1 }],
    drops: [{ id: 'jiuhua_pill', qty: 1 }],
  },
  huang_yaoshi_trial: {
    id: 'huang_yaoshi_trial',
    name: '桃花岛 · 东邪试招',
    arena: 'island',
    enemies: ['huang_yaoshi'],
    silverReward: 280,
    expReward: 360,
    isSparring: true,
    firstClearDrops: [{ id: 'jiuhua_pill', qty: 3 }],
    drops: [{ id: 'jiuhua_pill', qty: 1 }],
    onVictoryFlags: ['huang_yaoshi_trial_won'],
  },
  hong_qigong_trial: {
    id: 'hong_qigong_trial',
    name: '客栈 · 北丐试招',
    arena: 'inn',
    enemies: ['hong_qigong'],
    silverReward: 280,
    expReward: 360,
    isSparring: true,
    firstClearDrops: [{ id: 'manual_dog_beating', qty: 1 }, { id: 'shengsheng_pill', qty: 1 }],
    drops: [{ id: 'yuzhen_san', qty: 2 }],
    onVictoryFlags: ['hong_qigong_trial_won'],
  },
  lingshe_persian_battle: {
    id: 'lingshe_persian_battle',
    name: '灵蛇岛 · 波斯风云使',
    arena: 'island',
    enemies: ['persian_envoy', 'persian_envoy'],
    silverReward: 480,
    expReward: 420,
    firstClearDrops: [{ id: 'shenghuo_ling', qty: 1 }],
    drops: [{ id: 'shengsheng_pill', qty: 1 }],
    onVictoryFlags: ['lingshe_done'],
    moralityDelta: 2,
  },
  xueshan_spar: {
    id: 'xueshan_spar',
    name: '大轮寺 · 密宗试招',
    arena: 'snow',
    enemies: ['jiumozhi'],
    silverReward: 260,
    expReward: 260,
    isSparring: true,
    firstClearDrops: [{ id: 'tianwang_pill', qty: 1 }],
    onVictoryFlags: ['xueshan_spar_won'],
  },
  xueshan_monk_spar: {
    id: 'xueshan_monk_spar',
    name: '大轮寺 · 番僧试招',
    arena: 'snow',
    enemies: ['huo_du'],
    silverReward: 220,
    expReward: 220,
    isSparring: true,
    firstClearDrops: [{ id: 'tianwang_pill', qty: 1 }],
    onVictoryFlags: ['xueshan_spar_won'],
  },
  taohua_duo_trial: {
    id: 'taohua_duo_trial',
    name: '桃花岛 · 东邪顽童合璧',
    arena: 'island',
    enemies: ['huang_yaoshi', 'zhou_botong'],
    silverReward: 460,
    expReward: 560,
    isSparring: true,
    firstClearDrops: [{ id: 'tianwang_pill', qty: 2 }, { id: 'jiuhua_pill', qty: 3 }],
    drops: [{ id: 'jiuhua_pill', qty: 2 }],
    onVictoryFlags: ['taohua_duo_trial_won'],
  },
  book_01_battle: {
    id: 'book_01_battle',
    name: '苗人凤居 · 恶医阎基',
    arena: 'snow',
    enemies: ['yan_ji', 'bandit'],
    silverReward: 260,
    expReward: 220,
    drops: [{ id: 'book_01', qty: 1 }, { id: 'chuangwang_blade', qty: 1 }],
    onVictoryFlags: ['book_01_done'],
    moralityDelta: 3,
  },
  book_02_battle: {
    id: 'book_02_battle',
    name: '闯王宝藏 · 天龙门伏击',
    arena: 'snow',
    enemies: ['tian_guinong', 'bully'],
    silverReward: 420,
    expReward: 280,
    drops: [{ id: 'book_02', qty: 1 }],
    onVictoryFlags: ['book_02_done'],
  },
  book_03_battle: {
    id: 'book_03_battle',
    name: '唐诗山洞 · 血刀老祖',
    arena: 'snow',
    enemies: ['xuedao_laozu', 'bandit'],
    silverReward: 400,
    expReward: 340,
    drops: [{ id: 'book_03', qty: 1 }, { id: 'manual_blood_blade', qty: 1 }],
    onVictoryFlags: ['book_03_done'],
  },
  book_04_battle: {
    id: 'book_04_battle',
    name: '燕子坞 · 决战慕容复',
    arena: 'island',
    enemies: ['murong_fu', 'jiumozhi'],
    silverReward: 520,
    expReward: 420,
    drops: [{ id: 'book_04', qty: 1 }],
    onVictoryFlags: ['book_04_done'],
  },
  book_05_battle: {
    id: 'book_05_battle',
    name: '桃花岛 · 西毒搅局',
    arena: 'island',
    enemies: ['ouyang_feng', 'ouyang_ke'],
    silverReward: 560,
    expReward: 440,
    drops: [{ id: 'book_05', qty: 1 }],
    onVictoryFlags: ['book_05_done'],
    moralityDelta: 2,
  },
  book_06_battle: {
    id: 'book_06_battle',
    name: '高昌迷宫 · 大漠守卫',
    arena: 'desert',
    enemies: ['gaochang_guardian', 'gaochang_guardian'],
    silverReward: 360,
    expReward: 280,
    drops: [{ id: 'book_06', qty: 1 }],
    onVictoryFlags: ['book_06_done'],
  },
  book_07_battle: {
    id: 'book_07_battle',
    name: '神龙岛 · 力战洪安通',
    arena: 'island',
    enemies: ['hong_antong', 'ding_chunqiu'],
    silverReward: 560,
    expReward: 440,
    drops: [{ id: 'book_07', qty: 1 }],
    onVictoryFlags: ['book_07_done'],
  },
  book_08_battle: {
    id: 'book_08_battle',
    name: '黑木崖 · 决战东方不败',
    arena: 'cliff',
    enemies: ['dongfang_bubai', 'ren_woxing'],
    silverReward: 780,
    expReward: 620,
    drops: [{ id: 'book_08', qty: 1 }, { id: 'manual_xixing', qty: 1 }],
    onVictoryFlags: ['book_08_done'],
  },
  book_09_battle: {
    id: 'book_09_battle',
    name: '回族部落 · 击退清军',
    arena: 'desert',
    enemies: ['desert_general', 'bandit'],
    silverReward: 340,
    expReward: 290,
    drops: [{ id: 'book_09', qty: 1 }],
    onVictoryFlags: ['book_09_done'],
    moralityDelta: 3,
  },
  book_10_battle: {
    id: 'book_10_battle',
    name: '绝情谷 · 迎战金轮法王',
    arena: 'plains',
    enemies: ['jinlun_fawang', 'huo_du'],
    silverReward: 660,
    expReward: 540,
    drops: [{ id: 'book_10', qty: 1 }, { id: 'manual_xuantie_sword', qty: 1 }],
    onVictoryFlags: ['book_10_done'],
    moralityDelta: 3,
  },
  book_11_battle: {
    id: 'book_11_battle',
    name: '侠客岛 · 龙木二岛主',
    arena: 'island',
    enemies: ['longmu_master', 'mu_master'],
    silverReward: 800,
    expReward: 660,
    drops: [{ id: 'book_11', qty: 1 }],
    onVictoryFlags: ['book_11_done'],
  },
  book_12_battle: {
    id: 'book_12_battle',
    name: '光明顶 · 破混元霹雳手',
    arena: 'desert',
    enemies: ['cheng_kun', 'miejue_shitai'],
    silverReward: 700,
    expReward: 560,
    drops: [{ id: 'book_12', qty: 1 }, { id: 'yitian_jian', qty: 1 }],
    onVictoryFlags: ['book_12_done'],
    moralityDelta: 3,
  },
  book_13_battle: {
    id: 'book_13_battle',
    name: '金蛇山洞 · 切磋袁承志',
    arena: 'cliff',
    enemies: ['yuan_chengzhi'],
    silverReward: 440,
    expReward: 360,
    drops: [{ id: 'book_13', qty: 1 }],
    onVictoryFlags: ['book_13_done'],
  },
  book_14_battle: {
    id: 'book_14_battle',
    name: '鸳鸯岛 · 试刀萧中慧',
    arena: 'island',
    enemies: ['yuanyang_guard'],
    silverReward: 320,
    expReward: 270,
    drops: [{ id: 'book_14', qty: 1 }],
    onVictoryFlags: ['book_14_done'],
  },
  huashan_summit_righteous: {
    id: 'huashan_summit_righteous',
    name: '华山论剑 · 正道除魔',
    arena: 'summit',
    enemies: ['dongfang_bubai', 'ouyang_feng', 'jinlun_fawang'],
    silverReward: 1200,
    expReward: 950,
    drops: [{ id: 'sacred_key', qty: 1 }],
    onVictoryFlags: ['huashan_won'],
    openEndingAfter: true,
  },
  huashan_summit_evil: {
    id: 'huashan_summit_evil',
    name: '华山论剑 · 群侠围剿',
    arena: 'summit',
    enemies: ['qiao_feng', 'zhang_sanfeng', 'saodi_monk'],
    silverReward: 1200,
    expReward: 950,
    drops: [{ id: 'sacred_key', qty: 1 }],
    onVictoryFlags: ['huashan_won'],
    openEndingAfter: true,
  },
  huashan_summit_battle: {
    id: 'huashan_summit_battle',
    name: '华山论剑 · 群雄争霸',
    arena: 'summit',
    enemies: ['qiao_feng', 'dongfang_bubai', 'zhang_sanfeng'],
    silverReward: 1200,
    expReward: 950,
    drops: [{ id: 'sacred_key', qty: 1 }],
    onVictoryFlags: ['huashan_won'],
    openEndingAfter: true,
  },
} satisfies Record<string, BattleDef>;

export type BattleId = keyof typeof BATTLES;

export const EVENTS = {
  // === 起始居所 ===
  home_rest_event: [
    { type: 'dialogue', speaker: '家传木牌', profile: 'stone_statue', text: '“千里江湖行，休养再出发。”是否在此调息恢复全队气血与内力？' },
    {
      type: 'choice',
      options: [
        {
          label: '调息休息（免费）',
          actions: [
            { type: 'healParty' },
            { type: 'dialogue', speaker: '小虾米', text: '睡了一觉，浑身舒坦，内力充盈！' },
          ],
        },
        { label: '暂不需要', actions: [] },
      ],
    },
  ],

  // === 南贤居 ===
  nanxian_talk: [
    {
      type: 'checkFlag',
      flag: 'nanxian_met',
      onFalse: [
        { type: 'dialogue', speaker: '南贤', profile: 'nanxian', text: '少侠终于醒了！你来自异世，唯有集齐《飞雪连天射白鹿，笑书神侠倚碧鸳》十四部天书，前往华山圣堂，方可归返故乡。' },
        { type: 'dialogue', speaker: '南贤', profile: 'nanxian', text: '老夫赠你「船契」一纸与「赏善罚恶令」一枚，凭此可渡东海访桃花、神龙、灵蛇、侠客、鸳鸯、冰火诸岛！先去右邻河洛客栈找胡斐同行吧。' },
        { type: 'giveBoat' },
        { type: 'giveItem', itemId: 'boat_deed', qty: 1 },
        { type: 'giveItem', itemId: 'shangshan_token', qty: 1 },
        { type: 'giveItem', itemId: 'hero_invite', qty: 1 },
        { type: 'unlockLocation', locationId: 'taohua_island' },
        { type: 'unlockLocation', locationId: 'shenlong_island' },
        { type: 'unlockLocation', locationId: 'lingshe_island' },
        { type: 'unlockLocation', locationId: 'xiake_island' },
        { type: 'unlockLocation', locationId: 'binghuo_island' },
        { type: 'unlockLocation', locationId: 'yuanyang_island' },
        { type: 'unlockLocation', locationId: 'huashan_summit' },
        { type: 'setFlag', flag: 'nanxian_met', value: true },
      ],
      onTrue: [
        { type: 'dialogue', speaker: '南贤', profile: 'nanxian', text: '十四天书散落大江南北，随时可打开「天书图鉴」查看传闻线索。记住：你的「野球拳」若肯勤加修炼至第十级，威力天下无双！' },
        {
          type: 'choice',
          options: [
            {
              label: '请前辈调理内息',
              actions: [
                { type: 'healParty' },
                { type: 'toast', text: '南贤为你调理内息，全队恢复如初！' },
              ],
            },
            {
              label: '请教天书传闻',
              actions: [{ type: 'showRumor', speaker: '南贤', profile: 'nanxian' }],
            },
            {
              label: '请教武学心得',
              actions: [
                {
                  type: 'dialogue',
                  speaker: '南贤',
                  profile: 'nanxian',
                  text: '装备不同秘籍参战升级，可永久增长不同底子：太玄经、九阳真经、乾坤大挪移、北冥神功这类内功重在气血、内力与护体；拳掌剑刀与轻功秘籍，则各长攻防、轻功与造诣。',
                },
              ],
            },
            {
              label: '请教正邪路线指引',
              actions: [
                {
                  type: 'checkMorality',
                  op: 'gte',
                  value: BALANCE.morality.righteousThreshold,
                  onTrue: [
                    {
                      type: 'dialogue',
                      speaker: '南贤',
                      profile: 'nanxian',
                      text: '少侠正气凛然，当前已踏入「正道」之路。华山论剑之时，东方不败等魔头必联手阻道；若想买精准情报，可北上「北丑居」相询。',
                    },
                  ],
                  onFalse: [
                    {
                      type: 'checkMorality',
                      op: 'lt',
                      value: BALANCE.morality.evilThreshold,
                      onTrue: [
                        {
                          type: 'dialogue',
                          speaker: '南贤',
                          profile: 'nanxian',
                          text: '少侠行事凌厉，当前已入「邪道」之途。届时华山绝顶必遭正道群侠围剿；若有银两富余，不妨北上「北丑居」购些精准情报与秘药。',
                        },
                      ],
                      onFalse: [
                        {
                          type: 'dialogue',
                          speaker: '南贤',
                          profile: 'nanxian',
                          text: '少侠亦正亦邪，当前处于「中立」之境。道德 ≥60 为正道、<40 为邪道；若需精准天书坐标与线索，可北上「北丑居」花银购买。',
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              label: '打听江湖人物去向',
              actions: [{ type: 'showWhereabouts', speaker: '南贤', profile: 'nanxian' }],
            },
            { label: '告辞', actions: [] },
          ],
        },
      ],
    },
  ],

  // === 客栈 ===
  inn_rest_heluo: [
    { type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '客官住店还是打尖？只需 20 两银子，保您精神抖擞！旁边的胡大侠似乎在等有缘人呢。' },
    {
      type: 'choice',
      options: [
        {
          label: '住店休息（20 两）',
          actions: [
            { type: 'spendSilver', amount: 20, onSuccess: [{ type: 'healParty' }, { type: 'toast', text: '一夜安眠，气血内力尽数恢复！' }], onFail: [{ type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '客官，您的银两似乎不够啦。' }] },
          ],
        },
        {
          label: '周济江湖穷苦侠客（40 两，道德+2）',
          actions: [
            {
              type: 'spendSilver',
              amount: 40,
              onSuccess: [
                { type: 'changeMorality', delta: 2 },
                { type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '客官真是仁义心肠！这几位落魄侠士定会铭记大恩。' },
              ],
              onFail: [
                { type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '客官心意虽好，不过囊中银两似乎不够四十两呀。' },
              ],
            },
          ],
        },
        {
          label: '吃霸王餐强宿（免费回满，道德-8）',
          actions: [
            { type: 'changeMorality', delta: -8 },
            { type: 'healParty' },
            { type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '大侠饶命！这顿酒菜房钱全算小的孝敬，您千万别砸了小店！' },
            { type: 'toast', text: '吃饱喝足扬长而去，气血内力尽数恢复（道德 -8）。' },
          ],
        },
        {
          label: '打听江湖传闻',
          actions: [{ type: 'showRumor', speaker: '店小二', profile: 'innkeeper' }],
        },
        { label: '我再转转', actions: [] },
      ],
    },
  ],

  inn_rest_yuelai: [
    { type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '悦来客栈四海驰名！20 两歇一宿，全队满血满内力。' },
    {
      type: 'choice',
      options: [
        {
          label: '歇宿一晚（20 两）',
          actions: [
            { type: 'spendSilver', amount: 20, onSuccess: [{ type: 'healParty' }, { type: 'toast', text: '精神饱满！' }], onFail: [{ type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '银两不足呀客官。' }] },
          ],
        },
        {
          label: '吃霸王餐强宿（免费回满，道德-8）',
          actions: [
            { type: 'changeMorality', delta: -8 },
            { type: 'healParty' },
            { type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '大侠饶命！这顿酒菜房钱全算小的孝敬，您千万别砸了小店！' },
            { type: 'toast', text: '吃饱喝足扬长而去，气血内力尽数恢复（道德 -8）。' },
          ],
        },
        {
          label: '打听江湖传闻',
          actions: [{ type: 'showRumor', speaker: '店小二', profile: 'innkeeper' }],
        },
        { label: '离开', actions: [] },
      ],
    },
  ],

  sparring_heluo: [
    {
      type: 'checkSparringGate',
      gateId: 'sparring_heluo',
      onTooStrong: [
        {
          type: 'dialogue',
          speaker: '江湖豪客',
          profile: 'inn_sparrer',
          text: '哈哈！少侠如今声震武林，我这点三脚猫功夫哪敢再献丑？还是留着筋骨去请教天下宗师吧！',
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: '江湖豪客', profile: 'inn_sparrer', text: '少侠好身手！可愿与在下切磋一番？既能练拳，又有赏银！' },
        {
          type: 'choice',
          options: [
            { label: '痛快一战！', actions: [{ type: 'startBattle', battleId: 'sparring_heluo' }] },
            { label: '改日再战', actions: [] },
          ],
        },
      ],
    },
  ],

  // === 同伴招募 ===
  recruit_hu_fei: [
    {
      type: 'checkParty',
      companionId: 'hu_fei',
      onFalse: [
        { type: 'dialogue', speaker: '胡斐', companionId: 'hu_fei', text: '在下胡斐。听闻阁下欲寻十四天书、行侠仗义，胡某愿随你北上苗人凤居，查明先父往事！' },
        {
          type: 'choice',
          options: [
            {
              label: '太好了，胡大哥请入队！',
              actions: [
                {
                  type: 'recruit',
                  companionId: 'hu_fei',
                  onSuccess: [
                    {
                      type: 'checkFlag',
                      flag: 'recruited_hu_fei',
                      onFalse: [
                        { type: 'setFlag', flag: 'recruited_hu_fei', value: true },
                        { type: 'changeMorality', delta: 2 },
                      ],
                    },
                  ],
                },
              ],
            },
            { label: '日后再议', actions: [] },
          ],
        },
      ],
      onTrue: [
        { type: 'dialogue', speaker: '胡斐', companionId: 'hu_fei', text: '随时出发，苗人凤居就在北方雪域之南！' },
      ],
    },
  ],

  recruit_duan_yu: [
    {
      type: 'checkParty',
      companionId: 'duan_yu',
      onFalse: [
        { type: 'dialogue', speaker: '段誉', companionId: 'duan_yu', text: '小生大理段誉，愿随少侠游历江湖，顺道去燕子坞拜会王姑娘！' },
        {
          type: 'choice',
          options: [
            {
              label: '邀段誉同行',
              actions: [
                {
                  type: 'recruit',
                  companionId: 'duan_yu',
                  onSuccess: [{ type: 'setFlag', flag: 'recruited_duan_yu', value: true }],
                },
              ],
            },
            { label: '暂不需要', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '段誉', companionId: 'duan_yu', text: '王姑娘还好吗？我们快去燕子坞吧。' }],
    },
  ],

  recruit_tian_boguang: [
    {
      type: 'checkParty',
      companionId: 'tian_boguang',
      onFalse: [
        { type: 'dialogue', speaker: '田伯光', companionId: 'tian_boguang', text: '嘿嘿，少侠若是痛快人，不如一起喝酒闯江湖！不过正派君子大概嫌我名声不好吧？' },
        {
          type: 'choice',
          options: [
            {
              label: '豪杰不论出身，入队吧！',
              actions: [
                {
                  type: 'recruit',
                  companionId: 'tian_boguang',
                  onSuccess: [
                    {
                      type: 'checkFlag',
                      flag: 'recruited_tian_boguang',
                      onFalse: [
                        { type: 'changeMorality', delta: -5 },
                        { type: 'setFlag', flag: 'recruited_tian_boguang', value: true },
                      ],
                    },
                  ],
                },
              ],
            },
            { label: '道不同不相为谋', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '田伯光', companionId: 'tian_boguang', text: '狂风刀法随时为你开路！' }],
    },
  ],

  recruit_wang_yuyan: [
    {
      type: 'checkParty',
      companionId: 'wang_yuyan',
      onFalse: [
        {
          type: 'checkFlag',
          flag: 'book_04_done',
          onTrue: [
            { type: 'dialogue', speaker: '王语嫣', companionId: 'wang_yuyan', text: '小女子虽不会武艺，却熟读天下武学典籍，愿在一旁指点诸位招式破绽（全队攻防 +15%）。' },
            {
              type: 'choice',
              options: [
                {
                  label: '有劳王姑娘相助！',
                  actions: [
                    {
                      type: 'recruit',
                      companionId: 'wang_yuyan',
                      onSuccess: [{ type: 'setFlag', flag: 'recruited_wang_yuyan', value: true }],
                    },
                  ],
                },
                { label: '稍后再请', actions: [] },
              ],
            },
          ],
          onFalse: [
            {
              type: 'checkParty',
              companionId: 'duan_yu',
              onTrue: [
                { type: 'dialogue', speaker: '王语嫣', companionId: 'wang_yuyan', text: '原来是段公子引荐！小女子虽不会武艺，却熟读天下武学典籍，愿在一旁指点诸位招式破绽（全队攻防 +15%）。' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: '有劳王姑娘相助！',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'wang_yuyan',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_wang_yuyan', value: true }],
                        },
                      ],
                    },
                    { label: '稍后再请', actions: [] },
                  ],
                },
              ],
              onFalse: [
                { type: 'dialogue', speaker: '王语嫣', companionId: 'wang_yuyan', text: '表哥正在燕子坞议事，若无段公子引荐或先了结燕子坞之事，小女子不便擅离。' },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '王语嫣', companionId: 'wang_yuyan', text: '有我在，诸位只管放手施展！' }],
    },
  ],

  recruit_xuzhu: [
    {
      type: 'checkParty',
      companionId: 'xu_zhu',
      onFalse: [
        {
          type: 'checkMorality',
          op: 'gte',
          value: BALANCE.recruitment.xuZhuMinMorality,
          onTrue: [
            { type: 'dialogue', speaker: '虚竹', companionId: 'xu_zhu', text: '阿弥陀佛，小僧虚竹。若施主心存善念，小僧愿随行护法。' },
            {
              type: 'choice',
              options: [
                {
                  label: '请虚竹小师父同行',
                  actions: [
                    {
                      type: 'recruit',
                      companionId: 'xu_zhu',
                      onSuccess: [{ type: 'setFlag', flag: 'recruited_xuzhu', value: true }],
                    },
                  ],
                },
                { label: '不打扰师父清修', actions: [] },
              ],
            },
          ],
          onFalse: [
            { type: 'dialogue', speaker: '虚竹', companionId: 'xu_zhu', text: `阿弥陀佛，小僧感念施主盛意，但方丈嘱咐须随德行深厚之正道侠士同行（需道德 ≥ ${BALANCE.recruitment.xuZhuMinMorality}）。` },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '虚竹', companionId: 'xu_zhu', text: '阿弥陀佛，愿尽绵薄之力。' }],
    },
  ],

  recruit_linghu: [
    {
      type: 'checkParty',
      companionId: 'linghu_chong',
      onFalse: [
        {
          type: 'checkBooks',
          count: BALANCE.recruitment.linghuMinBooks,
          onTrue: [
            { type: 'dialogue', speaker: '令狐冲', companionId: 'linghu_chong', text: '哈哈！在思过崖闷久了，正想找个酒友一同去黑木崖会会东方不败！' },
            {
              type: 'choice',
              options: [
                {
                  label: '令狐兄快请入队！',
                  actions: [
                    {
                      type: 'recruit',
                      companionId: 'linghu_chong',
                      onSuccess: [{ type: 'setFlag', flag: 'recruited_linghu', value: true }],
                    },
                  ],
                },
                { label: '少候片刻', actions: [] },
              ],
            },
          ],
          onFalse: [
            { type: 'dialogue', speaker: '令狐冲', companionId: 'linghu_chong', text: `哈哈！在思过崖闷虽闷了些，可与我同闯黑木崖总得先见识你的本事——待你先寻得至少 ${BALANCE.recruitment.linghuMinBooks} 部天书再来找我痛饮同行！` },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '令狐冲', companionId: 'linghu_chong', text: '独孤九剑在手，何惧黑木崖！' }],
    },
  ],

  recruit_cheng_lingsu: [
    {
      type: 'checkParty',
      companionId: 'cheng_lingsu',
      onFalse: [
        { type: 'dialogue', speaker: '程灵素', companionId: 'cheng_lingsu', text: '我是药王庄程灵素。江湖险恶，我随你们同行，也好照应伤病与奇毒。' },
        {
          type: 'choice',
          options: [
            {
              label: '多谢程姑娘！',
              actions: [
                {
                  type: 'recruit',
                  companionId: 'cheng_lingsu',
                  onSuccess: [{ type: 'setFlag', flag: 'recruited_cheng_lingsu', value: true }],
                },
              ],
            },
            { label: '改日再来拜访', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '程灵素', companionId: 'cheng_lingsu', text: '药囊已备齐，随时可出发。' }],
    },
  ],

  recruit_zhang_wuji: [
    {
      type: 'checkParty',
      companionId: 'zhang_wuji',
      onFalse: [
        {
          type: 'checkFlag',
          flag: 'book_12_done',
          onFalse: [
            { type: 'dialogue', speaker: '张无忌', companionId: 'zhang_wuji', text: '光明顶危在旦夕，成昆阴谋未破！请少侠先助我击败成昆，解此大劫再议同行。' },
          ],
          onTrue: [
            {
              type: 'checkMorality',
              op: 'gte',
              value: BALANCE.recruitment.zhangWujiMinMorality,
              onFalse: [
                { type: 'dialogue', speaker: '张无忌', companionId: 'zhang_wuji', text: `少侠虽有恩于明教，然行止尚欠正大光明。无忌愿与仁厚侠士同行（需道德 ≥ ${BALANCE.recruitment.zhangWujiMinMorality}）。` },
              ],
              onTrue: [
                {
                  type: 'checkBooks',
                  count: BALANCE.recruitment.zhangWujiMinBooks,
                  onFalse: [
                    { type: 'dialogue', speaker: '张无忌', companionId: 'zhang_wuji', text: `多谢少侠相助明教！教中事务千头万绪，待少侠集齐至少 ${BALANCE.recruitment.zhangWujiMinBooks} 部天书再来共赴华山大局！` },
                  ],
                  onTrue: [
                    { type: 'dialogue', speaker: '张无忌', companionId: 'zhang_wuji', text: '多谢少侠揭破成昆阴谋！无忌愿以九阳神功与乾坤大挪移相随，共护武林安宁！' },
                    {
                      type: 'choice',
                      options: [
                        {
                          label: '邀张教主同行！',
                          actions: [
                            {
                              type: 'recruit',
                              companionId: 'zhang_wuji',
                              onSuccess: [{ type: 'setFlag', flag: 'recruited_zhang_wuji', value: true }],
                            },
                          ],
                        },
                        { label: '稍后再议', actions: [] },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '张无忌', companionId: 'zhang_wuji', text: '明教上下定当与少侠同进共退！' }],
    },
  ],

  recruit_huang_rong: [
    {
      type: 'checkParty',
      companionId: 'huang_rong',
      onFalse: [
        {
          type: 'checkParty',
          companionId: 'guo_jing',
          onTrue: [
            { type: 'dialogue', speaker: '黄蓉', companionId: 'huang_rong', text: '靖哥哥也在队里呀！咯咯，那我更要一起闯荡江湖啦，有打狗棒法与软猬甲保驾呢！' },
            {
              type: 'choice',
              options: [
                {
                  label: '欢迎黄帮主！',
                  actions: [
                    {
                      type: 'recruit',
                      companionId: 'huang_rong',
                      onSuccess: [{ type: 'setFlag', flag: 'recruited_huang_rong', value: true }],
                    },
                  ],
                },
                { label: '暂时不用', actions: [] },
              ],
            },
          ],
          onFalse: [
            {
              type: 'checkFlag',
              flag: 'book_05_done',
              onTrue: [
                { type: 'dialogue', speaker: '黄蓉', companionId: 'huang_rong', text: '靖哥哥还没在队里呢！咯咯，先把靖哥哥请进队伍，我自然随他一起闯荡江湖！' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: '黄蓉', companionId: 'huang_rong', text: '咯咯，你这小虾米倒机灵，不过欧阳锋父子正在桃花岛捣乱呢！先把他们击退、请靖哥哥入队同行，我才跟你一起走。' },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '黄蓉', companionId: 'huang_rong', text: '靖哥哥也在队里就更好啦！' }],
    },
  ],

  recruit_xiaolongnv: [
    {
      type: 'checkParty',
      companionId: 'xiao_longnv',
      onFalse: [
        {
          type: 'checkFlag',
          flag: 'book_10_done',
          onFalse: [
            { type: 'dialogue', speaker: '小龙女', companionId: 'xiao_longnv', text: '金轮法王仍在绝情谷虎视眈眈，请先助过儿击退强敌，寻回安宁。' },
          ],
          onTrue: [
            {
              type: 'checkBooks',
              count: BALANCE.recruitment.xiaoLongnvMinBooks,
              onFalse: [
                { type: 'dialogue', speaker: '小龙女', companionId: 'xiao_longnv', text: `谷外风波险恶，待你集齐至少 ${BALANCE.recruitment.xiaoLongnvMinBooks} 部天书、足以自保之时，我再随你出谷。` },
              ],
              onTrue: [
                { type: 'dialogue', speaker: '小龙女', companionId: 'xiao_longnv', text: '多谢你助过儿寻回安宁，我愿随你离开绝情谷。' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: '请龙姑娘入队',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'xiao_longnv',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_xiaolongnv', value: true }],
                        },
                      ],
                    },
                    { label: '稍后再请', actions: [] },
                  ],
                },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '小龙女', companionId: 'xiao_longnv', text: '双剑合璧，不负江湖。' }],
    },
  ],

  // === 门派与支线 ===
  fuwei_event: [
    {
      type: 'checkFlag',
      flag: 'fuwei_done',
      onFalse: [
        { type: 'dialogue', speaker: '林平之', profile: 'lin_pingzhi', text: '青城派恶客登门强抢我林家镖局，少侠若肯出手相助，林家必有厚报！' },
        {
          type: 'choice',
          options: [
            { label: '拔刀相助！（道德+4）', actions: [{ type: 'startBattle', battleId: 'fuwei_bandits' }] },
            {
              label: '趁火打劫，强索辟邪剑谱（道德-8）',
              actions: [
                { type: 'changeMorality', delta: -8 },
                { type: 'giveItem', itemId: 'manual_bixie', qty: 1 },
                { type: 'setFlag', flag: 'fuwei_done', value: true },
                { type: 'dialogue', speaker: '林平之', profile: 'lin_pingzhi', text: '你……趁人之危！我林家记住今日之仇了！' },
              ],
            },
            { label: '冷眼旁观', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '林平之', profile: 'lin_pingzhi', text: '多谢少侠仗义解围，祖屋暗匣里藏着林家旧物。' }],
    },
  ],

  shaolin_event: [
    {
      type: 'checkMorality',
      op: 'gte',
      value: BALANCE.morality.righteousThreshold,
      onTrue: [
        {
          type: 'checkFlag',
          flag: 'shaolin_blessing_done',
          onFalse: [
            { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '阿弥陀佛！施主仁义名扬江湖，方丈特赐「九花玉露丸」一粒结个善缘。' },
            { type: 'giveItem', itemId: 'jiuhua_pill', qty: 1 },
            { type: 'setFlag', flag: 'shaolin_blessing_done', value: true },
          ],
        },
        { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '阿弥陀佛！少林罗汉阵随时欢迎施主切磋武学，亦可添香油广结善缘。' },
      ],
      onFalse: [
        {
          type: 'checkMorality',
          op: 'lt',
          value: BALANCE.morality.evilThreshold,
          onTrue: [
            { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '阿弥陀佛，施主杀气甚重，望早日回头向善！若执意试阵或捐香赎愆，老衲亦不阻拦。' },
          ],
          onFalse: [
            { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '阿弥陀佛！少林罗汉阵随时接受江湖少侠挑战，亦可借此磨砺武学。' },
          ],
        },
      ],
    },
    {
      type: 'checkSparringGate',
      gateId: 'shaolin_spar',
      onTooStrong: [
        {
          type: 'dialogue',
          speaker: '知客僧',
          profile: 'monk_guide',
          text: '阿弥陀佛，施主已臻绝顶之境，罗汉阵难再相助进益；若有意以武证禅，不妨往藏经阁请教扫地神僧。',
        },
        {
          type: 'choice',
          options: [
            {
              label: '添香油布施行善（50 两，道德+3）',
              actions: [
                {
                  type: 'spendSilver',
                  amount: 50,
                  onSuccess: [
                    { type: 'changeMorality', delta: 3 },
                    { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '阿弥陀佛，善哉善哉！施主功德无量，少林定当铭记。' },
                  ],
                  onFail: [
                    { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '心诚则灵，待施主手头宽裕再来布施亦不迟。' },
                  ],
                },
              ],
            },
            { label: '礼佛离开', actions: [] },
          ],
        },
      ],
      onAllowed: [
        {
          type: 'choice',
          options: [
            { label: '闯关切磋', actions: [{ type: 'startBattle', battleId: 'shaolin_spar' }] },
            {
              label: '添香油布施行善（50 两，道德+3）',
              actions: [
                {
                  type: 'spendSilver',
                  amount: 50,
                  onSuccess: [
                    { type: 'changeMorality', delta: 3 },
                    { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '阿弥陀佛，善哉善哉！施主功德无量，少林定当铭记。' },
                  ],
                  onFail: [
                    { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '心诚则灵，待施主手头宽裕再来布施亦不迟。' },
                  ],
                },
              ],
            },
            { label: '礼佛离开', actions: [] },
          ],
        },
      ],
    },
  ],

  wudang_event: [
    {
      type: 'checkSparringGate',
      gateId: 'wudang_spar',
      onTooWeak: [
        {
          type: 'dialogue',
          speaker: '张三丰',
          enemyProfile: 'zhang_sanfeng',
          text: '无量天尊，少侠根基尚浅，老道太极拳意恐伤着你。待队伍平均 Lv.12 或集齐 4 部天书再来切磋吧。',
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: '张三丰', enemyProfile: 'zhang_sanfeng', text: '少侠远道而来，可愿与老道试一试太极拳意？武林宗师皆有真气护体，寻常一招难以立克，切莫轻敌。若能领悟一二，定有所得。' },
        {
          type: 'choice',
          options: [
            { label: '向张真人讨教！', actions: [{ type: 'startBattle', battleId: 'wudang_spar' }] },
            { label: '改日再来请教', actions: [] },
          ],
        },
      ],
    },
  ],

  huashan_sect_event: [
    { type: 'dialogue', speaker: '华山弟子', profile: 'huashan_disciple', text: '令狐师兄在西边「思过崖」面壁，风老前辈也在那里指点剑法。集齐十四天书后请直登北方「华山圣堂」——然华山论剑宗师联手凶险万分，若失道寡助更如临绝境，切记携得力同伴共赴！' },
  ],

  feng_qingyang_event: [
    {
      type: 'checkSparringGate',
      gateId: 'feng_qingyang_spar',
      onTooWeak: [
        {
          type: 'dialogue',
          speaker: '风清扬',
          enemyProfile: 'feng_qingyang',
          text: '娃娃火候未到，接不住老夫剑招。待平均 Lv.10、集齐 3 部天书，或邀令狐冲同行再来思过崖！',
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: '风清扬', enemyProfile: 'feng_qingyang', text: '想学「独孤九剑」？先接老夫几招再说！' },
        {
          type: 'choice',
          options: [
            { label: '请前辈赐招！', actions: [{ type: 'startBattle', battleId: 'feng_qingyang_spar' }] },
            {
              label: '请教修炼之道',
              actions: [
                {
                  type: 'dialogue',
                  speaker: '风清扬',
                  enemyProfile: 'feng_qingyang',
                  text: '练武须懂变通：秘籍修炼进度只在战后结算，不拘泥于战中使哪一招。你大可挂着想练的秘籍，实战照旧用最顺手的绝学速战速决！',
                },
                {
                  type: 'dialogue',
                  speaker: '风清扬',
                  enemyProfile: 'feng_qingyang',
                  text: '此外，修炼《凌波微步》等轻功秘籍能永久提升轻功，既抢先手又增战阵移动格数（最高 6 格）。人物满级后仍可继续修习各门秘籍，河洛客栈、少林寺、桃花岛、思过崖与武当山皆可反复切磋练功。',
                },
              ],
            },
            { label: '暂且告退', actions: [] },
          ],
        },
      ],
    },
  ],

  leigu_event: [
    {
      type: 'checkFlag',
      flag: 'leigu_done',
      onFalse: [
        {
          type: 'checkMorality',
          op: 'lt',
          value: BALANCE.morality.evilThreshold,
          onTrue: [
            { type: 'dialogue', speaker: '苏星河', profile: 'su_xinghe', text: '你虽强破珍珑棋局，却行事狠辣！正宗绝学不便轻授，这册「毒经」与「黑玉断续膏」且拿去吧。' },
            { type: 'giveItem', itemId: 'manual_poison', qty: 1 },
            { type: 'giveItem', itemId: 'heiyu_ointment', qty: 1 },
            { type: 'setFlag', flag: 'leigu_done', value: true },
          ],
          onFalse: [
            { type: 'dialogue', speaker: '苏星河', profile: 'su_xinghe', text: '你竟看破了珍珑棋局的一丝玄机！这本「六脉神剑谱」与珍贵灵药且收下，去助天下苍生吧。' },
            { type: 'giveItem', itemId: 'manual_six_meridian', qty: 1 },
            { type: 'giveItem', itemId: 'jiuhua_pill', qty: 2 },
            { type: 'changeMorality', delta: 3 },
            { type: 'setFlag', flag: 'leigu_done', value: true },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '苏星河', profile: 'su_xinghe', text: '逍遥派绝学博大精深，少侠善加运用。' }],
    },
  ],

  pili_event: [
    {
      type: 'checkFlag',
      flag: 'pili_done',
      onFalse: [
        { type: 'dialogue', speaker: '孔八拉', profile: 'pili_master', text: '欢迎光临霹雳堂！送你几枚「霹雳弹」防身，关键时刻炸得敌人措手不及！' },
        { type: 'giveItem', itemId: 'pili_bomb', qty: 4 },
        { type: 'setFlag', flag: 'pili_done', value: true },
      ],
      onTrue: [{ type: 'dialogue', speaker: '孔八拉', profile: 'pili_master', text: '需要火器随时来霹雳堂。' }],
    },
  ],

  binghuo_event: [
    {
      type: 'checkFlag',
      flag: 'binghuo_done',
      onFalse: [
        { type: 'dialogue', speaker: '谢逊', profile: 'xie_xun', text: '哈哈！你既能远渡重洋来到冰火岛，这把屠龙宝刀就放在旁边宝匣中，替老夫好好照看无忌！' },
        { type: 'changeMorality', delta: 3 },
        { type: 'setFlag', flag: 'binghuo_done', value: true },
      ],
      onTrue: [{ type: 'dialogue', speaker: '谢逊', profile: 'xie_xun', text: '光明顶上定有一场恶战，万事小心！' }],
    },
  ],

  saodi_spar_event: [
    {
      type: 'checkSparringGate',
      gateId: 'saodi_spar',
      onTooWeak: [
        {
          type: 'dialogue',
          speaker: '扫地僧',
          enemyProfile: 'saodi_monk',
          text: '阿弥陀佛。施主佛缘未熟、内力尚薄，待平均 Lv.12、集齐 4 部天书，或与虚竹小师傅同来，再以武证禅不迟。',
        },
      ],
      onAllowed: [
        {
          type: 'dialogue',
          speaker: '扫地僧',
          enemyProfile: 'saodi_monk',
          text: '阿弥陀佛。施主武学已有小成，若愿以武证禅、切磋印证，老衲随时奉陪。',
        },
        {
          type: 'choice',
          options: [
            { label: '向扫地神僧请教！', actions: [{ type: 'startBattle', battleId: 'saodi_spar' }] },
            { label: '阿弥陀佛，暂不打扰', actions: [] },
          ],
        },
      ],
    },
  ],

  zuoyou_event: [
    {
      type: 'checkFlag',
      flag: 'zuoyou_given',
      onFalse: [
        { type: 'dialogue', speaker: '周伯通', profile: 'zhou_botong', text: '好玩好玩！我自创的「左右互搏术」送你啦！不过聪明人学不会，只有资质低于 45 的憨直小子才能练成哦！' },
        { type: 'giveItem', itemId: 'manual_zuoyou', qty: 1 },
        { type: 'setFlag', flag: 'zuoyou_given', value: true },
      ],
      onTrue: [
        { type: 'dialogue', speaker: '周伯通', profile: 'zhou_botong', text: '左手画方，右手画圆，嘿嘿！陪老顽童拆几招解解闷吧！' },
        {
          type: 'choice',
          options: [
            { label: '和老顽童过两招！', actions: [{ type: 'startBattle', battleId: 'zhou_botong_spar' }] },
            { label: '改日再陪你玩', actions: [] },
          ],
        },
      ],
    },
  ],

  // === 十四天书主线任务 (book_01 .. book_14) ===
  book_01_event: [
    {
      type: 'checkFlag',
      flag: 'book_01_done',
      onFalse: [
        { type: 'dialogue', speaker: '苗人凤', enemyProfile: 'miao_renfeng', text: '恶医阎基盗走我与胡兄秘闻，还想下毒谋害！少侠若肯替苗某击败阎基，我便将《飞狐外传》与「闯王军刀」相赠！' },
        {
          type: 'choice',
          options: [
            { label: '替苗大侠擒下阎基！', actions: [{ type: 'startBattle', battleId: 'book_01_battle' }] },
            { label: '暂且离开', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '苗人凤', enemyProfile: 'miao_renfeng', text: '持「闯王军刀」北上闯王宝藏，自能寻得下一部天书。' }],
    },
  ],

  book_02_event: [
    {
      type: 'checkFlag',
      flag: 'book_02_done',
      onFalse: [
        {
          type: 'checkItem',
          itemId: 'chuangwang_blade',
          onTrue: [
            { type: 'dialogue', speaker: '田归农', enemyProfile: 'tian_guinong', text: '哼！想夺闯王宝藏与《雪山飞狐》？先问问我田归农手中长剑！' },
            { type: 'startBattle', battleId: 'book_02_battle' },
          ],
          onFalse: [
            { type: 'dialogue', speaker: '田归农', enemyProfile: 'tian_guinong', text: '没有「闯王军刀」，谁也休想打开闯王宝藏！（提示：先去苗人凤居获取军刀）' },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '山洞石壁', profile: 'stone_statue', text: '《雪山飞狐》已入囊中。' }],
    },
  ],

  book_03_event: [
    {
      type: 'checkFlag',
      flag: 'book_03_done',
      onFalse: [
        { type: 'dialogue', speaker: '血刀老祖', enemyProfile: 'xuedao_laozu', text: '桀桀桀！唐诗山洞里的《连城诀》归老祖我了，小子想抢就拿命来换！' },
        {
          type: 'choice',
          options: [
            { label: '除魔卫道！', actions: [{ type: 'startBattle', battleId: 'book_03_battle' }] },
            { label: '暂避锋芒', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '石壁', profile: 'stone_statue', text: '血刀老祖已败，《连城诀》已收集。' }],
    },
  ],

  book_04_event: [
    {
      type: 'checkFlag',
      flag: 'book_04_done',
      onFalse: [
        { type: 'dialogue', speaker: '慕容复', enemyProfile: 'murong_fu', text: '大燕复国大业近在眼前！你们想拿走《天龙八部》？我和大轮明王绝不答应！' },
        {
          type: 'choice',
          options: [
            { label: '破他复国执念！', actions: [{ type: 'startBattle', battleId: 'book_04_battle' }] },
            { label: '稍作整顿', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '慕容复', enemyProfile: 'murong_fu', text: '罢了……天意如此。' }],
    },
  ],

  book_05_event: [
    {
      type: 'checkFlag',
      flag: 'book_05_done',
      onFalse: [
        { type: 'dialogue', speaker: '郭靖', companionId: 'guo_jing', text: '少侠来得正好！西毒欧阳锋父子又在桃花岛捣乱，助我击退他们，我便奉上《射雕英雄传》；若少侠仁义兼备、历练足够，郭某自愿同行！' },
        {
          type: 'choice',
          options: [
            { label: '挺身击退欧阳锋！', actions: [{ type: 'startBattle', battleId: 'book_05_battle' }] },
            { label: '先作准备', actions: [] },
          ],
        },
      ],
      onTrue: [
        {
          type: 'checkParty',
          companionId: 'guo_jing',
          onFalse: [
            {
              type: 'checkMorality',
              op: 'gte',
              value: BALANCE.recruitment.guoJingMinMorality,
              onFalse: [
                { type: 'dialogue', speaker: '郭靖', companionId: 'guo_jing', text: `侠之大者，为国为民。郭某平生最重仁义德行，待少侠多行侠义再来相邀吧（需道德 ≥ ${BALANCE.recruitment.guoJingMinMorality}）。` },
              ],
              onTrue: [
                {
                  type: 'checkBooks',
                  count: BALANCE.recruitment.guoJingMinBooks,
                  onFalse: [
                    { type: 'dialogue', speaker: '郭靖', companionId: 'guo_jing', text: `多谢少侠击退西毒！只是桃花岛尚须镇守，待少侠再历练一番、集齐至少 ${BALANCE.recruitment.guoJingMinBooks} 部天书再来并肩闯荡！` },
                  ],
                  onTrue: [
                    { type: 'dialogue', speaker: '郭靖', companionId: 'guo_jing', text: '侠之大者，为国为民。少侠若需相助，郭某随时愿再同行！' },
                    {
                      type: 'choice',
                      options: [
                        {
                          label: '请郭大侠入队！',
                          actions: [
                            {
                              type: 'recruit',
                              companionId: 'guo_jing',
                              onSuccess: [{ type: 'setFlag', flag: 'recruited_guo_jing', value: true }],
                            },
                          ],
                        },
                        { label: '改日再来', actions: [] },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
          onTrue: [{ type: 'dialogue', speaker: '郭靖', companionId: 'guo_jing', text: '侠之大者，为国为民。' }],
        },
      ],
    },
  ],

  book_06_event: [
    {
      type: 'checkFlag',
      flag: 'book_06_done',
      onFalse: [
        { type: 'dialogue', speaker: '高昌守卫', enemyProfile: 'gaochang_guardian', text: '闯入高昌迷宫者，唯有胜过我们，方可取走《白马啸西风》！' },
        {
          type: 'choice',
          options: [
            { label: '请赐教！', actions: [{ type: 'startBattle', battleId: 'book_06_battle' }] },
            { label: '退出', actions: [] },
          ],
        },
      ],
      onTrue: [
        {
          type: 'checkFlag',
          flag: 'gaochang_secret_opened',
          onFalse: [
            {
              type: 'checkItem',
              itemId: 'goat_scroll',
              onTrue: [
                { type: 'removeItem', itemId: 'goat_scroll', qty: 1 },
                { type: 'setFlag', flag: 'gaochang_secret_opened', value: true },
                { type: 'giveItem', itemId: 'heiyu_ointment', qty: 2 },
                { type: 'giveItem', itemId: 'tianwang_pill', qty: 1 },
                { type: 'dialogue', speaker: '高昌守卫', enemyProfile: 'gaochang_guardian', text: '竟是高昌残卷！暗室机关已为你开启，这批大漠秘药请收下吧！' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: '高昌守卫', enemyProfile: 'gaochang_guardian', text: '《白马啸西风》已归少侠。若在石室古匣找到「高昌残卷」，还可开启秘库暗格。' },
              ],
            },
          ],
          onTrue: [
            { type: 'dialogue', speaker: '高昌守卫', enemyProfile: 'gaochang_guardian', text: '高昌秘库已尽数相赠，愿少侠一路顺风！' },
          ],
        },
      ],
    },
  ],

  book_07_event: [
    {
      type: 'checkFlag',
      flag: 'book_07_done',
      onFalse: [
        { type: 'dialogue', speaker: '洪安通', enemyProfile: 'hong_antong', text: '敢闯我神龙岛！还请来星宿老怪助阵，今日定让你有来无回！' },
        {
          type: 'choice',
          options: [
            { label: '迎战神龙教！', actions: [{ type: 'startBattle', battleId: 'book_07_battle' }] },
            { label: '暂退', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '神龙碑', profile: 'stone_statue', text: '神龙岛已平定，《鹿鼎记》到手。' }],
    },
  ],

  book_08_event: [
    {
      type: 'checkFlag',
      flag: 'book_08_done',
      onFalse: [
        { type: 'dialogue', speaker: '东方不败', enemyProfile: 'dongfang_bubai', text: '日出东方，唯我不败！能走到黑木崖的人不多，接得下我手中绣花针，便给你《笑傲江湖》！' },
        {
          type: 'choice',
          options: [
            { label: '全力一战！', actions: [{ type: 'startBattle', battleId: 'book_08_battle' }] },
            { label: '容我整备', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '黑木崖', profile: 'stone_statue', text: '笑傲江湖，曲终人散。' }],
    },
  ],

  book_09_event: [
    {
      type: 'checkFlag',
      flag: 'book_09_done',
      onFalse: [
        { type: 'dialogue', speaker: '香香公主', profile: 'kasli', text: '少侠救命！清军先锋正围攻我回族部落，请助我们守护家园与《书剑恩仇录》！' },
        {
          type: 'choice',
          options: [
            { label: '拔刀相助！', actions: [{ type: 'startBattle', battleId: 'book_09_battle' }] },
            { label: '稍后再来', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '香香公主', profile: 'kasli', text: '多谢少侠大恩大德！' }],
    },
  ],

  book_10_event: [
    {
      type: 'checkFlag',
      flag: 'book_10_done',
      onFalse: [
        { type: 'dialogue', speaker: '杨过', companionId: 'yang_guo', text: '金轮法王追至绝情谷！少侠助我与姑姑击退法王，《神雕侠侣》双手奉上！' },
        {
          type: 'choice',
          options: [
            { label: '迎战金轮法王！', actions: [{ type: 'startBattle', battleId: 'book_10_battle' }] },
            { label: '先作准备', actions: [] },
          ],
        },
      ],
      onTrue: [
        {
          type: 'checkFlag',
          flag: 'yang_guo_cured',
          onFalse: [
            {
              type: 'checkItem',
              itemId: 'duanchang_herb',
              onTrue: [
                { type: 'removeItem', itemId: 'duanchang_herb', qty: 1 },
                { type: 'setFlag', flag: 'yang_guo_cured', value: true },
                { type: 'changeMorality', delta: 4 },
                { type: 'giveItem', itemId: 'tianwang_pill', qty: 1 },
                { type: 'dialogue', speaker: '杨过', companionId: 'yang_guo', text: '多谢兄弟寻来「断肠草」！情花余毒已解，这份天王保命丹请收下！' },
              ],
            },
          ],
        },
        {
          type: 'checkParty',
          companionId: 'yang_guo',
          onFalse: [
            {
              type: 'checkBooks',
              count: BALANCE.recruitment.yangGuoMinBooks,
              onFalse: [
                { type: 'dialogue', speaker: '杨过', companionId: 'yang_guo', text: `多谢兄弟助我击退金轮法王！我与姑姑刚得重逢，待兄弟集齐至少 ${BALANCE.recruitment.yangGuoMinBooks} 部天书、江湖历练更深时，我必提玄铁重剑相随！` },
              ],
              onTrue: [
                { type: 'dialogue', speaker: '杨过', companionId: 'yang_guo', text: '十六年之约已圆，多谢兄弟！若还要闯荡江湖，随时叫我同去！' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: '杨兄请再入队！',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'yang_guo',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_yang_guo', value: true }],
                        },
                      ],
                    },
                    { label: '改日再聚', actions: [] },
                  ],
                },
              ],
            },
          ],
          onTrue: [{ type: 'dialogue', speaker: '杨过', companionId: 'yang_guo', text: '十六年之约已圆，多谢兄弟！' }],
        },
      ],
    },
  ],

  book_11_event: [
    {
      type: 'checkFlag',
      flag: 'book_11_done',
      onFalse: [
        { type: 'dialogue', speaker: '龙岛主', enemyProfile: 'longmu_master', text: '既持赏善罚恶令登岛，便来领教我兄弟二人的《太玄经》！胜者自可取走《侠客行》！' },
        {
          type: 'choice',
          options: [
            { label: '请二位岛主指教！', actions: [{ type: 'startBattle', battleId: 'book_11_battle' }] },
            { label: '稍后再来', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '龙岛主', enemyProfile: 'longmu_master', text: '太玄经后继有人，善哉善哉！' }],
    },
  ],

  book_12_event: [
    {
      type: 'checkFlag',
      flag: 'book_12_done',
      onFalse: [
        { type: 'dialogue', speaker: '成昆', enemyProfile: 'cheng_kun', text: '六大派与明教斗得两败俱伤，光明顶终归我手！想救明教拿《倚天屠龙记》？休想！' },
        {
          type: 'choice',
          options: [
            { label: '揭破阴谋，决战光明顶！', actions: [{ type: 'startBattle', battleId: 'book_12_battle' }] },
            { label: '稍后再战', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '光明顶', profile: 'stone_statue', text: '倚天屠龙，正义长存。' }],
    },
  ],

  book_13_event: [
    {
      type: 'checkFlag',
      flag: 'book_13_done',
      onFalse: [
        { type: 'dialogue', speaker: '袁承志', enemyProfile: 'yuan_chengzhi', text: '金蛇郎君遗宝便在此处，少侠可愿与袁某较量一招？胜后《碧血剑》双手奉上！' },
        {
          type: 'choice',
          options: [
            { label: '请袁兄赐教！', actions: [{ type: 'startBattle', battleId: 'book_13_battle' }] },
            { label: '改日再来', actions: [] },
          ],
        },
      ],
      onTrue: [
        {
          type: 'checkParty',
          companionId: 'yuan_chengzhi',
          onFalse: [
            {
              type: 'checkBooks',
              count: BALANCE.recruitment.yuanChengzhiMinBooks,
              onFalse: [
                { type: 'dialogue', speaker: '袁承志', companionId: 'yuan_chengzhi', text: `少侠剑意凌厉，佩服！待集齐至少 ${BALANCE.recruitment.yuanChengzhiMinBooks} 部天书，袁某便随你同行！` },
              ],
              onTrue: [
                { type: 'dialogue', speaker: '袁承志', companionId: 'yuan_chengzhi', text: '少侠豪气干云，袁某愿执金蛇剑并肩同行！' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: '邀袁兄入队！',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'yuan_chengzhi',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_yuan_chengzhi', value: true }],
                        },
                      ],
                    },
                    { label: '改日再聚', actions: [] },
                  ],
                },
              ],
            },
          ],
          onTrue: [{ type: 'dialogue', speaker: '袁承志', companionId: 'yuan_chengzhi', text: '金蛇剑在手，随时准备出发！' }],
        },
      ],
    },
  ],

  book_14_event: [
    {
      type: 'checkFlag',
      flag: 'book_14_done',
      onFalse: [
        { type: 'dialogue', speaker: '萧中慧', enemyProfile: 'yuanyang_guard', text: '鸳鸯刀的秘密乃是「仁者无敌」！少侠接我几招夫妻刀法，便可领走《鸳鸯刀》！' },
        {
          type: 'choice',
          options: [
            { label: '讨教夫妻刀法！', actions: [{ type: 'startBattle', battleId: 'book_14_battle' }] },
            { label: '先作整顿', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '萧中慧', enemyProfile: 'yuanyang_guard', text: '仁者无敌，愿少侠早日功成！' }],
    },
  ],

  // === 华山论剑 & 圣堂 ===
  sacred_hall_event: [
    {
      type: 'checkBooks',
      count: 14,
      onFalse: [
        { type: 'dialogue', speaker: '圣堂石碑', profile: 'stone_statue', text: '十四部天书尚未集齐，圣堂之门紧闭。\n请继续游历江湖集齐「飞雪连天射白鹿，笑书神侠倚碧鸳」后再登华山绝顶！' },
      ],
      onTrue: [
        {
          type: 'checkMorality',
          op: 'gte',
          value: BALANCE.morality.righteousThreshold,
          onTrue: [
            {
              type: 'announceSummit',
              battleId: 'huashan_summit_righteous',
              speaker: '圣堂石碑',
              profile: 'stone_statue',
              textTemplate: '十四天书齐聚，正气贯苍穹！\n{bosses}联袂阻道——请开启「正道除魔」终局之战！',
            },
            {
              type: 'choice',
              options: [
                { label: '开启华山论剑 · 正道除魔！', actions: [{ type: 'startBattle', battleId: 'huashan_summit_righteous' }] },
                { label: '再整顿一下队伍', actions: [] },
              ],
            },
          ],
          onFalse: [
            {
              type: 'checkMorality',
              op: 'lt',
              value: BALANCE.morality.evilThreshold,
              onTrue: [
                {
                  type: 'announceSummit',
                  battleId: 'huashan_summit_evil',
                  speaker: '圣堂石碑',
                  profile: 'stone_statue',
                  textTemplate: '十四天书齐聚，煞气冲霄汉！\n{bosses}齐集绝顶围剿——请开启「群侠围剿」终局之战！',
                },
                {
                  type: 'choice',
                  options: [
                    { label: '开启华山论剑 · 迎战群侠！', actions: [{ type: 'startBattle', battleId: 'huashan_summit_evil' }] },
                    { label: '再整顿一下队伍', actions: [] },
                  ],
                },
              ],
              onFalse: [
                {
                  type: 'announceSummit',
                  battleId: 'huashan_summit_battle',
                  speaker: '圣堂石碑',
                  profile: 'stone_statue',
                  textTemplate: '光芒万丈！十四部天书已齐聚华山圣堂！\n{bosses}静候绝顶！唯有通过「华山论剑 · 群雄争霸」最终考验，方可开启时空之门返回故乡！',
                },
                {
                  type: 'choice',
                  options: [
                    { label: '开启华山论剑最终战！', actions: [{ type: 'startBattle', battleId: 'huashan_summit_battle' }] },
                    { label: '再整顿一下队伍', actions: [] },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  // === 新增核心地标（#53） ===
  beichou_talk: [
    { type: 'dialogue', speaker: '北丑', profile: 'beichou', text: '嘿嘿，南贤居那老头子管中原，北地冰天雪地的江湖秘闻，自然归我北丑管！明码标价，童叟无欺！' },
    {
      type: 'choice',
      options: [
        {
          label: '购买前期天书精准情报（80 两）',
          actions: [{ type: 'buyBookIntel', tier: 'early', speaker: '北丑', profile: 'beichou' }],
        },
        {
          label: '购买中期天书精准情报（140 两）',
          actions: [{ type: 'buyBookIntel', tier: 'mid', speaker: '北丑', profile: 'beichou' }],
        },
        {
          label: '购买后期天书精准情报（220 两）',
          actions: [{ type: 'buyBookIntel', tier: 'late', speaker: '北丑', profile: 'beichou' }],
        },
        {
          label: '选购北丑限量稀货',
          actions: [
            {
              type: 'choice',
              prompt: '每样稀货老夫只藏了一份，买定离手！',
              options: [
                {
                  label: '天王保命丹 ×2（260 两 · 限购）',
                  actions: [
                    {
                      type: 'checkFlag',
                      flag: 'beichou_bought_tianwang',
                      onTrue: [{ type: 'dialogue', speaker: '北丑', profile: 'beichou', text: '这批天王保命丹已卖给你啦，老夫手里可没多余的了。' }],
                      onFalse: [
                        {
                          type: 'spendSilver',
                          amount: BALANCE.intel.rareGoods.tianwangPillPrice,
                          onSuccess: [
                            { type: 'setFlag', flag: 'beichou_bought_tianwang', value: true },
                            { type: 'giveItem', itemId: 'tianwang_pill', qty: 2 },
                            { type: 'dialogue', speaker: '北丑', profile: 'beichou', text: '成交！这两粒保命丹关键时刻能救你一命！' },
                          ],
                          onFail: [{ type: 'dialogue', speaker: '北丑', profile: 'beichou', text: '银两不够，老夫可不赊账！' }],
                        },
                      ],
                    },
                  ],
                },
                {
                  label: '生生造化丹 ×2（220 两 · 限购）',
                  actions: [
                    {
                      type: 'checkFlag',
                      flag: 'beichou_bought_shengsheng',
                      onTrue: [{ type: 'dialogue', speaker: '北丑', profile: 'beichou', text: '生生造化丹已经售罄啦！' }],
                      onFalse: [
                        {
                          type: 'spendSilver',
                          amount: BALANCE.intel.rareGoods.shengshengPillPrice,
                          onSuccess: [
                            { type: 'setFlag', flag: 'beichou_bought_shengsheng', value: true },
                            { type: 'giveItem', itemId: 'shengsheng_pill', qty: 2 },
                            { type: 'dialogue', speaker: '北丑', profile: 'beichou', text: '拿好！两粒生生造化丹，气血内力体力皆可大补！' },
                          ],
                          onFail: [{ type: 'dialogue', speaker: '北丑', profile: 'beichou', text: '银两不够，老夫可不赊账！' }],
                        },
                      ],
                    },
                  ],
                },
                {
                  label: '霹雳弹 ×6（180 两 · 限购）',
                  actions: [
                    {
                      type: 'checkFlag',
                      flag: 'beichou_bought_pili',
                      onTrue: [{ type: 'dialogue', speaker: '北丑', profile: 'beichou', text: '霹雳弹库存早空了，少侠另择他物吧。' }],
                      onFalse: [
                        {
                          type: 'spendSilver',
                          amount: BALANCE.intel.rareGoods.piliBombPackPrice,
                          onSuccess: [
                            { type: 'setFlag', flag: 'beichou_bought_pili', value: true },
                            { type: 'giveItem', itemId: 'pili_bomb', qty: 6 },
                            { type: 'dialogue', speaker: '北丑', profile: 'beichou', text: '小心轻放！这六枚霹雳弹够炸翻一片强敌了！' },
                          ],
                          onFail: [{ type: 'dialogue', speaker: '北丑', profile: 'beichou', text: '银两不够，老夫可不赊账！' }],
                        },
                      ],
                    },
                  ],
                },
                {
                  label: '冰魄银针 ×6（140 两 · 限购）',
                  actions: [
                    {
                      type: 'checkFlag',
                      flag: 'beichou_bought_bingpo',
                      onTrue: [{ type: 'dialogue', speaker: '北丑', profile: 'beichou', text: '冰魄银针已经卖光啦！' }],
                      onFalse: [
                        {
                          type: 'spendSilver',
                          amount: BALANCE.intel.rareGoods.bingpoNeedlePackPrice,
                          onSuccess: [
                            { type: 'setFlag', flag: 'beichou_bought_bingpo', value: true },
                            { type: 'giveItem', itemId: 'bingpo_needle', qty: 6 },
                            { type: 'dialogue', speaker: '北丑', profile: 'beichou', text: '拿去吧！冰魄银针见血封喉，切莫伤了自己！' },
                          ],
                          onFail: [{ type: 'dialogue', speaker: '北丑', profile: 'beichou', text: '银两不够，老夫可不赊账！' }],
                        },
                      ],
                    },
                  ],
                },
                { label: '返回', actions: [] },
              ],
            },
          ],
        },
        {
          label: '顺道听听免费传闻',
          actions: [{ type: 'showRumor', speaker: '北丑', profile: 'beichou' }],
        },
        {
          label: '打听江湖人物去向',
          actions: [{ type: 'showWhereabouts', speaker: '北丑', profile: 'beichou' }],
        },
        {
          label: '告辞',
          actions: [],
        },
      ],
    },
  ],

  xueshan_sect_event: [
    {
      type: 'checkFlag',
      flag: 'book_04_done',
      onFalse: [
        { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '此乃西域雪山大轮寺。大轮明王近来南下姑苏燕子坞论武尚未归寺，少侠可先与本寺护法番僧切磋，胜后可堂堂正正参详经匣。' },
        {
          type: 'choice',
          options: [
            { label: '请护法番僧赐教！', actions: [{ type: 'startBattle', battleId: 'xueshan_monk_spar' }] },
            { label: '暂且告辞', actions: [] },
          ],
        },
      ],
      onTrue: [
        { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '大轮明王已自燕子坞归寺闭关。若少侠愿与明王印证密宗武学，胜后可堂堂正正参详经匣。' },
        {
          type: 'choice',
          options: [
            { label: '请大轮明王赐教！', actions: [{ type: 'startBattle', battleId: 'xueshan_spar' }] },
            { label: '暂且告辞', actions: [] },
          ],
        },
      ],
    },
  ],

  motian_cliff_event: [
    { type: 'dialogue', speaker: '石崖刻字', profile: 'stone_statue', text: '峭壁云深，崖顶隐约留有「玄铁令」旧痕，江湖奇遇正待有缘之人。' },
  ],

  shendiao_cave_event: [
    {
      type: 'checkParty',
      companionId: 'yang_guo',
      onTrue: [
        {
          type: 'checkFlag',
          flag: 'yang_guo_cured',
          onFalse: [
            {
              type: 'checkItem',
              itemId: 'duanchang_herb',
              onTrue: [
                { type: 'removeItem', itemId: 'duanchang_herb', qty: 1 },
                { type: 'setFlag', flag: 'yang_guo_cured', value: true },
                { type: 'changeMorality', delta: 4 },
                { type: 'giveItem', itemId: 'tianwang_pill', qty: 1 },
                { type: 'dialogue', speaker: '杨过', companionId: 'yang_guo', text: '没想到重访剑冢之际，兄弟已寻来「断肠草」！情花余毒已解，这份天王保命丹请收下！' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: '剑冢石碑', profile: 'stone_statue', text: '“纵横江湖三十余载，杀尽仇寇，败尽英雄……”剑魔独孤求败遗冢静立山谷之中。' },
              ],
            },
          ],
          onTrue: [
            { type: 'dialogue', speaker: '剑冢石碑', profile: 'stone_statue', text: '“纵横江湖三十余载，杀尽仇寇，败尽英雄……”剑魔独孤求败遗冢静立山谷之中。' },
          ],
        },
      ],
      onFalse: [
        { type: 'dialogue', speaker: '剑冢石碑', profile: 'stone_statue', text: '“纵横江湖三十余载，杀尽仇寇，败尽英雄……”剑魔独孤求败遗冢静立山谷之中。' },
      ],
    },
  ],

  wuliang_cave_event: [
    { type: 'dialogue', speaker: '琅嬛石壁', profile: 'stone_statue', text: '洞内清泉叮咚，玉像尘封，隐约可见昔年逍遥派轻功步法留下的痕迹。' },
  ],

  lingshe_island_event: [
    { type: 'dialogue', speaker: '灵蛇古碑', profile: 'stone_statue', text: '东海孤岛海风凛冽，草木森然，相传曾有西域奇人在此隐居。' },
  ],

  // === 核心主角入队与五绝轻量试炼（#57） ===
  huang_yaoshi_trial: [
    {
      type: 'checkSparringGate',
      gateId: 'huang_yaoshi_trial',
      onTooWeak: [
        {
          type: 'dialogue',
          speaker: '黄药师',
          enemyProfile: 'huang_yaoshi',
          text: '哼，桃花岛岂是寻常人来去自如之地？待击退西毒、平均 Lv.10 或集齐 4 部天书（或携靖儿蓉儿前来），老夫再指点你几招。',
        },
      ],
      onAllowed: [
        {
          type: 'checkFlag',
          flag: 'huang_yaoshi_trial_won',
          onFalse: [
            { type: 'dialogue', speaker: '黄药师', enemyProfile: 'huang_yaoshi', text: '哼，桃花岛岂是寻常人来去自如之地？既到了这里，便接黄某几招弹指神通！' },
            {
              type: 'choice',
              options: [
                { label: '请东邪前辈赐教！', actions: [{ type: 'startBattle', battleId: 'huang_yaoshi_trial' }] },
                { label: '晚辈暂不打扰', actions: [] },
              ],
            },
          ],
          onTrue: [
            {
              type: 'checkBooks',
              count: BALANCE.bosses.taohuaDuoMinBooks,
              onFalse: [
                { type: 'dialogue', speaker: '黄药师', enemyProfile: 'huang_yaoshi', text: '哼，桃花岛岂是寻常人来去自如之地？既到了这里，便接黄某几招弹指神通！' },
                {
                  type: 'choice',
                  options: [
                    { label: '请东邪前辈赐教！', actions: [{ type: 'startBattle', battleId: 'huang_yaoshi_trial' }] },
                    { label: '晚辈暂不打扰', actions: [] },
                  ],
                },
              ],
              onTrue: [
                { type: 'dialogue', speaker: '黄药师', enemyProfile: 'huang_yaoshi', text: '小友如今声震江湖，若嫌单独切磋不过瘾，老夫可唤来老顽童联手陪你玩玩！' },
                {
                  type: 'choice',
                  options: [
                    { label: '请东邪前辈赐教！', actions: [{ type: 'startBattle', battleId: 'huang_yaoshi_trial' }] },
                    { label: '挑战东邪与老顽童联手！', actions: [{ type: 'startBattle', battleId: 'taohua_duo_trial' }] },
                    { label: '晚辈暂不打扰', actions: [] },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],

  hong_qigong_trial: [
    {
      type: 'checkSparringGate',
      gateId: 'hong_qigong_trial',
      onTooWeak: [
        {
          type: 'dialogue',
          speaker: '洪七公',
          enemyProfile: 'hong_qigong',
          text: '嘿嘿，小娃娃火候还嫩着呢！待平均 Lv.10、集齐 3 部天书，或带郭靖黄蓉来请老叫化吃酒，再过招不迟！',
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: '洪七公', enemyProfile: 'hong_qigong', text: '嘿嘿，这客栈酒菜不错！小娃娃，陪老叫化过几招，首胜便传你打狗棒法秘籍！' },
        {
          type: 'choice',
          options: [
            { label: '向北丐前辈讨教！', actions: [{ type: 'startBattle', battleId: 'hong_qigong_trial' }] },
            { label: '改日再请前辈吃酒', actions: [] },
          ],
        },
      ],
    },
  ],

  lingshe_persian_event: [
    {
      type: 'checkFlag',
      flag: 'lingshe_done',
      onFalse: [
        { type: 'dialogue', speaker: '波斯风云使', enemyProfile: 'persian_envoy', text: '奉总教之命收回圣火令与屠龙刀！中原武林之人，速速束手就擒！' },
        {
          type: 'choice',
          options: [
            { label: '迎战波斯使者！', actions: [{ type: 'startBattle', battleId: 'lingshe_persian_battle' }] },
            { label: '暂避锋芒', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '波斯风云使', enemyProfile: 'persian_envoy', text: '中土豪杰果真名不虚传，圣火令归你保管便是。' }],
    },
  ],

  recruit_di_yun: [
    {
      type: 'checkParty',
      companionId: 'di_yun',
      onTrue: [{ type: 'dialogue', speaker: '狄云', companionId: 'di_yun', text: '有神照经护身，我会竭尽全力相助少侠！' }],
      onFalse: [
        {
          type: 'checkFlag',
          flag: 'book_03_done',
          onFalse: [{ type: 'dialogue', speaker: '狄云', companionId: 'di_yun', text: '血刀老祖凶狠无比，还请少侠先替雪山众人除掉这魔头！' }],
          onTrue: [
            {
              type: 'checkMorality',
              op: 'gte',
              value: BALANCE.recruitment.diYunMinMorality,
              onFalse: [{ type: 'dialogue', speaker: '狄云', companionId: 'di_yun', text: `我平生最恨阴险狡诈之徒，待少侠行得端正些再来叫我吧（需道德 ≥ ${BALANCE.recruitment.diYunMinMorality}）。` }],
              onTrue: [
                { type: 'dialogue', speaker: '狄云', companionId: 'di_yun', text: '多谢少侠铲除血刀老祖！狄云愿随你下山报恩！' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: '邀狄兄弟入队！',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'di_yun',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_di_yun', value: true }],
                        },
                      ],
                    },
                    { label: '暂且分别', actions: [] },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],

  recruit_shi_potian: [
    {
      type: 'checkParty',
      companionId: 'shi_potian',
      onTrue: [{ type: 'dialogue', speaker: '石破天', companionId: 'shi_potian', text: '大哥去哪里，狗杂种就陪你去哪里！' }],
      onFalse: [
        {
          type: 'checkFlag',
          flag: 'book_11_done',
          onFalse: [{ type: 'dialogue', speaker: '石破天', companionId: 'shi_potian', text: '我不太懂江湖规矩……听说侠客岛两位岛主武功可厉害啦，你若见着他们再叫我吧！' }],
          onTrue: [
            {
              type: 'checkBooks',
              count: BALANCE.recruitment.shiPotianMinBooks,
              onFalse: [{ type: 'dialogue', speaker: '石破天', companionId: 'shi_potian', text: `等你再多历练些、收齐 ${BALANCE.recruitment.shiPotianMinBooks} 部天书，我就跟你一起闯江湖！` }],
              onTrue: [
                { type: 'dialogue', speaker: '石破天', companionId: 'shi_potian', text: '你连龙木两位岛主都胜过了，真了不起！我和你一块儿走吧！' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: '邀石兄弟入队！',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'shi_potian',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_shi_potian', value: true }],
                        },
                      ],
                    },
                    { label: '改日再约', actions: [] },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
} satisfies Record<string, EventStep[]>;

export type EventId = keyof typeof EVENTS;
