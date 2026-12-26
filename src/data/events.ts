import type { BattleDef, EventStep } from '../types.ts';
import { BALANCE } from '../config/balance.ts';

export const BATTLES = {
  sparring_heluo: {
    id: 'sparring_heluo',
    name: '河洛客棧 · 切磋比試',
    arena: 'inn',
    enemies: ['inn_sparrer', 'bandit'],
    silverReward: 140,
    expReward: 120,
    isSparring: true,
    drops: [{ id: 'zhixue_cao', qty: 2 }, { id: 'xiaohuan_dan', qty: 1 }],
  },
  fuwei_bandits: {
    id: 'fuwei_bandits',
    name: '福威鏢局 · 擊退強敵',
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
    name: '少林寺 · 羅漢陣試煉',
    arena: 'temple',
    enemies: ['shaolin_monk', 'shaolin_monk'],
    silverReward: 180,
    expReward: 220,
    isSparring: true,
    onVictoryFlags: ['shaolin_spar_won'],
    firstClearDrops: [{ id: 'manual_yinyang_palm', qty: 1 }],
    drops: [{ id: 'xiaohuan_dan', qty: 3 }],
  },
  wudang_spar: {
    id: 'wudang_spar',
    name: '武當山 · 請教張三丰',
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
    name: '思過崖 · 劍宗試招',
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
    name: '桃花島 · 老頑童試招',
    arena: 'island',
    enemies: ['zhou_botong'],
    silverReward: 220,
    expReward: 300,
    isSparring: true,
    onVictoryFlags: ['zhou_botong_spar_won'],
    firstClearDrops: [{ id: 'manual_jiuyin', qty: 1 }],
    drops: [{ id: 'yuzhen_san', qty: 2 }],
  },
  saodi_spar: {
    id: 'saodi_spar',
    name: '少林寺 · 請教掃地僧',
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
    name: '桃花島 · 東邪試招',
    arena: 'island',
    enemies: ['huang_yaoshi'],
    silverReward: 280,
    expReward: 360,
    isSparring: true,
    firstClearDrops: [{ id: 'manual_tanzhi_finger', qty: 1 }, { id: 'jiuhua_pill', qty: 3 }],
    drops: [{ id: 'jiuhua_pill', qty: 1 }],
    onVictoryFlags: ['huang_yaoshi_trial_won'],
  },
  hong_qigong_trial: {
    id: 'hong_qigong_trial',
    name: '客棧 · 北丐試招',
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
    name: '靈蛇島 · 波斯風雲使',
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
    name: '大輪寺 · 密宗試招',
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
    name: '大輪寺 · 番僧試招',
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
    name: '桃花島 · 東邪頑童合璧',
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
    name: '苗人鳳居 · 惡醫閻基',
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
    name: '闖王寶藏 · 天龍門伏擊',
    arena: 'snow',
    enemies: ['tian_guinong', 'bully'],
    silverReward: 420,
    expReward: 280,
    drops: [{ id: 'book_02', qty: 1 }],
    onVictoryFlags: ['book_02_done'],
  },
  book_03_battle: {
    id: 'book_03_battle',
    name: '唐詩山洞 · 血刀老祖',
    arena: 'snow',
    enemies: ['xuedao_laozu', 'bandit'],
    silverReward: 400,
    expReward: 340,
    drops: [{ id: 'book_03', qty: 1 }, { id: 'manual_blood_blade', qty: 1 }],
    onVictoryFlags: ['book_03_done'],
  },
  book_04_battle: {
    id: 'book_04_battle',
    name: '燕子塢 · 決戰慕容復',
    arena: 'island',
    enemies: ['murong_fu', 'jiumozhi'],
    silverReward: 520,
    expReward: 420,
    drops: [{ id: 'book_04', qty: 1 }],
    onVictoryFlags: ['book_04_done'],
  },
  book_05_battle: {
    id: 'book_05_battle',
    name: '桃花島 · 西毒攪局',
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
    name: '高昌迷宮 · 大漠守衛',
    arena: 'desert',
    enemies: ['gaochang_guardian', 'gaochang_guardian'],
    silverReward: 360,
    expReward: 280,
    drops: [{ id: 'book_06', qty: 1 }],
    onVictoryFlags: ['book_06_done'],
  },
  book_07_battle: {
    id: 'book_07_battle',
    name: '神龍島 · 力戰洪安通',
    arena: 'island',
    enemies: ['hong_antong', 'ding_chunqiu'],
    silverReward: 560,
    expReward: 440,
    drops: [{ id: 'book_07', qty: 1 }],
    onVictoryFlags: ['book_07_done'],
  },
  book_08_battle: {
    id: 'book_08_battle',
    name: '黑木崖 · 決戰東方不敗',
    arena: 'cliff',
    enemies: ['dongfang_bubai', 'ren_woxing'],
    silverReward: 780,
    expReward: 620,
    drops: [{ id: 'book_08', qty: 1 }, { id: 'manual_xixing', qty: 1 }],
    onVictoryFlags: ['book_08_done'],
  },
  book_09_battle: {
    id: 'book_09_battle',
    name: '回族部落 · 擊退清軍',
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
    name: '絕情谷 · 迎戰金輪法王',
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
    name: '俠客島 · 龍木二島主',
    arena: 'island',
    enemies: ['longmu_master', 'mu_master'],
    silverReward: 800,
    expReward: 660,
    drops: [{ id: 'book_11', qty: 1 }],
    onVictoryFlags: ['book_11_done'],
  },
  book_12_battle: {
    id: 'book_12_battle',
    name: '光明頂 · 破混元霹靂手',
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
    name: '鴛鴦島 · 試刀蕭中慧',
    arena: 'island',
    enemies: ['yuanyang_guard'],
    silverReward: 320,
    expReward: 270,
    drops: [{ id: 'book_14', qty: 1 }],
    onVictoryFlags: ['book_14_done'],
  },
  huashan_summit_righteous: {
    id: 'huashan_summit_righteous',
    name: '華山論劍 · 正道除魔',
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
    name: '華山論劍 · 群俠圍剿',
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
    name: '華山論劍 · 群雄爭霸',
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
    { type: 'dialogue', speaker: '家傳木牌', profile: 'stone_statue', text: '“千里江湖行，休養再出發。”是否在此調息恢復全隊氣血與內力？' },
    {
      type: 'choice',
      options: [
        {
          label: '調息休息（免費）',
          actions: [
            { type: 'healParty' },
            { type: 'dialogue', speaker: '小蝦米', text: '睡了一覺，渾身舒坦，內力充盈！' },
          ],
        },
        { label: '暫不需要', actions: [] },
      ],
    },
  ],

  // === 南贤居 ===
  nanxian_talk: [
    {
      type: 'checkFlag',
      flag: 'nanxian_met',
      onFalse: [
        { type: 'dialogue', speaker: '南賢', profile: 'nanxian', text: '少俠終於醒了！你來自異世，唯有集齊《飛雪連天射白鹿，笑書神俠倚碧鴛》十四部天書，前往華山聖堂，方可歸返故鄉。' },
        { type: 'dialogue', speaker: '南賢', profile: 'nanxian', text: '老夫贈你「船契」一紙與「賞善罰惡令」一枚，憑此可渡東海訪桃花、神龍、靈蛇、俠客、鴛鴦、冰火諸島！先去右鄰河洛客棧找胡斐同行吧。' },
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
        { type: 'dialogue', speaker: '南賢', profile: 'nanxian', text: '十四天書散落大江南北，隨時可開啟「天書圖鑑」檢視傳聞線索。記住：你的「野球拳」若肯勤加修煉至第十級，威力天下無雙！' },
        {
          type: 'choice',
          options: [
            {
              label: '請前輩調理內息',
              actions: [
                { type: 'healParty' },
                { type: 'toast', text: '南賢為你調理內息，全隊恢復如初！' },
              ],
            },
            {
              label: '請教天書傳聞',
              actions: [{ type: 'showRumor', speaker: '南賢', profile: 'nanxian' }],
            },
            {
              label: '請教武學心得',
              actions: [
                {
                  type: 'dialogue',
                  speaker: '南賢',
                  profile: 'nanxian',
                  text: '裝備不同秘籍參戰升級，可永久增長不同底子：太玄經、九陽真經、乾坤大挪移、北冥神功這類內功重在氣血、內力與護體；拳掌劍刀與輕功秘籍，則各長攻防、輕功與造詣。',
                },
              ],
            },
            {
              label: '請教正邪路線指引',
              actions: [
                {
                  type: 'checkMorality',
                  op: 'gte',
                  value: BALANCE.morality.righteousThreshold,
                  onTrue: [
                    {
                      type: 'dialogue',
                      speaker: '南賢',
                      profile: 'nanxian',
                      text: '少俠正氣凜然，當前已踏入「正道」之路。華山論劍之時，東方不敗等魔頭必聯手阻道；若想買精準情報，可北上「北醜居」相詢。',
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
                          speaker: '南賢',
                          profile: 'nanxian',
                          text: '少俠行事凌厲，當前已入「邪道」之途。屆時華山絕頂必遭正道群俠圍剿；若有銀兩富餘，不妨北上「北醜居」購些精準情報與秘藥。',
                        },
                      ],
                      onFalse: [
                        {
                          type: 'dialogue',
                          speaker: '南賢',
                          profile: 'nanxian',
                          text: '少俠亦正亦邪，當前處於「中立」之境。道德 ≥60 為正道、<40 為邪道；若需精準天書座標與線索，可北上「北醜居」花銀購買。',
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              label: '打聽江湖人物去向',
              actions: [{ type: 'showWhereabouts', speaker: '南賢', profile: 'nanxian' }],
            },
            { label: '告辭', actions: [] },
          ],
        },
      ],
    },
  ],

  // === 客栈 ===
  inn_rest_heluo: [
    { type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '客官住店還是打尖？只需 20 兩銀子，保您精神抖擻！旁邊的胡大俠似乎在等有緣人呢。' },
    {
      type: 'choice',
      options: [
        {
          label: '住店休息（20 兩）',
          actions: [
            { type: 'spendSilver', amount: 20, onSuccess: [{ type: 'healParty' }, { type: 'toast', text: '一夜安眠，氣血內力盡數恢復！' }], onFail: [{ type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '客官，您的銀兩似乎不夠啦。' }] },
          ],
        },
        {
          label: '周濟江湖窮苦俠客（40 兩，道德+2）',
          actions: [
            {
              type: 'spendSilver',
              amount: 40,
              onSuccess: [
                { type: 'changeMorality', delta: 2 },
                { type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '客官真是仁義心腸！這幾位落魄俠士定會銘記大恩。' },
              ],
              onFail: [
                { type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '客官心意雖好，不過囊中銀兩似乎不夠四十兩呀。' },
              ],
            },
          ],
        },
        {
          label: '吃霸王餐強宿（免費回滿，道德-8）',
          actions: [
            { type: 'changeMorality', delta: -8 },
            { type: 'healParty' },
            { type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '大俠饒命！這頓酒菜房錢全算小的孝敬，您千萬別砸了小店！' },
            { type: 'toast', text: '吃飽喝足揚長而去，氣血內力盡數恢復（道德 -8）。' },
          ],
        },
        {
          label: '打聽江湖傳聞',
          actions: [{ type: 'showRumor', speaker: '店小二', profile: 'innkeeper' }],
        },
        { label: '我再轉轉', actions: [] },
      ],
    },
  ],

  inn_rest_yuelai: [
    { type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '悅來客棧四海馳名！20 兩歇一宿，全隊滿血滿內力。' },
    {
      type: 'choice',
      options: [
        {
          label: '歇宿一晚（20 兩）',
          actions: [
            { type: 'spendSilver', amount: 20, onSuccess: [{ type: 'healParty' }, { type: 'toast', text: '精神飽滿！' }], onFail: [{ type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '銀兩不足呀客官。' }] },
          ],
        },
        {
          label: '吃霸王餐強宿（免費回滿，道德-8）',
          actions: [
            { type: 'changeMorality', delta: -8 },
            { type: 'healParty' },
            { type: 'dialogue', speaker: '店小二', profile: 'innkeeper', text: '大俠饒命！這頓酒菜房錢全算小的孝敬，您千萬別砸了小店！' },
            { type: 'toast', text: '吃飽喝足揚長而去，氣血內力盡數恢復（道德 -8）。' },
          ],
        },
        {
          label: '打聽江湖傳聞',
          actions: [{ type: 'showRumor', speaker: '店小二', profile: 'innkeeper' }],
        },
        { label: '離開', actions: [] },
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
          text: '哈哈！少俠如今聲震武林，我這點三腳貓功夫哪敢再獻醜？還是留著筋骨去請教天下宗師吧！',
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: '江湖豪客', profile: 'inn_sparrer', text: '少俠好身手！可願與在下切磋一番？既能練拳，又有賞銀！' },
        {
          type: 'choice',
          options: [
            { label: '痛快一戰！', actions: [{ type: 'startBattle', battleId: 'sparring_heluo' }] },
            { label: '改日再戰', actions: [] },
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
        { type: 'dialogue', speaker: '胡斐', companionId: 'hu_fei', text: '在下胡斐。聽聞閣下欲尋十四天書、行俠仗義，胡某願隨你北上苗人鳳居，查明先父往事！' },
        {
          type: 'choice',
          options: [
            {
              label: '太好了，胡大哥請入隊！',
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
            { label: '日後再議', actions: [] },
          ],
        },
      ],
      onTrue: [
        { type: 'dialogue', speaker: '胡斐', companionId: 'hu_fei', text: '隨時出發，苗人鳳居就在北方雪域之南！' },
      ],
    },
  ],

  recruit_duan_yu: [
    {
      type: 'checkParty',
      companionId: 'duan_yu',
      onFalse: [
        { type: 'dialogue', speaker: '段譽', companionId: 'duan_yu', text: '小生大理段譽，願隨少俠遊歷江湖，順道去燕子塢拜會王姑娘！' },
        {
          type: 'choice',
          options: [
            {
              label: '邀段譽同行',
              actions: [
                {
                  type: 'recruit',
                  companionId: 'duan_yu',
                  onSuccess: [{ type: 'setFlag', flag: 'recruited_duan_yu', value: true }],
                },
              ],
            },
            { label: '暫不需要', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '段譽', companionId: 'duan_yu', text: '王姑娘還好嗎？我們快去燕子塢吧。' }],
    },
  ],

  recruit_tian_boguang: [
    {
      type: 'checkParty',
      companionId: 'tian_boguang',
      onFalse: [
        { type: 'dialogue', speaker: '田伯光', companionId: 'tian_boguang', text: '嘿嘿，少俠若是痛快人，不如一起喝酒闖江湖！不過正派君子大概嫌我名聲不好吧？' },
        {
          type: 'choice',
          options: [
            {
              label: '豪傑不論出身，入隊吧！',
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
                        { type: 'giveItem', itemId: 'manual_kuangfeng_blade', qty: 1 },
                        { type: 'setFlag', flag: 'recruited_tian_boguang', value: true },
                      ],
                    },
                  ],
                },
              ],
            },
            { label: '道不同不相為謀', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '田伯光', companionId: 'tian_boguang', text: '狂風刀法隨時為你開路！' }],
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
            { type: 'dialogue', speaker: '王語嫣', companionId: 'wang_yuyan', text: '小女子雖不會武藝，卻熟讀天下武學典籍，願在一旁指點諸位招式破綻（全隊攻防 +15%）。' },
            {
              type: 'choice',
              options: [
                {
                  label: '有勞王姑娘相助！',
                  actions: [
                    {
                      type: 'recruit',
                      companionId: 'wang_yuyan',
                      onSuccess: [{ type: 'setFlag', flag: 'recruited_wang_yuyan', value: true }],
                    },
                  ],
                },
                { label: '稍後再請', actions: [] },
              ],
            },
          ],
          onFalse: [
            {
              type: 'checkParty',
              companionId: 'duan_yu',
              onTrue: [
                { type: 'dialogue', speaker: '王語嫣', companionId: 'wang_yuyan', text: '原來是段公子引薦！小女子雖不會武藝，卻熟讀天下武學典籍，願在一旁指點諸位招式破綻（全隊攻防 +15%）。' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: '有勞王姑娘相助！',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'wang_yuyan',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_wang_yuyan', value: true }],
                        },
                      ],
                    },
                    { label: '稍後再請', actions: [] },
                  ],
                },
              ],
              onFalse: [
                { type: 'dialogue', speaker: '王語嫣', companionId: 'wang_yuyan', text: '表哥正在燕子塢議事，若無段公子引薦或先了結燕子塢之事，小女子不便擅離。' },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '王語嫣', companionId: 'wang_yuyan', text: '有我在，諸位只管放手施展！' }],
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
            { type: 'dialogue', speaker: '虛竹', companionId: 'xu_zhu', text: '阿彌陀佛，小僧虛竹。若施主心存善念，小僧願隨行護法。' },
            {
              type: 'choice',
              options: [
                {
                  label: '請虛竹小師父同行',
                  actions: [
                    {
                      type: 'recruit',
                      companionId: 'xu_zhu',
                      onSuccess: [{ type: 'setFlag', flag: 'recruited_xuzhu', value: true }],
                    },
                  ],
                },
                { label: '不打擾師父清修', actions: [] },
              ],
            },
          ],
          onFalse: [
            { type: 'dialogue', speaker: '虛竹', companionId: 'xu_zhu', text: `阿彌陀佛，小僧感念施主盛意，但方丈囑咐須隨德行深厚之正道俠士同行（需道德 ≥ ${BALANCE.recruitment.xuZhuMinMorality}）。` },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '虛竹', companionId: 'xu_zhu', text: '阿彌陀佛，願盡綿薄之力。' }],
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
            { type: 'dialogue', speaker: '令狐沖', companionId: 'linghu_chong', text: '哈哈！在思過崖悶久了，正想找個酒友一同去黑木崖會會東方不敗！' },
            {
              type: 'choice',
              options: [
                {
                  label: '令狐兄快請入隊！',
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
            { type: 'dialogue', speaker: '令狐沖', companionId: 'linghu_chong', text: `哈哈！在思過崖悶雖悶了些，可與我同闖黑木崖總得先見識你的本事——待你先尋得至少 ${BALANCE.recruitment.linghuMinBooks} 部天書再來找我痛飲同行！` },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '令狐沖', companionId: 'linghu_chong', text: '獨孤九劍在手，何懼黑木崖！' }],
    },
  ],

  recruit_cheng_lingsu: [
    {
      type: 'checkParty',
      companionId: 'cheng_lingsu',
      onFalse: [
        { type: 'dialogue', speaker: '程靈素', companionId: 'cheng_lingsu', text: '我是藥王莊程靈素。江湖險惡，我隨你們同行，也好照應傷病與奇毒。' },
        {
          type: 'choice',
          options: [
            {
              label: '多謝程姑娘！',
              actions: [
                {
                  type: 'recruit',
                  companionId: 'cheng_lingsu',
                  onSuccess: [{ type: 'setFlag', flag: 'recruited_cheng_lingsu', value: true }],
                },
              ],
            },
            { label: '改日再來拜訪', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '程靈素', companionId: 'cheng_lingsu', text: '藥囊已備齊，隨時可出發。' }],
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
            { type: 'dialogue', speaker: '張無忌', companionId: 'zhang_wuji', text: '光明頂危在旦夕，成昆陰謀未破！請少俠先助我擊敗成昆，解此大劫再議同行。' },
          ],
          onTrue: [
            {
              type: 'checkMorality',
              op: 'gte',
              value: BALANCE.recruitment.zhangWujiMinMorality,
              onFalse: [
                { type: 'dialogue', speaker: '張無忌', companionId: 'zhang_wuji', text: `少俠雖有恩於明教，然行止尚欠正大光明。無忌願與仁厚俠士同行（需道德 ≥ ${BALANCE.recruitment.zhangWujiMinMorality}）。` },
              ],
              onTrue: [
                {
                  type: 'checkBooks',
                  count: BALANCE.recruitment.zhangWujiMinBooks,
                  onFalse: [
                    { type: 'dialogue', speaker: '張無忌', companionId: 'zhang_wuji', text: `多謝少俠相助明教！教中事務千頭萬緒，待少俠集齊至少 ${BALANCE.recruitment.zhangWujiMinBooks} 部天書再來共赴華山大局！` },
                  ],
                  onTrue: [
                    { type: 'dialogue', speaker: '張無忌', companionId: 'zhang_wuji', text: '多謝少俠揭破成昆陰謀！無忌願以九陽神功與乾坤大挪移相隨，共護武林安寧！' },
                    {
                      type: 'choice',
                      options: [
                        {
                          label: '邀張教主同行！',
                          actions: [
                            {
                              type: 'recruit',
                              companionId: 'zhang_wuji',
                              onSuccess: [{ type: 'setFlag', flag: 'recruited_zhang_wuji', value: true }],
                            },
                          ],
                        },
                        { label: '稍後再議', actions: [] },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '張無忌', companionId: 'zhang_wuji', text: '明教上下定當與少俠同進共退！' }],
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
            { type: 'dialogue', speaker: '黃蓉', companionId: 'huang_rong', text: '靖哥哥也在隊裡呀！咯咯，那我更要一起闖蕩江湖啦，有打狗棒法與軟蝟甲保駕呢！' },
            {
              type: 'choice',
              options: [
                {
                  label: '歡迎黃幫主！',
                  actions: [
                    {
                      type: 'recruit',
                      companionId: 'huang_rong',
                      onSuccess: [{ type: 'setFlag', flag: 'recruited_huang_rong', value: true }],
                    },
                  ],
                },
                { label: '暫時不用', actions: [] },
              ],
            },
          ],
          onFalse: [
            {
              type: 'checkFlag',
              flag: 'book_05_done',
              onTrue: [
                { type: 'dialogue', speaker: '黃蓉', companionId: 'huang_rong', text: '靖哥哥還沒在隊裡呢！咯咯，先把靖哥哥請進隊伍，我自然隨他一起闖蕩江湖！' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: '黃蓉', companionId: 'huang_rong', text: '咯咯，你這小蝦米倒機靈，不過歐陽鋒父子正在桃花島搗亂呢！先把他們擊退、請靖哥哥入隊同行，我才跟你一起走。' },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '黃蓉', companionId: 'huang_rong', text: '靖哥哥也在隊裡就更好啦！' }],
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
            { type: 'dialogue', speaker: '小龍女', companionId: 'xiao_longnv', text: '金輪法王仍在絕情谷虎視眈眈，請先助過兒擊退強敵，尋回安寧。' },
          ],
          onTrue: [
            {
              type: 'checkBooks',
              count: BALANCE.recruitment.xiaoLongnvMinBooks,
              onFalse: [
                { type: 'dialogue', speaker: '小龍女', companionId: 'xiao_longnv', text: `谷外風波險惡，待你集齊至少 ${BALANCE.recruitment.xiaoLongnvMinBooks} 部天書、足以自保之時，我再隨你出谷。` },
              ],
              onTrue: [
                { type: 'dialogue', speaker: '小龍女', companionId: 'xiao_longnv', text: '多謝你助過兒尋回安寧，我願隨你離開絕情谷。' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: '請龍姑娘入隊',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'xiao_longnv',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_xiaolongnv', value: true }],
                        },
                      ],
                    },
                    { label: '稍後再請', actions: [] },
                  ],
                },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '小龍女', companionId: 'xiao_longnv', text: '雙劍合璧，不負江湖。' }],
    },
  ],

  // === 门派与支线 ===
  fuwei_event: [
    {
      type: 'checkFlag',
      flag: 'fuwei_done',
      onFalse: [
        { type: 'dialogue', speaker: '林平之', profile: 'lin_pingzhi', text: '青城派惡客登門強搶我林家鏢局，少俠若肯出手相助，林家必有厚報！' },
        {
          type: 'choice',
          options: [
            { label: '拔刀相助！（道德+4）', actions: [{ type: 'startBattle', battleId: 'fuwei_bandits' }] },
            {
              label: '趁火打劫，強索辟邪劍譜（道德-8）',
              actions: [
                { type: 'changeMorality', delta: -8 },
                { type: 'giveItem', itemId: 'manual_bixie', qty: 1 },
                { type: 'setFlag', flag: 'fuwei_done', value: true },
                { type: 'dialogue', speaker: '林平之', profile: 'lin_pingzhi', text: '你……趁人之危！我林家記住今日之仇了！' },
              ],
            },
            { label: '冷眼旁觀', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '林平之', profile: 'lin_pingzhi', text: '多謝少俠仗義解圍，祖屋暗匣裡藏著林家舊物。' }],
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
            { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '阿彌陀佛！施主仁義名揚江湖，方丈特賜「九花玉露丸」一粒結個善緣。' },
            { type: 'giveItem', itemId: 'jiuhua_pill', qty: 1 },
            { type: 'setFlag', flag: 'shaolin_blessing_done', value: true },
          ],
        },
        { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '阿彌陀佛！少林羅漢陣隨時歡迎施主切磋武學，亦可添香油廣結善緣。' },
      ],
      onFalse: [
        {
          type: 'checkMorality',
          op: 'lt',
          value: BALANCE.morality.evilThreshold,
          onTrue: [
            { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '阿彌陀佛，施主殺氣甚重，望早日回頭向善！若執意試陣或捐香贖愆，老衲亦不阻攔。' },
          ],
          onFalse: [
            { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '阿彌陀佛！少林羅漢陣隨時接受江湖少俠挑戰，亦可藉此磨礪武學。' },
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
          text: '阿彌陀佛，施主已臻絕頂之境，羅漢陣難再相助進益；若有意以武證禪，不妨往藏經閣請教掃地神僧。',
        },
        {
          type: 'choice',
          options: [
            {
              label: '添香油布施行善（50 兩，道德+3）',
              actions: [
                {
                  type: 'spendSilver',
                  amount: 50,
                  onSuccess: [
                    { type: 'changeMorality', delta: 3 },
                    { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '阿彌陀佛，善哉善哉！施主功德無量，少林定當銘記。' },
                  ],
                  onFail: [
                    { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '心誠則靈，待施主手頭寬裕再來佈施亦不遲。' },
                  ],
                },
              ],
            },
            { label: '禮佛離開', actions: [] },
          ],
        },
      ],
      onAllowed: [
        {
          type: 'choice',
          options: [
            { label: '闖關切磋', actions: [{ type: 'startBattle', battleId: 'shaolin_spar' }] },
            {
              label: '添香油布施行善（50 兩，道德+3）',
              actions: [
                {
                  type: 'spendSilver',
                  amount: 50,
                  onSuccess: [
                    { type: 'changeMorality', delta: 3 },
                    { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '阿彌陀佛，善哉善哉！施主功德無量，少林定當銘記。' },
                  ],
                  onFail: [
                    { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '心誠則靈，待施主手頭寬裕再來佈施亦不遲。' },
                  ],
                },
              ],
            },
            { label: '禮佛離開', actions: [] },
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
          speaker: '張三丰',
          enemyProfile: 'zhang_sanfeng',
          text: '無量天尊，少俠根基尚淺，老道太極拳意恐傷著你。待隊伍平均 Lv.12 或集齊 4 部天書再來切磋吧。',
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: '張三丰', enemyProfile: 'zhang_sanfeng', text: '少俠遠道而來，可願與老道試一試太極拳意？老道雖年邁，拳意卻不弱，切莫輕敵。若能領悟一二，定有所得。' },
        {
          type: 'choice',
          options: [
            { label: '向張真人討教！', actions: [{ type: 'startBattle', battleId: 'wudang_spar' }] },
            { label: '改日再來請教', actions: [] },
          ],
        },
      ],
    },
  ],

  huashan_sect_event: [
    { type: 'dialogue', speaker: '華山弟子', profile: 'huashan_disciple', text: '令狐師兄在西邊「思過崖」面壁，風老前輩也在那裡指點劍法。集齊十四天書後請直登北方「華山聖堂」——然華山論劍宗師聯手兇險萬分，若失道寡助更如臨絕境，切記攜得力同伴共赴！' },
  ],

  feng_qingyang_event: [
    {
      type: 'checkSparringGate',
      gateId: 'feng_qingyang_spar',
      onTooWeak: [
        {
          type: 'dialogue',
          speaker: '風清揚',
          enemyProfile: 'feng_qingyang',
          text: '娃娃火候未到，接不住老夫劍招。待平均 Lv.10、集齊 3 部天書，或邀令狐沖同行再來思過崖！',
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: '風清揚', enemyProfile: 'feng_qingyang', text: '想學「獨孤九劍」？先接老夫幾招再說！' },
        {
          type: 'choice',
          options: [
            { label: '請前輩賜招！', actions: [{ type: 'startBattle', battleId: 'feng_qingyang_spar' }] },
            {
              label: '請教修煉之道',
              actions: [
                {
                  type: 'dialogue',
                  speaker: '風清揚',
                  enemyProfile: 'feng_qingyang',
                  text: '練武須懂變通：秘籍修煉進度只在戰後結算，不拘泥於戰中使哪一招。你大可掛著想練的秘籍，實戰照舊用最順手的絕學速戰速決！',
                },
                {
                  type: 'dialogue',
                  speaker: '風清揚',
                  enemyProfile: 'feng_qingyang',
                  text: '此外，修煉《凌波微步》等輕功秘籍能永久提升輕功，既搶先手又增戰陣移動格數（最高 6 格）。人物滿級後仍可繼續修習各門秘籍，河洛客棧、少林寺、桃花島、思過崖與武當山皆可反覆切磋練功。',
                },
              ],
            },
            { label: '暫且告退', actions: [] },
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
            { type: 'dialogue', speaker: '蘇星河', profile: 'su_xinghe', text: '你雖強破珍瓏棋局，卻行事狠辣！正宗絕學不便輕授，這冊「毒經」與「黑玉斷續膏」且拿去吧。' },
            { type: 'giveItem', itemId: 'manual_poison', qty: 1 },
            { type: 'giveItem', itemId: 'heiyu_ointment', qty: 1 },
            { type: 'setFlag', flag: 'leigu_done', value: true },
          ],
          onFalse: [
            { type: 'dialogue', speaker: '蘇星河', profile: 'su_xinghe', text: '你竟看破了珍瓏棋局的一絲玄機！這本「六脈神劍譜」與珍貴靈藥且收下，去助天下蒼生吧。' },
            { type: 'giveItem', itemId: 'manual_six_meridian', qty: 1 },
            { type: 'giveItem', itemId: 'jiuhua_pill', qty: 2 },
            { type: 'changeMorality', delta: 3 },
            { type: 'setFlag', flag: 'leigu_done', value: true },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '蘇星河', profile: 'su_xinghe', text: '逍遙派絕學博大精深，少俠善加運用。' }],
    },
  ],

  pili_event: [
    {
      type: 'checkFlag',
      flag: 'pili_done',
      onFalse: [
        { type: 'dialogue', speaker: '孔八拉', profile: 'pili_master', text: '歡迎光臨霹靂堂！送你幾枚「霹靂彈」防身，關鍵時刻炸得敵人措手不及！' },
        { type: 'giveItem', itemId: 'pili_bomb', qty: 4 },
        { type: 'setFlag', flag: 'pili_done', value: true },
      ],
      onTrue: [{ type: 'dialogue', speaker: '孔八拉', profile: 'pili_master', text: '需要火器隨時來霹靂堂。' }],
    },
  ],

  binghuo_event: [
    {
      type: 'checkFlag',
      flag: 'binghuo_done',
      onFalse: [
        { type: 'dialogue', speaker: '謝遜', profile: 'xie_xun', text: '哈哈！你既能遠渡重洋來到冰火島，這把屠龍寶刀就放在旁邊寶匣中，替老夫好好照看無忌！' },
        { type: 'changeMorality', delta: 3 },
        { type: 'setFlag', flag: 'binghuo_done', value: true },
      ],
      onTrue: [{ type: 'dialogue', speaker: '謝遜', profile: 'xie_xun', text: '光明頂上定有一場惡戰，萬事小心！' }],
    },
  ],

  saodi_spar_event: [
    {
      type: 'checkSparringGate',
      gateId: 'saodi_spar',
      onTooWeak: [
        {
          type: 'dialogue',
          speaker: '掃地僧',
          enemyProfile: 'saodi_monk',
          text: '阿彌陀佛。施主佛緣未熟、內力尚薄，待平均 Lv.12、集齊 4 部天書，或與虛竹小師傅同來，再以武證禪不遲。',
        },
      ],
      onAllowed: [
        {
          type: 'dialogue',
          speaker: '掃地僧',
          enemyProfile: 'saodi_monk',
          text: '阿彌陀佛。施主武學已有小成，若願以武證禪、切磋印證，老衲隨時奉陪。',
        },
        {
          type: 'choice',
          options: [
            { label: '向掃地神僧請教！', actions: [{ type: 'startBattle', battleId: 'saodi_spar' }] },
            { label: '阿彌陀佛，暫不打擾', actions: [] },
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
        { type: 'dialogue', speaker: '周伯通', profile: 'zhou_botong', text: '好玩好玩！我自創的「左右互搏術」送你啦！不過聰明人學不會，只有資質低於 45 的憨直小子才能練成哦！' },
        { type: 'giveItem', itemId: 'manual_zuoyou', qty: 1 },
        { type: 'setFlag', flag: 'zuoyou_given', value: true },
      ],
      onTrue: [
        { type: 'dialogue', speaker: '周伯通', profile: 'zhou_botong', text: '左手畫方，右手畫圓，嘿嘿！陪老頑童拆幾招解解悶吧！' },
        {
          type: 'choice',
          options: [
            { label: '和老頑童過兩招！', actions: [{ type: 'startBattle', battleId: 'zhou_botong_spar' }] },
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
        { type: 'dialogue', speaker: '苗人鳳', enemyProfile: 'miao_renfeng', text: '惡醫閻基盜走我與胡兄秘聞，還想下毒謀害！少俠若肯替苗某擊敗閻基，我便將《飛狐外傳》與「闖王軍刀」相贈！' },
        {
          type: 'choice',
          options: [
            { label: '替苗大俠擒下閻基！', actions: [{ type: 'startBattle', battleId: 'book_01_battle' }] },
            { label: '暫且離開', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '苗人鳳', enemyProfile: 'miao_renfeng', text: '持「闖王軍刀」北上闖王寶藏，自能尋得下一部天書。' }],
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
            { type: 'dialogue', speaker: '田歸農', enemyProfile: 'tian_guinong', text: '哼！想奪闖王寶藏與《雪山飛狐》？先問問我田歸農手中長劍！' },
            { type: 'startBattle', battleId: 'book_02_battle' },
          ],
          onFalse: [
            { type: 'dialogue', speaker: '田歸農', enemyProfile: 'tian_guinong', text: '沒有「闖王軍刀」，誰也休想開啟闖王寶藏！（提示：先去苗人鳳居獲取軍刀）' },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '山洞石壁', profile: 'stone_statue', text: '《雪山飛狐》已入囊中。' }],
    },
  ],

  book_03_event: [
    {
      type: 'checkFlag',
      flag: 'book_03_done',
      onFalse: [
        { type: 'dialogue', speaker: '血刀老祖', enemyProfile: 'xuedao_laozu', text: '桀桀桀！唐詩山洞裡的《連城訣》歸老祖我了，小子想搶就拿命來換！' },
        {
          type: 'choice',
          options: [
            { label: '除魔衛道！', actions: [{ type: 'startBattle', battleId: 'book_03_battle' }] },
            { label: '暫避鋒芒', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '石壁', profile: 'stone_statue', text: '血刀老祖已敗，《連城訣》已收集。' }],
    },
  ],

  book_04_event: [
    {
      type: 'checkFlag',
      flag: 'book_04_done',
      onFalse: [
        { type: 'dialogue', speaker: '慕容復', enemyProfile: 'murong_fu', text: '大燕復國大業近在眼前！你們想拿走《天龍八部》？我和大輪明王絕不答應！' },
        {
          type: 'choice',
          options: [
            { label: '破他復國執念！', actions: [{ type: 'startBattle', battleId: 'book_04_battle' }] },
            { label: '稍作整頓', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '慕容復', enemyProfile: 'murong_fu', text: '罷了……天意如此。' }],
    },
  ],

  book_05_event: [
    {
      type: 'checkFlag',
      flag: 'book_05_done',
      onFalse: [
        { type: 'dialogue', speaker: '郭靖', companionId: 'guo_jing', text: '少俠來得正好！西毒歐陽鋒父子又在桃花島搗亂，助我擊退他們，我便奉上《射鵰英雄傳》；若少俠仁義兼備、歷練足夠，郭某自願同行！' },
        {
          type: 'choice',
          options: [
            { label: '挺身擊退歐陽鋒！', actions: [{ type: 'startBattle', battleId: 'book_05_battle' }] },
            { label: '先作準備', actions: [] },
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
                { type: 'dialogue', speaker: '郭靖', companionId: 'guo_jing', text: `俠之大者，為國為民。郭某平生最重仁義德行，待少俠多行俠義再來相邀吧（需道德 ≥ ${BALANCE.recruitment.guoJingMinMorality}）。` },
              ],
              onTrue: [
                {
                  type: 'checkBooks',
                  count: BALANCE.recruitment.guoJingMinBooks,
                  onFalse: [
                    { type: 'dialogue', speaker: '郭靖', companionId: 'guo_jing', text: `多謝少俠擊退西毒！只是桃花島尚須鎮守，待少俠再歷練一番、集齊至少 ${BALANCE.recruitment.guoJingMinBooks} 部天書再來並肩闖蕩！` },
                  ],
                  onTrue: [
                    { type: 'dialogue', speaker: '郭靖', companionId: 'guo_jing', text: '俠之大者，為國為民。少俠若需相助，郭某隨時願再同行！' },
                    {
                      type: 'choice',
                      options: [
                        {
                          label: '請郭大俠入隊！',
                          actions: [
                            {
                              type: 'recruit',
                              companionId: 'guo_jing',
                              onSuccess: [{ type: 'setFlag', flag: 'recruited_guo_jing', value: true }],
                            },
                          ],
                        },
                        { label: '改日再來', actions: [] },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
          onTrue: [{ type: 'dialogue', speaker: '郭靖', companionId: 'guo_jing', text: '俠之大者，為國為民。' }],
        },
      ],
    },
  ],

  book_06_event: [
    {
      type: 'checkFlag',
      flag: 'book_06_done',
      onFalse: [
        { type: 'dialogue', speaker: '高昌守衛', enemyProfile: 'gaochang_guardian', text: '闖入高昌迷宮者，唯有勝過我們，方可取走《白馬嘯西風》！' },
        {
          type: 'choice',
          options: [
            { label: '請賜教！', actions: [{ type: 'startBattle', battleId: 'book_06_battle' }] },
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
                { type: 'dialogue', speaker: '高昌守衛', enemyProfile: 'gaochang_guardian', text: '竟是高昌殘卷！暗室機關已為你開啟，這批大漠秘藥請收下吧！' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: '高昌守衛', enemyProfile: 'gaochang_guardian', text: '《白馬嘯西風》已歸少俠。若在石室古匣找到「高昌殘卷」，還可開啟秘庫暗格。' },
              ],
            },
          ],
          onTrue: [
            { type: 'dialogue', speaker: '高昌守衛', enemyProfile: 'gaochang_guardian', text: '高昌秘庫已盡數相贈，願少俠一路順風！' },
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
        { type: 'dialogue', speaker: '洪安通', enemyProfile: 'hong_antong', text: '敢闖我神龍島！還請來星宿老怪助陣，今日定讓你有來無回！' },
        {
          type: 'choice',
          options: [
            { label: '迎戰神龍教！', actions: [{ type: 'startBattle', battleId: 'book_07_battle' }] },
            { label: '暫退', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '神龍碑', profile: 'stone_statue', text: '神龍島已平定，《鹿鼎記》到手。' }],
    },
  ],

  book_08_event: [
    {
      type: 'checkFlag',
      flag: 'book_08_done',
      onFalse: [
        { type: 'dialogue', speaker: '東方不敗', enemyProfile: 'dongfang_bubai', text: '日出東方，唯我不敗！能走到黑木崖的人不多，接得下我手中繡花針，便給你《笑傲江湖》！' },
        {
          type: 'choice',
          options: [
            { label: '全力一戰！', actions: [{ type: 'startBattle', battleId: 'book_08_battle' }] },
            { label: '容我整備', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '黑木崖', profile: 'stone_statue', text: '笑傲江湖，曲終人散。' }],
    },
  ],

  book_09_event: [
    {
      type: 'checkFlag',
      flag: 'book_09_done',
      onFalse: [
        { type: 'dialogue', speaker: '香香公主', profile: 'kasli', text: '少俠救命！清軍先鋒正圍攻我回族部落，請助我們守護家園與《書劍恩仇錄》！' },
        {
          type: 'choice',
          options: [
            { label: '拔刀相助！', actions: [{ type: 'startBattle', battleId: 'book_09_battle' }] },
            { label: '稍後再來', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '香香公主', profile: 'kasli', text: '多謝少俠大恩大德！' }],
    },
  ],

  book_10_event: [
    {
      type: 'checkFlag',
      flag: 'book_10_done',
      onFalse: [
        { type: 'dialogue', speaker: '楊過', companionId: 'yang_guo', text: '金輪法王追至絕情谷！少俠助我與姑姑擊退法王，《神鵰俠侶》雙手奉上！' },
        {
          type: 'choice',
          options: [
            { label: '迎戰金輪法王！', actions: [{ type: 'startBattle', battleId: 'book_10_battle' }] },
            { label: '先作準備', actions: [] },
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
                { type: 'dialogue', speaker: '楊過', companionId: 'yang_guo', text: '多謝兄弟尋來「斷腸草」！情花餘毒已解，這份天王保命丹請收下！' },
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
                { type: 'dialogue', speaker: '楊過', companionId: 'yang_guo', text: `多謝兄弟助我擊退金輪法王！我與姑姑剛得重逢，待兄弟集齊至少 ${BALANCE.recruitment.yangGuoMinBooks} 部天書、江湖歷練更深時，我必提玄鐵重劍相隨！` },
              ],
              onTrue: [
                { type: 'dialogue', speaker: '楊過', companionId: 'yang_guo', text: '十六年之約已圓，多謝兄弟！若還要闖蕩江湖，隨時叫我同去！' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: '楊兄請再入隊！',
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
          onTrue: [{ type: 'dialogue', speaker: '楊過', companionId: 'yang_guo', text: '十六年之約已圓，多謝兄弟！' }],
        },
      ],
    },
  ],

  book_11_event: [
    {
      type: 'checkFlag',
      flag: 'book_11_done',
      onFalse: [
        { type: 'dialogue', speaker: '龍島主', enemyProfile: 'longmu_master', text: '既持賞善罰惡令登島，便來領教我兄弟二人的《太玄經》！勝者自可取走《俠客行》！' },
        {
          type: 'choice',
          options: [
            { label: '請二位島主指教！', actions: [{ type: 'startBattle', battleId: 'book_11_battle' }] },
            { label: '稍後再來', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '龍島主', enemyProfile: 'longmu_master', text: '太玄經後繼有人，善哉善哉！' }],
    },
  ],

  book_12_event: [
    {
      type: 'checkFlag',
      flag: 'book_12_done',
      onFalse: [
        { type: 'dialogue', speaker: '成昆', enemyProfile: 'cheng_kun', text: '六大派與明教鬥得兩敗俱傷，光明頂終歸我手！想救明教拿《倚天屠龍記》？休想！' },
        {
          type: 'choice',
          options: [
            { label: '揭破陰謀，決戰光明頂！', actions: [{ type: 'startBattle', battleId: 'book_12_battle' }] },
            { label: '稍後再戰', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '光明頂', profile: 'stone_statue', text: '倚天屠龍，正義長存。' }],
    },
  ],

  book_13_event: [
    {
      type: 'checkFlag',
      flag: 'book_13_done',
      onFalse: [
        { type: 'dialogue', speaker: '袁承志', enemyProfile: 'yuan_chengzhi', text: '金蛇郎君遺寶便在此處，少俠可願與袁某較量一招？勝後《碧血劍》雙手奉上！' },
        {
          type: 'choice',
          options: [
            { label: '請袁兄賜教！', actions: [{ type: 'startBattle', battleId: 'book_13_battle' }] },
            { label: '改日再來', actions: [] },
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
                { type: 'dialogue', speaker: '袁承志', companionId: 'yuan_chengzhi', text: `少俠劍意凌厲，佩服！待集齊至少 ${BALANCE.recruitment.yuanChengzhiMinBooks} 部天書，袁某便隨你同行！` },
              ],
              onTrue: [
                { type: 'dialogue', speaker: '袁承志', companionId: 'yuan_chengzhi', text: '少俠豪氣干雲，袁某願執金蛇劍並肩同行！' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: '邀袁兄入隊！',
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
          onTrue: [{ type: 'dialogue', speaker: '袁承志', companionId: 'yuan_chengzhi', text: '金蛇劍在手，隨時準備出發！' }],
        },
      ],
    },
  ],

  book_14_event: [
    {
      type: 'checkFlag',
      flag: 'book_14_done',
      onFalse: [
        { type: 'dialogue', speaker: '蕭中慧', enemyProfile: 'yuanyang_guard', text: '鴛鴦刀的秘密乃是「仁者無敵」！少俠接我幾招夫妻刀法，便可領走《鴛鴦刀》！' },
        {
          type: 'choice',
          options: [
            { label: '討教夫妻刀法！', actions: [{ type: 'startBattle', battleId: 'book_14_battle' }] },
            { label: '先作整頓', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '蕭中慧', enemyProfile: 'yuanyang_guard', text: '仁者無敵，願少俠早日功成！' }],
    },
  ],

  // === 华山论剑 & 圣堂 ===
  sacred_hall_event: [
    {
      type: 'checkBooks',
      count: 14,
      onFalse: [
        { type: 'dialogue', speaker: '聖堂石碑', profile: 'stone_statue', text: '十四部天書尚未集齊，聖堂之門緊閉。\n請繼續遊歷江湖集齊「飛雪連天射白鹿，笑書神俠倚碧鴛」後再登華山絕頂！' },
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
              speaker: '聖堂石碑',
              profile: 'stone_statue',
              textTemplate: '十四天書齊聚，正氣貫蒼穹！\n{bosses}聯袂阻道——請開啟「正道除魔」終局之戰！',
            },
            {
              type: 'choice',
              options: [
                { label: '開啟華山論劍 · 正道除魔！', actions: [{ type: 'startBattle', battleId: 'huashan_summit_righteous' }] },
                { label: '再整頓一下隊伍', actions: [] },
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
                  speaker: '聖堂石碑',
                  profile: 'stone_statue',
                  textTemplate: '十四天書齊聚，煞氣沖霄漢！\n{bosses}齊集絕頂圍剿——請開啟「群俠圍剿」終局之戰！',
                },
                {
                  type: 'choice',
                  options: [
                    { label: '開啟華山論劍 · 迎戰群俠！', actions: [{ type: 'startBattle', battleId: 'huashan_summit_evil' }] },
                    { label: '再整頓一下隊伍', actions: [] },
                  ],
                },
              ],
              onFalse: [
                {
                  type: 'announceSummit',
                  battleId: 'huashan_summit_battle',
                  speaker: '聖堂石碑',
                  profile: 'stone_statue',
                  textTemplate: '光芒萬丈！十四部天書已齊聚華山聖堂！\n{bosses}靜候絕頂！唯有通過「華山論劍 · 群雄爭霸」最終考驗，方可開啟時空之門返回故鄉！',
                },
                {
                  type: 'choice',
                  options: [
                    { label: '開啟華山論劍最終戰！', actions: [{ type: 'startBattle', battleId: 'huashan_summit_battle' }] },
                    { label: '再整頓一下隊伍', actions: [] },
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
    { type: 'dialogue', speaker: '北醜', profile: 'beichou', text: '嘿嘿，南賢居那老頭子管中原，北地冰天雪地的江湖秘聞，自然歸我北醜管！明碼標價，童叟無欺！' },
    {
      type: 'choice',
      options: [
        {
          label: '購買前期天書精準情報（80 兩）',
          actions: [{ type: 'buyBookIntel', tier: 'early', speaker: '北醜', profile: 'beichou' }],
        },
        {
          label: '購買中期天書精準情報（140 兩）',
          actions: [{ type: 'buyBookIntel', tier: 'mid', speaker: '北醜', profile: 'beichou' }],
        },
        {
          label: '購買後期天書精準情報（220 兩）',
          actions: [{ type: 'buyBookIntel', tier: 'late', speaker: '北醜', profile: 'beichou' }],
        },
        {
          label: '選購北醜稀貨',
          actions: [
            {
              type: 'choice',
              prompt: '北地奇珍暗器應有盡有，明碼標價，童叟無欺！',
              repeat: true,
              showSilver: true,
              options: [
                {
                  label: '天王保命丹 ×2（260 兩）',
                  actions: [
                    {
                      type: 'spendSilver',
                      amount: BALANCE.intel.rareGoods.tianwangPillPrice,
                      onSuccess: [
                        { type: 'giveItem', itemId: 'tianwang_pill', qty: 2 },
                        { type: 'toast', text: '購得天王保命丹 ×2！' },
                      ],
                      onFail: [{ type: 'toast', text: '銀兩不夠，老夫可不賒賬！' }],
                    },
                  ],
                },
                {
                  label: '生生造化丹 ×2（220 兩）',
                  actions: [
                    {
                      type: 'spendSilver',
                      amount: BALANCE.intel.rareGoods.shengshengPillPrice,
                      onSuccess: [
                        { type: 'giveItem', itemId: 'shengsheng_pill', qty: 2 },
                        { type: 'toast', text: '購得生生造化丹 ×2！' },
                      ],
                      onFail: [{ type: 'toast', text: '銀兩不夠，老夫可不賒賬！' }],
                    },
                  ],
                },
                {
                  label: '霹靂彈 ×6（180 兩）',
                  actions: [
                    {
                      type: 'spendSilver',
                      amount: BALANCE.intel.rareGoods.piliBombPackPrice,
                      onSuccess: [
                        { type: 'giveItem', itemId: 'pili_bomb', qty: 6 },
                        { type: 'toast', text: '購得霹靂彈 ×6！' },
                      ],
                      onFail: [{ type: 'toast', text: '銀兩不夠，老夫可不賒賬！' }],
                    },
                  ],
                },
                {
                  label: '冰魄銀針 ×6（140 兩）',
                  actions: [
                    {
                      type: 'spendSilver',
                      amount: BALANCE.intel.rareGoods.bingpoNeedlePackPrice,
                      onSuccess: [
                        { type: 'giveItem', itemId: 'bingpo_needle', qty: 6 },
                        { type: 'toast', text: '購得冰魄銀針 ×6！' },
                      ],
                      onFail: [{ type: 'toast', text: '銀兩不夠，老夫可不賒賬！' }],
                    },
                  ],
                },
                { label: '返回', exitLoop: true, actions: [] },
              ],
            },
          ],
        },
        {
          label: '順道聽聽免費傳聞',
          actions: [{ type: 'showRumor', speaker: '北醜', profile: 'beichou' }],
        },
        {
          label: '打聽江湖人物去向',
          actions: [{ type: 'showWhereabouts', speaker: '北醜', profile: 'beichou' }],
        },
        {
          label: '告辭',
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
        { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '此乃西域雪山大輪寺。大輪明王近來南下姑蘇燕子塢論武尚未歸寺，少俠可先與本寺護法番僧切磋，勝後可堂堂正正參詳經匣。' },
        {
          type: 'choice',
          options: [
            { label: '請護法番僧賜教！', actions: [{ type: 'startBattle', battleId: 'xueshan_monk_spar' }] },
            { label: '暫且告辭', actions: [] },
          ],
        },
      ],
      onTrue: [
        { type: 'dialogue', speaker: '知客僧', profile: 'monk_guide', text: '大輪明王已自燕子塢歸寺閉關。若少俠願與明王印證密宗武學，勝後可堂堂正正參詳經匣。' },
        {
          type: 'choice',
          options: [
            { label: '請大輪明王賜教！', actions: [{ type: 'startBattle', battleId: 'xueshan_spar' }] },
            { label: '暫且告辭', actions: [] },
          ],
        },
      ],
    },
  ],

  motian_cliff_event: [
    { type: 'dialogue', speaker: '石崖刻字', profile: 'stone_statue', text: '峭壁雲深，崖頂隱約留有「玄鐵令」舊痕，江湖奇遇正待有緣之人。' },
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
                { type: 'dialogue', speaker: '楊過', companionId: 'yang_guo', text: '沒想到重訪劍冢之際，兄弟已尋來「斷腸草」！情花餘毒已解，這份天王保命丹請收下！' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: '劍冢石碑', profile: 'stone_statue', text: '“縱橫江湖三十餘載，殺盡仇寇，敗盡英雄……”劍魔獨孤求敗遺冢靜立山谷之中。' },
              ],
            },
          ],
          onTrue: [
            { type: 'dialogue', speaker: '劍冢石碑', profile: 'stone_statue', text: '“縱橫江湖三十餘載，殺盡仇寇，敗盡英雄……”劍魔獨孤求敗遺冢靜立山谷之中。' },
          ],
        },
      ],
      onFalse: [
        { type: 'dialogue', speaker: '劍冢石碑', profile: 'stone_statue', text: '“縱橫江湖三十餘載，殺盡仇寇，敗盡英雄……”劍魔獨孤求敗遺冢靜立山谷之中。' },
      ],
    },
  ],

  wuliang_cave_event: [
    { type: 'dialogue', speaker: '琅嬛石壁', profile: 'stone_statue', text: '洞內清泉叮咚，玉像塵封，隱約可見昔年逍遙派輕功步法留下的痕跡。' },
  ],

  lingshe_island_event: [
    { type: 'dialogue', speaker: '靈蛇古碑', profile: 'stone_statue', text: '東海孤島海風凜冽，草木森然，相傳曾有西域奇人在此隱居。' },
  ],

  // === 核心主角入队与五绝轻量试炼（#57） ===
  huang_yaoshi_trial: [
    {
      type: 'checkSparringGate',
      gateId: 'huang_yaoshi_trial',
      onTooWeak: [
        {
          type: 'dialogue',
          speaker: '黃藥師',
          enemyProfile: 'huang_yaoshi',
          text: '哼，桃花島豈是尋常人來去自如之地？待擊退西毒、平均 Lv.10 或集齊 4 部天書（或攜靖兒蓉兒前來），老夫再指點你幾招。',
        },
      ],
      onAllowed: [
        {
          type: 'checkFlag',
          flag: 'huang_yaoshi_trial_won',
          onFalse: [
            { type: 'dialogue', speaker: '黃藥師', enemyProfile: 'huang_yaoshi', text: '哼，桃花島豈是尋常人來去自如之地？既到了這裡，便接黃某幾招彈指神通！' },
            {
              type: 'choice',
              options: [
                { label: '請東邪前輩賜教！', actions: [{ type: 'startBattle', battleId: 'huang_yaoshi_trial' }] },
                { label: '晚輩暫不打擾', actions: [] },
              ],
            },
          ],
          onTrue: [
            {
              type: 'checkBooks',
              count: BALANCE.bosses.taohuaDuoMinBooks,
              onFalse: [
                { type: 'dialogue', speaker: '黃藥師', enemyProfile: 'huang_yaoshi', text: '哼，桃花島豈是尋常人來去自如之地？既到了這裡，便接黃某幾招彈指神通！' },
                {
                  type: 'choice',
                  options: [
                    { label: '請東邪前輩賜教！', actions: [{ type: 'startBattle', battleId: 'huang_yaoshi_trial' }] },
                    { label: '晚輩暫不打擾', actions: [] },
                  ],
                },
              ],
              onTrue: [
                { type: 'dialogue', speaker: '黃藥師', enemyProfile: 'huang_yaoshi', text: '小友如今聲震江湖，若嫌單獨切磋不過癮，老夫可喚來老頑童聯手陪你玩玩！' },
                {
                  type: 'choice',
                  options: [
                    { label: '請東邪前輩賜教！', actions: [{ type: 'startBattle', battleId: 'huang_yaoshi_trial' }] },
                    { label: '挑戰東邪與老頑童聯手！', actions: [{ type: 'startBattle', battleId: 'taohua_duo_trial' }] },
                    { label: '晚輩暫不打擾', actions: [] },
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
          text: '嘿嘿，小娃娃火候還嫩著呢！待平均 Lv.10、集齊 3 部天書，或帶郭靖黃蓉來請老叫化吃酒，再過招不遲！',
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: '洪七公', enemyProfile: 'hong_qigong', text: '嘿嘿，這客棧酒菜不錯！小娃娃，陪老叫化過幾招，首勝便傳你打狗棒法秘籍！' },
        {
          type: 'choice',
          options: [
            { label: '向北丐前輩討教！', actions: [{ type: 'startBattle', battleId: 'hong_qigong_trial' }] },
            { label: '改日再請前輩吃酒', actions: [] },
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
        { type: 'dialogue', speaker: '波斯風雲使', enemyProfile: 'persian_envoy', text: '奉總教之命收回聖火令與屠龍刀！中原武林之人，速速束手就擒！' },
        {
          type: 'choice',
          options: [
            { label: '迎戰波斯使者！', actions: [{ type: 'startBattle', battleId: 'lingshe_persian_battle' }] },
            { label: '暫避鋒芒', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: '波斯風雲使', enemyProfile: 'persian_envoy', text: '中土豪傑果真名不虛傳，聖火令歸你保管便是。' }],
    },
  ],

  recruit_di_yun: [
    {
      type: 'checkParty',
      companionId: 'di_yun',
      onTrue: [{ type: 'dialogue', speaker: '狄雲', companionId: 'di_yun', text: '有神照經護身，我會竭盡全力相助少俠！' }],
      onFalse: [
        {
          type: 'checkFlag',
          flag: 'book_03_done',
          onFalse: [{ type: 'dialogue', speaker: '狄雲', companionId: 'di_yun', text: '血刀老祖兇狠無比，還請少俠先替雪山眾人除掉這魔頭！' }],
          onTrue: [
            {
              type: 'checkMorality',
              op: 'gte',
              value: BALANCE.recruitment.diYunMinMorality,
              onFalse: [{ type: 'dialogue', speaker: '狄雲', companionId: 'di_yun', text: `我平生最恨陰險狡詐之徒，待少俠行得端正些再來叫我吧（需道德 ≥ ${BALANCE.recruitment.diYunMinMorality}）。` }],
              onTrue: [
                { type: 'dialogue', speaker: '狄雲', companionId: 'di_yun', text: '多謝少俠剷除血刀老祖！狄雲願隨你下山報恩！' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: '邀狄兄弟入隊！',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'di_yun',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_di_yun', value: true }],
                        },
                      ],
                    },
                    { label: '暫且分別', actions: [] },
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
      onTrue: [{ type: 'dialogue', speaker: '石破天', companionId: 'shi_potian', text: '大哥去哪裡，狗雜種就陪你去哪裡！' }],
      onFalse: [
        {
          type: 'checkFlag',
          flag: 'book_11_done',
          onFalse: [{ type: 'dialogue', speaker: '石破天', companionId: 'shi_potian', text: '我不太懂江湖規矩……聽說俠客島兩位島主武功可厲害啦，你若見著他們再叫我吧！' }],
          onTrue: [
            {
              type: 'checkBooks',
              count: BALANCE.recruitment.shiPotianMinBooks,
              onFalse: [{ type: 'dialogue', speaker: '石破天', companionId: 'shi_potian', text: `等你再多歷練些、收齊 ${BALANCE.recruitment.shiPotianMinBooks} 部天書，我就跟你一起闖江湖！` }],
              onTrue: [
                { type: 'dialogue', speaker: '石破天', companionId: 'shi_potian', text: '你連龍木兩位島主都勝過了，真了不起！我和你一塊兒走吧！' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: '邀石兄弟入隊！',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'shi_potian',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_shi_potian', value: true }],
                        },
                      ],
                    },
                    { label: '改日再約', actions: [] },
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
