import type { BattleDef, EventStep } from '../types.ts';
import { BALANCE } from '../config/balance.ts';

export const BATTLES = {
  sparring_heluo: {
    id: 'sparring_heluo',
    name: 'battle.sparring_heluo.name',
    arena: 'inn',
    enemies: ['inn_sparrer', 'bandit'],
    silverReward: 140,
    expReward: 120,
    isSparring: true,
    drops: [{ id: 'zhixue_cao', qty: 2 }, { id: 'xiaohuan_dan', qty: 1 }],
  },
  fuwei_bandits: {
    id: 'fuwei_bandits',
    name: 'battle.fuwei_bandits.name',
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
    name: 'battle.shaolin_spar.name',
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
    name: 'battle.wudang_spar.name',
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
    name: 'battle.feng_qingyang_spar.name',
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
    name: 'battle.zhou_botong_spar.name',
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
    name: 'battle.saodi_spar.name',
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
    name: 'battle.huang_yaoshi_trial.name',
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
    name: 'battle.hong_qigong_trial.name',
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
    name: 'battle.lingshe_persian_battle.name',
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
    name: 'battle.xueshan_spar.name',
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
    name: 'battle.xueshan_monk_spar.name',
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
    name: 'battle.taohua_duo_trial.name',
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
    name: 'battle.book_01_battle.name',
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
    name: 'battle.book_02_battle.name',
    arena: 'snow',
    enemies: ['tian_guinong', 'bully'],
    silverReward: 420,
    expReward: 280,
    drops: [{ id: 'book_02', qty: 1 }],
    onVictoryFlags: ['book_02_done'],
  },
  book_03_battle: {
    id: 'book_03_battle',
    name: 'battle.book_03_battle.name',
    arena: 'snow',
    enemies: ['xuedao_laozu', 'bandit'],
    silverReward: 400,
    expReward: 340,
    drops: [{ id: 'book_03', qty: 1 }, { id: 'manual_blood_blade', qty: 1 }],
    onVictoryFlags: ['book_03_done'],
  },
  book_04_battle: {
    id: 'book_04_battle',
    name: 'battle.book_04_battle.name',
    arena: 'island',
    enemies: ['murong_fu', 'jiumozhi'],
    silverReward: 520,
    expReward: 420,
    drops: [{ id: 'book_04', qty: 1 }],
    onVictoryFlags: ['book_04_done'],
  },
  book_05_battle: {
    id: 'book_05_battle',
    name: 'battle.book_05_battle.name',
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
    name: 'battle.book_06_battle.name',
    arena: 'desert',
    enemies: ['gaochang_guardian', 'gaochang_guardian'],
    silverReward: 360,
    expReward: 280,
    drops: [{ id: 'book_06', qty: 1 }],
    onVictoryFlags: ['book_06_done'],
  },
  book_07_battle: {
    id: 'book_07_battle',
    name: 'battle.book_07_battle.name',
    arena: 'island',
    enemies: ['hong_antong', 'ding_chunqiu'],
    silverReward: 560,
    expReward: 440,
    drops: [{ id: 'book_07', qty: 1 }],
    onVictoryFlags: ['book_07_done'],
  },
  book_08_battle: {
    id: 'book_08_battle',
    name: 'battle.book_08_battle.name',
    arena: 'cliff',
    enemies: ['dongfang_bubai', 'ren_woxing'],
    silverReward: 780,
    expReward: 620,
    drops: [{ id: 'book_08', qty: 1 }, { id: 'manual_xixing', qty: 1 }],
    onVictoryFlags: ['book_08_done'],
  },
  book_09_battle: {
    id: 'book_09_battle',
    name: 'battle.book_09_battle.name',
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
    name: 'battle.book_10_battle.name',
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
    name: 'battle.book_11_battle.name',
    arena: 'island',
    enemies: ['longmu_master', 'mu_master'],
    silverReward: 800,
    expReward: 660,
    drops: [{ id: 'book_11', qty: 1 }],
    onVictoryFlags: ['book_11_done'],
  },
  book_12_battle: {
    id: 'book_12_battle',
    name: 'battle.book_12_battle.name',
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
    name: 'battle.book_13_battle.name',
    arena: 'cliff',
    enemies: ['yuan_chengzhi'],
    silverReward: 440,
    expReward: 360,
    drops: [{ id: 'book_13', qty: 1 }],
    onVictoryFlags: ['book_13_done'],
  },
  book_14_battle: {
    id: 'book_14_battle',
    name: 'battle.book_14_battle.name',
    arena: 'island',
    enemies: ['yuanyang_guard'],
    silverReward: 320,
    expReward: 270,
    drops: [{ id: 'book_14', qty: 1 }],
    onVictoryFlags: ['book_14_done'],
  },
  huashan_summit_righteous: {
    id: 'huashan_summit_righteous',
    name: 'battle.huashan_summit_righteous.name',
    arena: 'summit',
    enemies: ['dongfang_bubai', 'ouyang_feng', 'jinlun_fawang'],
    silverReward: 1200,
    expReward: 950,
    firstClearDrops: [{ id: 'sacred_key', qty: 1 }],
    onVictoryFlags: ['huashan_won'],
    openEndingAfter: true,
  },
  huashan_summit_evil: {
    id: 'huashan_summit_evil',
    name: 'battle.huashan_summit_evil.name',
    arena: 'summit',
    enemies: ['qiao_feng', 'zhang_sanfeng', 'saodi_monk'],
    silverReward: 1200,
    expReward: 950,
    firstClearDrops: [{ id: 'sacred_key', qty: 1 }],
    onVictoryFlags: ['huashan_won'],
    openEndingAfter: true,
  },
  huashan_summit_battle: {
    id: 'huashan_summit_battle',
    name: 'battle.huashan_summit_battle.name',
    arena: 'summit',
    enemies: ['qiao_feng', 'dongfang_bubai', 'zhang_sanfeng'],
    silverReward: 1200,
    expReward: 950,
    firstClearDrops: [{ id: 'sacred_key', qty: 1 }],
    onVictoryFlags: ['huashan_won'],
    openEndingAfter: true,
  },
} satisfies Record<string, BattleDef>;

export type BattleId = keyof typeof BATTLES;

export const EVENTS = {
  // === 起始居所 ===
  home_rest_event: [
    { type: 'dialogue', speaker: 'npc.npc_home_altar.name', profile: 'stone_statue', text: 'ev.home_rest_event.line_2' },
    {
      type: 'choice',
      options: [
        {
          label: 'ev.home_rest_event.opt_3',
          actions: [
            { type: 'healParty' },
            { type: 'dialogue', speaker: 'char.xiao_xiami.name', text: 'ev.home_rest_event.line_5' },
          ],
        },
        { label: 'ev.home_rest_event.opt_6', actions: [] },
      ],
    },
  ],

  // === 南贤居 ===
  nanxian_talk: [
    {
      type: 'checkFlag',
      flag: 'nanxian_met',
      onFalse: [
        { type: 'dialogue', speaker: 'char.nanxian.name', profile: 'nanxian', text: 'ev.nanxian_talk.line_20' },
        { type: 'dialogue', speaker: 'char.nanxian.name', profile: 'nanxian', text: 'ev.nanxian_talk.line_22' },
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
        { type: 'dialogue', speaker: 'char.nanxian.name', profile: 'nanxian', text: 'ev.nanxian_talk.line_2' },
        {
          type: 'choice',
          options: [
            {
              label: 'ev.nanxian_talk.opt_3',
              actions: [
                { type: 'healParty' },
                { type: 'toast', text: 'ev.nanxian_talk.toast_4' },
              ],
            },
            {
              label: 'ev.nanxian_talk.opt_5',
              actions: [{ type: 'showRumor', speaker: 'char.nanxian.name', profile: 'nanxian' }],
            },
            {
              label: 'ev.nanxian_talk.opt_7',
              actions: [
                {
                  type: 'dialogue',
                  speaker: 'char.nanxian.name',
                  profile: 'nanxian',
                  text: 'ev.nanxian_talk.line_9',
                },
              ],
            },
            {
              label: 'ev.nanxian_talk.opt_10',
              actions: [
                {
                  type: 'checkMorality',
                  op: 'gte',
                  value: BALANCE.morality.righteousThreshold,
                  onTrue: [
                    {
                      type: 'dialogue',
                      speaker: 'char.nanxian.name',
                      profile: 'nanxian',
                      text: 'ev.nanxian_talk.line_12',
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
                          speaker: 'char.nanxian.name',
                          profile: 'nanxian',
                          text: 'ev.nanxian_talk.line_14',
                        },
                      ],
                      onFalse: [
                        {
                          type: 'dialogue',
                          speaker: 'char.nanxian.name',
                          profile: 'nanxian',
                          text: 'ev.nanxian_talk.line_16',
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              label: 'ev.nanxian_talk.opt_17',
              actions: [{ type: 'showWhereabouts', speaker: 'char.nanxian.name', profile: 'nanxian' }],
            },
            { label: 'ev.nanxian_talk.opt_18', actions: [] },
          ],
        },
      ],
    },
  ],

  // === 客栈 ===
  inn_rest_heluo: [
    { type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_heluo.line_2' },
    {
      type: 'choice',
      options: [
        {
          label: 'ev.inn_rest_heluo.opt_3',
          actions: [
            { type: 'spendSilver', amount: 20, onSuccess: [{ type: 'healParty' }, { type: 'toast', text: 'ev.inn_rest_heluo.toast_4' }], onFail: [{ type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_heluo.line_6' }] },
          ],
        },
        {
          label: 'ev.inn_rest_heluo.opt_7',
          actions: [
            {
              type: 'spendSilver',
              amount: 40,
              onSuccess: [
                { type: 'changeMorality', delta: 2 },
                { type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_heluo.line_9' },
              ],
              onFail: [
                { type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_heluo.line_11' },
              ],
            },
          ],
        },
        {
          label: 'ev.inn_rest_heluo.opt_12',
          actions: [
            { type: 'changeMorality', delta: -8 },
            { type: 'healParty' },
            { type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_heluo.line_14' },
            { type: 'toast', text: 'ev.inn_rest_heluo.toast_15' },
          ],
        },
        {
          label: 'ev.inn_rest_heluo.opt_16',
          actions: [{ type: 'showRumor', speaker: 'char.innkeeper.name', profile: 'innkeeper' }],
        },
        { label: 'ev.inn_rest_heluo.opt_18', actions: [] },
      ],
    },
  ],

  inn_rest_yuelai: [
    { type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_yuelai.line_2' },
    {
      type: 'choice',
      options: [
        {
          label: 'ev.inn_rest_yuelai.opt_3',
          actions: [
            { type: 'spendSilver', amount: 20, onSuccess: [{ type: 'healParty' }, { type: 'toast', text: 'ev.inn_rest_yuelai.toast_4' }], onFail: [{ type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_yuelai.line_6' }] },
          ],
        },
        {
          label: 'ev.inn_rest_heluo.opt_12',
          actions: [
            { type: 'changeMorality', delta: -8 },
            { type: 'healParty' },
            { type: 'dialogue', speaker: 'char.innkeeper.name', profile: 'innkeeper', text: 'ev.inn_rest_heluo.line_14' },
            { type: 'toast', text: 'ev.inn_rest_heluo.toast_15' },
          ],
        },
        {
          label: 'ev.inn_rest_heluo.opt_16',
          actions: [{ type: 'showRumor', speaker: 'char.innkeeper.name', profile: 'innkeeper' }],
        },
        { label: 'ev.inn_rest_yuelai.opt_13', actions: [] },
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
          speaker: 'char.inn_sparrer.name',
          profile: 'inn_sparrer',
          text: 'ev.sparring_heluo.line_6',
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: 'char.inn_sparrer.name', profile: 'inn_sparrer', text: 'ev.sparring_heluo.line_2' },
        {
          type: 'choice',
          options: [
            { label: 'ev.sparring_heluo.opt_3', actions: [{ type: 'startBattle', battleId: 'sparring_heluo' }] },
            { label: 'ev.sparring_heluo.opt_4', actions: [] },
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
        { type: 'dialogue', speaker: 'char.hu_fei.name', companionId: 'hu_fei', text: 'ev.recruit_hu_fei.line_4' },
        {
          type: 'choice',
          options: [
            {
              label: 'ev.recruit_hu_fei.opt_5',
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
            { label: 'ev.recruit_hu_fei.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [
        { type: 'dialogue', speaker: 'char.hu_fei.name', companionId: 'hu_fei', text: 'ev.recruit_hu_fei.line_2' },
      ],
    },
  ],

  recruit_duan_yu: [
    {
      type: 'checkParty',
      companionId: 'duan_yu',
      onFalse: [
        { type: 'dialogue', speaker: 'char.duan_yu.name', companionId: 'duan_yu', text: 'ev.recruit_duan_yu.line_4' },
        {
          type: 'choice',
          options: [
            {
              label: 'ev.recruit_duan_yu.opt_5',
              actions: [
                {
                  type: 'recruit',
                  companionId: 'duan_yu',
                  onSuccess: [{ type: 'setFlag', flag: 'recruited_duan_yu', value: true }],
                },
              ],
            },
            { label: 'ev.home_rest_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.duan_yu.name', companionId: 'duan_yu', text: 'ev.recruit_duan_yu.line_2' }],
    },
  ],

  recruit_tian_boguang: [
    {
      type: 'checkParty',
      companionId: 'tian_boguang',
      onFalse: [
        { type: 'dialogue', speaker: 'char.tian_boguang.name', companionId: 'tian_boguang', text: 'ev.recruit_tian_boguang.line_4' },
        {
          type: 'choice',
          options: [
            {
              label: 'ev.recruit_tian_boguang.opt_5',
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
            { label: 'ev.recruit_tian_boguang.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.tian_boguang.name', companionId: 'tian_boguang', text: 'ev.recruit_tian_boguang.line_2' }],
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
            { type: 'dialogue', speaker: 'char.wang_yuyan.name', companionId: 'wang_yuyan', text: 'ev.recruit_wang_yuyan.line_4' },
            {
              type: 'choice',
              options: [
                {
                  label: 'ev.recruit_wang_yuyan.opt_5',
                  actions: [
                    {
                      type: 'recruit',
                      companionId: 'wang_yuyan',
                      onSuccess: [{ type: 'setFlag', flag: 'recruited_wang_yuyan', value: true }],
                    },
                  ],
                },
                { label: 'ev.recruit_wang_yuyan.opt_6', actions: [] },
              ],
            },
          ],
          onFalse: [
            {
              type: 'checkParty',
              companionId: 'duan_yu',
              onTrue: [
                { type: 'dialogue', speaker: 'char.wang_yuyan.name', companionId: 'wang_yuyan', text: 'ev.recruit_wang_yuyan.line_8' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: 'ev.recruit_wang_yuyan.opt_5',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'wang_yuyan',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_wang_yuyan', value: true }],
                        },
                      ],
                    },
                    { label: 'ev.recruit_wang_yuyan.opt_6', actions: [] },
                  ],
                },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'char.wang_yuyan.name', companionId: 'wang_yuyan', text: 'ev.recruit_wang_yuyan.line_12' },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.wang_yuyan.name', companionId: 'wang_yuyan', text: 'ev.recruit_wang_yuyan.line_2' }],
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
            { type: 'dialogue', speaker: 'char.xu_zhu.name', companionId: 'xu_zhu', text: 'ev.recruit_xuzhu.line_4' },
            {
              type: 'choice',
              options: [
                {
                  label: 'ev.recruit_xuzhu.opt_5',
                  actions: [
                    {
                      type: 'recruit',
                      companionId: 'xu_zhu',
                      onSuccess: [{ type: 'setFlag', flag: 'recruited_xuzhu', value: true }],
                    },
                  ],
                },
                { label: 'ev.recruit_xuzhu.opt_6', actions: [] },
              ],
            },
          ],
          onFalse: [
            { type: 'dialogue', speaker: 'char.xu_zhu.name', companionId: 'xu_zhu', text: 'ev.recruit_xuzhu.line_8' },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.xu_zhu.name', companionId: 'xu_zhu', text: 'ev.recruit_xuzhu.line_2' }],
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
            { type: 'dialogue', speaker: 'char.linghu_chong.name', companionId: 'linghu_chong', text: 'ev.recruit_linghu.line_4' },
            {
              type: 'choice',
              options: [
                {
                  label: 'ev.recruit_linghu.opt_5',
                  actions: [
                    {
                      type: 'recruit',
                      companionId: 'linghu_chong',
                      onSuccess: [{ type: 'setFlag', flag: 'recruited_linghu', value: true }],
                    },
                  ],
                },
                { label: 'ev.recruit_linghu.opt_6', actions: [] },
              ],
            },
          ],
          onFalse: [
            { type: 'dialogue', speaker: 'char.linghu_chong.name', companionId: 'linghu_chong', text: 'ev.recruit_linghu.line_8' },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.linghu_chong.name', companionId: 'linghu_chong', text: 'ev.recruit_linghu.line_2' }],
    },
  ],

  recruit_cheng_lingsu: [
    {
      type: 'checkParty',
      companionId: 'cheng_lingsu',
      onFalse: [
        { type: 'dialogue', speaker: 'char.cheng_lingsu.name', companionId: 'cheng_lingsu', text: 'ev.recruit_cheng_lingsu.line_4' },
        {
          type: 'choice',
          options: [
            {
              label: 'ev.recruit_cheng_lingsu.opt_5',
              actions: [
                {
                  type: 'recruit',
                  companionId: 'cheng_lingsu',
                  onSuccess: [{ type: 'setFlag', flag: 'recruited_cheng_lingsu', value: true }],
                },
              ],
            },
            { label: 'ev.recruit_cheng_lingsu.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.cheng_lingsu.name', companionId: 'cheng_lingsu', text: 'ev.recruit_cheng_lingsu.line_2' }],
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
            { type: 'dialogue', speaker: 'char.zhang_wuji.name', companionId: 'zhang_wuji', text: 'ev.recruit_zhang_wuji.line_12' },
          ],
          onTrue: [
            {
              type: 'checkMorality',
              op: 'gte',
              value: BALANCE.recruitment.zhangWujiMinMorality,
              onFalse: [
                { type: 'dialogue', speaker: 'char.zhang_wuji.name', companionId: 'zhang_wuji', text: 'ev.recruit_zhang_wuji.line_10' },
              ],
              onTrue: [
                {
                  type: 'checkBooks',
                  count: BALANCE.recruitment.zhangWujiMinBooks,
                  onFalse: [
                    { type: 'dialogue', speaker: 'char.zhang_wuji.name', companionId: 'zhang_wuji', text: 'ev.recruit_zhang_wuji.line_8' },
                  ],
                  onTrue: [
                    { type: 'dialogue', speaker: 'char.zhang_wuji.name', companionId: 'zhang_wuji', text: 'ev.recruit_zhang_wuji.line_4' },
                    {
                      type: 'choice',
                      options: [
                        {
                          label: 'ev.recruit_zhang_wuji.opt_5',
                          actions: [
                            {
                              type: 'recruit',
                              companionId: 'zhang_wuji',
                              onSuccess: [{ type: 'setFlag', flag: 'recruited_zhang_wuji', value: true }],
                            },
                          ],
                        },
                        { label: 'ev.recruit_zhang_wuji.opt_6', actions: [] },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.zhang_wuji.name', companionId: 'zhang_wuji', text: 'ev.recruit_zhang_wuji.line_2' }],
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
            { type: 'dialogue', speaker: 'char.huang_rong.name', companionId: 'huang_rong', text: 'ev.recruit_huang_rong.line_4' },
            {
              type: 'choice',
              options: [
                {
                  label: 'ev.recruit_huang_rong.opt_5',
                  actions: [
                    {
                      type: 'recruit',
                      companionId: 'huang_rong',
                      onSuccess: [{ type: 'setFlag', flag: 'recruited_huang_rong', value: true }],
                    },
                  ],
                },
                { label: 'ev.recruit_huang_rong.opt_6', actions: [] },
              ],
            },
          ],
          onFalse: [
            {
              type: 'checkFlag',
              flag: 'book_05_done',
              onTrue: [
                { type: 'dialogue', speaker: 'char.huang_rong.name', companionId: 'huang_rong', text: 'ev.recruit_huang_rong.line_8' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'char.huang_rong.name', companionId: 'huang_rong', text: 'ev.recruit_huang_rong.line_10' },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.huang_rong.name', companionId: 'huang_rong', text: 'ev.recruit_huang_rong.line_2' }],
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
            { type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.recruit_xiaolongnv.line_10' },
          ],
          onTrue: [
            {
              type: 'checkBooks',
              count: BALANCE.recruitment.xiaoLongnvMinBooks,
              onFalse: [
                { type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.recruit_xiaolongnv.line_8' },
              ],
              onTrue: [
                { type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.recruit_xiaolongnv.line_4' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: 'ev.recruit_xiaolongnv.opt_5',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'xiao_longnv',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_xiaolongnv', value: true }],
                        },
                      ],
                    },
                    { label: 'ev.recruit_wang_yuyan.opt_6', actions: [] },
                  ],
                },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.recruit_xiaolongnv.line_2' }],
    },
  ],

  // === 门派与支线 ===
  fuwei_event: [
    {
      type: 'checkFlag',
      flag: 'fuwei_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.lin_pingzhi.name', profile: 'lin_pingzhi', text: 'ev.fuwei_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.fuwei_event.opt_5', actions: [{ type: 'startBattle', battleId: 'fuwei_bandits' }] },
            {
              label: 'ev.fuwei_event.opt_6',
              actions: [
                { type: 'changeMorality', delta: -8 },
                { type: 'giveItem', itemId: 'manual_bixie', qty: 1 },
                { type: 'setFlag', flag: 'fuwei_done', value: true },
                { type: 'dialogue', speaker: 'char.lin_pingzhi.name', profile: 'lin_pingzhi', text: 'ev.fuwei_event.line_8' },
              ],
            },
            { label: 'ev.fuwei_event.opt_9', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.lin_pingzhi.name', profile: 'lin_pingzhi', text: 'ev.fuwei_event.line_2' }],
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
            { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.shaolin_event.line_2' },
            { type: 'giveItem', itemId: 'jiuhua_pill', qty: 1 },
            { type: 'setFlag', flag: 'shaolin_blessing_done', value: true },
          ],
        },
        { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.shaolin_event.line_4' },
      ],
      onFalse: [
        {
          type: 'checkMorality',
          op: 'lt',
          value: BALANCE.morality.evilThreshold,
          onTrue: [
            { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.shaolin_event.line_6' },
          ],
          onFalse: [
            { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.shaolin_event.line_8' },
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
          speaker: 'char.monk_guide.name',
          profile: 'monk_guide',
          text: 'ev.shaolin_event.line_17',
        },
        {
          type: 'choice',
          options: [
            {
              label: 'ev.shaolin_event.opt_10',
              actions: [
                {
                  type: 'spendSilver',
                  amount: 50,
                  onSuccess: [
                    { type: 'changeMorality', delta: 3 },
                    { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.shaolin_event.line_12' },
                  ],
                  onFail: [
                    { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.shaolin_event.line_14' },
                  ],
                },
              ],
            },
            { label: 'ev.shaolin_event.opt_15', actions: [] },
          ],
        },
      ],
      onAllowed: [
        {
          type: 'choice',
          options: [
            { label: 'ev.shaolin_event.opt_9', actions: [{ type: 'startBattle', battleId: 'shaolin_spar' }] },
            {
              label: 'ev.shaolin_event.opt_10',
              actions: [
                {
                  type: 'spendSilver',
                  amount: 50,
                  onSuccess: [
                    { type: 'changeMorality', delta: 3 },
                    { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.shaolin_event.line_12' },
                  ],
                  onFail: [
                    { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.shaolin_event.line_14' },
                  ],
                },
              ],
            },
            { label: 'ev.shaolin_event.opt_15', actions: [] },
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
          speaker: 'char.zhang_sanfeng.name',
          enemyProfile: 'zhang_sanfeng',
          text: 'ev.wudang_event.line_6',
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: 'char.zhang_sanfeng.name', enemyProfile: 'zhang_sanfeng', text: 'ev.wudang_event.line_2' },
        {
          type: 'choice',
          options: [
            { label: 'ev.wudang_event.opt_3', actions: [{ type: 'startBattle', battleId: 'wudang_spar' }] },
            { label: 'ev.wudang_event.opt_4', actions: [] },
          ],
        },
      ],
    },
  ],

  huashan_sect_event: [
    { type: 'dialogue', speaker: 'char.huashan_disciple.name', profile: 'huashan_disciple', text: 'ev.huashan_sect_event.line_2' },
  ],

  feng_qingyang_event: [
    {
      type: 'checkSparringGate',
      gateId: 'feng_qingyang_spar',
      onTooWeak: [
        {
          type: 'dialogue',
          speaker: 'char.feng_qingyang.name',
          enemyProfile: 'feng_qingyang',
          text: 'ev.feng_qingyang_event.line_11',
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: 'char.feng_qingyang.name', enemyProfile: 'feng_qingyang', text: 'ev.feng_qingyang_event.line_2' },
        {
          type: 'choice',
          options: [
            { label: 'ev.feng_qingyang_event.opt_3', actions: [{ type: 'startBattle', battleId: 'feng_qingyang_spar' }] },
            {
              label: 'ev.feng_qingyang_event.opt_4',
              actions: [
                {
                  type: 'dialogue',
                  speaker: 'char.feng_qingyang.name',
                  enemyProfile: 'feng_qingyang',
                  text: 'ev.feng_qingyang_event.line_6',
                },
                {
                  type: 'dialogue',
                  speaker: 'char.feng_qingyang.name',
                  enemyProfile: 'feng_qingyang',
                  text: 'ev.feng_qingyang_event.line_8',
                },
              ],
            },
            { label: 'ev.feng_qingyang_event.opt_9', actions: [] },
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
            { type: 'dialogue', speaker: 'char.su_xinghe.name', profile: 'su_xinghe', text: 'ev.leigu_event.line_4' },
            { type: 'giveItem', itemId: 'manual_poison', qty: 1 },
            { type: 'giveItem', itemId: 'heiyu_ointment', qty: 1 },
            { type: 'setFlag', flag: 'leigu_done', value: true },
          ],
          onFalse: [
            { type: 'dialogue', speaker: 'char.su_xinghe.name', profile: 'su_xinghe', text: 'ev.leigu_event.line_6' },
            { type: 'giveItem', itemId: 'manual_six_meridian', qty: 1 },
            { type: 'giveItem', itemId: 'jiuhua_pill', qty: 2 },
            { type: 'changeMorality', delta: 3 },
            { type: 'setFlag', flag: 'leigu_done', value: true },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.su_xinghe.name', profile: 'su_xinghe', text: 'ev.leigu_event.line_2' }],
    },
  ],

  pili_event: [
    {
      type: 'checkFlag',
      flag: 'pili_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.pili_master.name', profile: 'pili_master', text: 'ev.pili_event.line_4' },
        { type: 'giveItem', itemId: 'pili_bomb', qty: 4 },
        { type: 'setFlag', flag: 'pili_done', value: true },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.pili_master.name', profile: 'pili_master', text: 'ev.pili_event.line_2' }],
    },
  ],

  binghuo_event: [
    {
      type: 'checkFlag',
      flag: 'binghuo_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.xie_xun.name', profile: 'xie_xun', text: 'ev.binghuo_event.line_4' },
        { type: 'changeMorality', delta: 3 },
        { type: 'setFlag', flag: 'binghuo_done', value: true },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.xie_xun.name', profile: 'xie_xun', text: 'ev.binghuo_event.line_2' }],
    },
  ],

  saodi_spar_event: [
    {
      type: 'checkSparringGate',
      gateId: 'saodi_spar',
      onTooWeak: [
        {
          type: 'dialogue',
          speaker: 'char.saodi_monk.name',
          enemyProfile: 'saodi_monk',
          text: 'ev.saodi_spar_event.line_6',
        },
      ],
      onAllowed: [
        {
          type: 'dialogue',
          speaker: 'char.saodi_monk.name',
          enemyProfile: 'saodi_monk',
          text: 'ev.saodi_spar_event.line_2',
        },
        {
          type: 'choice',
          options: [
            { label: 'ev.saodi_spar_event.opt_3', actions: [{ type: 'startBattle', battleId: 'saodi_spar' }] },
            { label: 'ev.saodi_spar_event.opt_4', actions: [] },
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
        { type: 'dialogue', speaker: 'char.zhou_botong.name', profile: 'zhou_botong', text: 'ev.zuoyou_event.line_6' },
        { type: 'giveItem', itemId: 'manual_zuoyou', qty: 1 },
        { type: 'setFlag', flag: 'zuoyou_given', value: true },
      ],
      onTrue: [
        { type: 'dialogue', speaker: 'char.zhou_botong.name', profile: 'zhou_botong', text: 'ev.zuoyou_event.line_2' },
        {
          type: 'choice',
          options: [
            { label: 'ev.zuoyou_event.opt_3', actions: [{ type: 'startBattle', battleId: 'zhou_botong_spar' }] },
            { label: 'ev.zuoyou_event.opt_4', actions: [] },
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
        { type: 'dialogue', speaker: 'char.miao_renfeng.name', enemyProfile: 'miao_renfeng', text: 'ev.book_01_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_01_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_01_battle' }] },
            { label: 'ev.book_01_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.miao_renfeng.name', enemyProfile: 'miao_renfeng', text: 'ev.book_01_event.line_2' }],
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
            { type: 'dialogue', speaker: 'char.tian_guinong.name', enemyProfile: 'tian_guinong', text: 'ev.book_02_event.line_4' },
            { type: 'startBattle', battleId: 'book_02_battle' },
          ],
          onFalse: [
            { type: 'dialogue', speaker: 'char.tian_guinong.name', enemyProfile: 'tian_guinong', text: 'ev.book_02_event.line_6' },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'ev.book_02_event.speaker_1', profile: 'stone_statue', text: 'ev.book_02_event.line_2' }],
    },
  ],

  book_03_event: [
    {
      type: 'checkFlag',
      flag: 'book_03_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.xuedao_laozu.name', enemyProfile: 'xuedao_laozu', text: 'ev.book_03_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_03_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_03_battle' }] },
            { label: 'ev.book_03_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'ev.book_03_event.speaker_1', profile: 'stone_statue', text: 'ev.book_03_event.line_2' }],
    },
  ],

  book_04_event: [
    {
      type: 'checkFlag',
      flag: 'book_04_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.murong_fu.name', enemyProfile: 'murong_fu', text: 'ev.book_04_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_04_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_04_battle' }] },
            { label: 'ev.book_04_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.murong_fu.name', enemyProfile: 'murong_fu', text: 'ev.book_04_event.line_2' }],
    },
  ],

  book_05_event: [
    {
      type: 'checkFlag',
      flag: 'book_05_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.guo_jing.name', companionId: 'guo_jing', text: 'ev.book_05_event.line_12' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_05_event.opt_13', actions: [{ type: 'startBattle', battleId: 'book_05_battle' }] },
            { label: 'ev.book_05_event.opt_14', actions: [] },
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
                { type: 'dialogue', speaker: 'char.guo_jing.name', companionId: 'guo_jing', text: 'ev.book_05_event.line_10' },
              ],
              onTrue: [
                {
                  type: 'checkBooks',
                  count: BALANCE.recruitment.guoJingMinBooks,
                  onFalse: [
                    { type: 'dialogue', speaker: 'char.guo_jing.name', companionId: 'guo_jing', text: 'ev.book_05_event.line_8' },
                  ],
                  onTrue: [
                    { type: 'dialogue', speaker: 'char.guo_jing.name', companionId: 'guo_jing', text: 'ev.book_05_event.line_4' },
                    {
                      type: 'choice',
                      options: [
                        {
                          label: 'ev.book_05_event.opt_5',
                          actions: [
                            {
                              type: 'recruit',
                              companionId: 'guo_jing',
                              onSuccess: [{ type: 'setFlag', flag: 'recruited_guo_jing', value: true }],
                            },
                          ],
                        },
                        { label: 'ev.book_05_event.opt_6', actions: [] },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
          onTrue: [{ type: 'dialogue', speaker: 'char.guo_jing.name', companionId: 'guo_jing', text: 'ev.book_05_event.line_2' }],
        },
      ],
    },
  ],

  book_06_event: [
    {
      type: 'checkFlag',
      flag: 'book_06_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.gaochang_guardian.name', enemyProfile: 'gaochang_guardian', text: 'ev.book_06_event.line_8' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_06_event.opt_9', actions: [{ type: 'startBattle', battleId: 'book_06_battle' }] },
            { label: 'ev.book_06_event.opt_10', actions: [] },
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
                { type: 'dialogue', speaker: 'char.gaochang_guardian.name', enemyProfile: 'gaochang_guardian', text: 'ev.book_06_event.line_4' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'char.gaochang_guardian.name', enemyProfile: 'gaochang_guardian', text: 'ev.book_06_event.line_6' },
              ],
            },
          ],
          onTrue: [
            { type: 'dialogue', speaker: 'char.gaochang_guardian.name', enemyProfile: 'gaochang_guardian', text: 'ev.book_06_event.line_2' },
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
        { type: 'dialogue', speaker: 'char.hong_antong.name', enemyProfile: 'hong_antong', text: 'ev.book_07_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_07_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_07_battle' }] },
            { label: 'ev.book_07_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'ev.book_07_event.speaker_1', profile: 'stone_statue', text: 'ev.book_07_event.line_2' }],
    },
  ],

  book_08_event: [
    {
      type: 'checkFlag',
      flag: 'book_08_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.dongfang_bubai.name', enemyProfile: 'dongfang_bubai', text: 'ev.book_08_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_08_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_08_battle' }] },
            { label: 'ev.book_08_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'loc.heimu_cliff.name', profile: 'stone_statue', text: 'ev.book_08_event.line_2' }],
    },
  ],

  book_09_event: [
    {
      type: 'checkFlag',
      flag: 'book_09_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.kasli.name', profile: 'kasli', text: 'ev.book_09_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_09_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_09_battle' }] },
            { label: 'ev.book_09_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.kasli.name', profile: 'kasli', text: 'ev.book_09_event.line_2' }],
    },
  ],

  book_10_event: [
    {
      type: 'checkFlag',
      flag: 'book_10_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.book_10_event.line_12' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_10_event.opt_13', actions: [{ type: 'startBattle', battleId: 'book_10_battle' }] },
            { label: 'ev.book_05_event.opt_14', actions: [] },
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
                { type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.book_10_event.line_2' },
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
                { type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.book_10_event.line_10' },
              ],
              onTrue: [
                { type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.book_10_event.line_6' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: 'ev.book_10_event.opt_7',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'yang_guo',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_yang_guo', value: true }],
                        },
                      ],
                    },
                    { label: 'ev.book_10_event.opt_8', actions: [] },
                  ],
                },
              ],
            },
          ],
          onTrue: [{ type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.book_10_event.line_4' }],
        },
      ],
    },
  ],

  book_11_event: [
    {
      type: 'checkFlag',
      flag: 'book_11_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.longmu_master.name', enemyProfile: 'longmu_master', text: 'ev.book_11_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_11_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_11_battle' }] },
            { label: 'ev.book_09_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.longmu_master.name', enemyProfile: 'longmu_master', text: 'ev.book_11_event.line_2' }],
    },
  ],

  book_12_event: [
    {
      type: 'checkFlag',
      flag: 'book_12_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.cheng_kun.name', enemyProfile: 'cheng_kun', text: 'ev.book_12_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_12_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_12_battle' }] },
            { label: 'ev.book_12_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'loc.bright_peak.name', profile: 'stone_statue', text: 'ev.book_12_event.line_2' }],
    },
  ],

  book_13_event: [
    {
      type: 'checkFlag',
      flag: 'book_13_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.yuan_chengzhi.name', enemyProfile: 'yuan_chengzhi', text: 'ev.book_13_event.line_10' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_13_event.opt_11', actions: [{ type: 'startBattle', battleId: 'book_13_battle' }] },
            { label: 'ev.book_05_event.opt_6', actions: [] },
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
                { type: 'dialogue', speaker: 'char.yuan_chengzhi.name', companionId: 'yuan_chengzhi', text: 'ev.book_13_event.line_8' },
              ],
              onTrue: [
                { type: 'dialogue', speaker: 'char.yuan_chengzhi.name', companionId: 'yuan_chengzhi', text: 'ev.book_13_event.line_4' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: 'ev.book_13_event.opt_5',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'yuan_chengzhi',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_yuan_chengzhi', value: true }],
                        },
                      ],
                    },
                    { label: 'ev.book_10_event.opt_8', actions: [] },
                  ],
                },
              ],
            },
          ],
          onTrue: [{ type: 'dialogue', speaker: 'char.yuan_chengzhi.name', companionId: 'yuan_chengzhi', text: 'ev.book_13_event.line_2' }],
        },
      ],
    },
  ],

  book_14_event: [
    {
      type: 'checkFlag',
      flag: 'book_14_done',
      onFalse: [
        { type: 'dialogue', speaker: 'char.yuanyang_guard.name', enemyProfile: 'yuanyang_guard', text: 'ev.book_14_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.book_14_event.opt_5', actions: [{ type: 'startBattle', battleId: 'book_14_battle' }] },
            { label: 'ev.book_14_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.yuanyang_guard.name', enemyProfile: 'yuanyang_guard', text: 'ev.book_14_event.line_2' }],
    },
  ],

  // === 华山论剑 & 圣堂 ===
  sacred_hall_event: [
    {
      type: 'checkBooks',
      count: 14,
      onFalse: [
        { type: 'dialogue', speaker: 'char.stone_statue.name', profile: 'stone_statue', text: 'ev.sacred_hall_event.line_14' },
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
              speaker: 'char.stone_statue.name',
              profile: 'stone_statue',
              textTemplate: 'ev.sacred_hall_event.summit_2',
            },
            {
              type: 'choice',
              options: [
                { label: 'ev.sacred_hall_event.opt_3', actions: [{ type: 'startBattle', battleId: 'huashan_summit_righteous' }] },
                { label: 'ev.sacred_hall_event.opt_4', actions: [] },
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
                  speaker: 'char.stone_statue.name',
                  profile: 'stone_statue',
                  textTemplate: 'ev.sacred_hall_event.summit_6',
                },
                {
                  type: 'choice',
                  options: [
                    { label: 'ev.sacred_hall_event.opt_7', actions: [{ type: 'startBattle', battleId: 'huashan_summit_evil' }] },
                    { label: 'ev.sacred_hall_event.opt_4', actions: [] },
                  ],
                },
              ],
              onFalse: [
                {
                  type: 'announceSummit',
                  battleId: 'huashan_summit_battle',
                  speaker: 'char.stone_statue.name',
                  profile: 'stone_statue',
                  textTemplate: 'ev.sacred_hall_event.summit_10',
                },
                {
                  type: 'choice',
                  options: [
                    { label: 'ev.sacred_hall_event.opt_11', actions: [{ type: 'startBattle', battleId: 'huashan_summit_battle' }] },
                    { label: 'ev.sacred_hall_event.opt_4', actions: [] },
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
    { type: 'dialogue', speaker: 'char.beichou.name', profile: 'beichou', text: 'ev.beichou_talk.line_2' },
    {
      type: 'choice',
      options: [
        {
          label: 'ev.beichou_talk.opt_3',
          actions: [{ type: 'buyBookIntel', tier: 'early', speaker: 'char.beichou.name', profile: 'beichou' }],
        },
        {
          label: 'ev.beichou_talk.opt_4',
          actions: [{ type: 'buyBookIntel', tier: 'mid', speaker: 'char.beichou.name', profile: 'beichou' }],
        },
        {
          label: 'ev.beichou_talk.opt_5',
          actions: [{ type: 'buyBookIntel', tier: 'late', speaker: 'char.beichou.name', profile: 'beichou' }],
        },
        {
          label: 'ev.beichou_talk.opt_6',
          actions: [
            {
              type: 'choice',
              prompt: 'ev.beichou_talk.prompt_7',
              repeat: true,
              showSilver: true,
              options: [
                {
                  label: 'ev.beichou_talk.opt_8',
                  actions: [
                    {
                      type: 'spendSilver',
                      amount: BALANCE.intel.rareGoods.tianwangPillPrice,
                      onSuccess: [
                        { type: 'giveItem', itemId: 'tianwang_pill', qty: 2 },
                        { type: 'toast', text: 'ev.beichou_talk.toast_9' },
                      ],
                      onFail: [{ type: 'toast', text: 'ev.beichou_talk.toast_10' }],
                    },
                  ],
                },
                {
                  label: 'ev.beichou_talk.opt_11',
                  actions: [
                    {
                      type: 'spendSilver',
                      amount: BALANCE.intel.rareGoods.shengshengPillPrice,
                      onSuccess: [
                        { type: 'giveItem', itemId: 'shengsheng_pill', qty: 2 },
                        { type: 'toast', text: 'ev.beichou_talk.toast_12' },
                      ],
                      onFail: [{ type: 'toast', text: 'ev.beichou_talk.toast_10' }],
                    },
                  ],
                },
                {
                  label: 'ev.beichou_talk.opt_14',
                  actions: [
                    {
                      type: 'spendSilver',
                      amount: BALANCE.intel.rareGoods.piliBombPackPrice,
                      onSuccess: [
                        { type: 'giveItem', itemId: 'pili_bomb', qty: 6 },
                        { type: 'toast', text: 'ev.beichou_talk.toast_15' },
                      ],
                      onFail: [{ type: 'toast', text: 'ev.beichou_talk.toast_10' }],
                    },
                  ],
                },
                {
                  label: 'ev.beichou_talk.opt_17',
                  actions: [
                    {
                      type: 'spendSilver',
                      amount: BALANCE.intel.rareGoods.bingpoNeedlePackPrice,
                      onSuccess: [
                        { type: 'giveItem', itemId: 'bingpo_needle', qty: 6 },
                        { type: 'toast', text: 'ev.beichou_talk.toast_18' },
                      ],
                      onFail: [{ type: 'toast', text: 'ev.beichou_talk.toast_10' }],
                    },
                  ],
                },
                { label: 'ev.beichou_talk.opt_20', exitLoop: true, actions: [] },
              ],
            },
          ],
        },
        {
          label: 'ev.beichou_talk.opt_21',
          actions: [{ type: 'showRumor', speaker: 'char.beichou.name', profile: 'beichou' }],
        },
        {
          label: 'ev.nanxian_talk.opt_17',
          actions: [{ type: 'showWhereabouts', speaker: 'char.beichou.name', profile: 'beichou' }],
        },
        {
          label: 'ev.nanxian_talk.opt_18',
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
        { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.xueshan_sect_event.line_6' },
        {
          type: 'choice',
          options: [
            { label: 'ev.xueshan_sect_event.opt_7', actions: [{ type: 'startBattle', battleId: 'xueshan_monk_spar' }] },
            { label: 'ev.xueshan_sect_event.opt_4', actions: [] },
          ],
        },
      ],
      onTrue: [
        { type: 'dialogue', speaker: 'char.monk_guide.name', profile: 'monk_guide', text: 'ev.xueshan_sect_event.line_2' },
        {
          type: 'choice',
          options: [
            { label: 'ev.xueshan_sect_event.opt_3', actions: [{ type: 'startBattle', battleId: 'xueshan_spar' }] },
            { label: 'ev.xueshan_sect_event.opt_4', actions: [] },
          ],
        },
      ],
    },
  ],

  motian_cliff_event: [
    { type: 'dialogue', speaker: 'npc.npc_motian_stele.name', profile: 'stone_statue', text: 'ev.motian_cliff_event.line_2' },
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
                { type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.shendiao_cave_event.line_4' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'npc.npc_shendiao_stele.name', profile: 'stone_statue', text: 'ev.shendiao_cave_event.line_2' },
              ],
            },
          ],
          onTrue: [
            { type: 'dialogue', speaker: 'npc.npc_shendiao_stele.name', profile: 'stone_statue', text: 'ev.shendiao_cave_event.line_2' },
          ],
        },
      ],
      onFalse: [
        { type: 'dialogue', speaker: 'npc.npc_shendiao_stele.name', profile: 'stone_statue', text: 'ev.shendiao_cave_event.line_2' },
      ],
    },
  ],

  wuliang_cave_event: [
    { type: 'dialogue', speaker: 'npc.npc_wuliang_stele.name', profile: 'stone_statue', text: 'ev.wuliang_cave_event.line_2' },
  ],

  lingshe_island_event: [
    { type: 'dialogue', speaker: 'npc.npc_lingshe_stele.name', profile: 'stone_statue', text: 'ev.lingshe_island_event.line_2' },
  ],

  // === 核心主角入队与五绝轻量试炼（#57） ===
  huang_yaoshi_trial: [
    {
      type: 'checkSparringGate',
      gateId: 'huang_yaoshi_trial',
      onTooWeak: [
        {
          type: 'dialogue',
          speaker: 'char.huang_yaoshi.name',
          enemyProfile: 'huang_yaoshi',
          text: 'ev.huang_yaoshi_trial.line_15',
        },
      ],
      onAllowed: [
        {
          type: 'checkFlag',
          flag: 'huang_yaoshi_trial_won',
          onFalse: [
            { type: 'dialogue', speaker: 'char.huang_yaoshi.name', enemyProfile: 'huang_yaoshi', text: 'ev.huang_yaoshi_trial.line_7' },
            {
              type: 'choice',
              options: [
                { label: 'ev.huang_yaoshi_trial.opt_3', actions: [{ type: 'startBattle', battleId: 'huang_yaoshi_trial' }] },
                { label: 'ev.huang_yaoshi_trial.opt_5', actions: [] },
              ],
            },
          ],
          onTrue: [
            {
              type: 'checkBooks',
              count: BALANCE.bosses.taohuaDuoMinBooks,
              onFalse: [
                { type: 'dialogue', speaker: 'char.huang_yaoshi.name', enemyProfile: 'huang_yaoshi', text: 'ev.huang_yaoshi_trial.line_7' },
                {
                  type: 'choice',
                  options: [
                    { label: 'ev.huang_yaoshi_trial.opt_3', actions: [{ type: 'startBattle', battleId: 'huang_yaoshi_trial' }] },
                    { label: 'ev.huang_yaoshi_trial.opt_5', actions: [] },
                  ],
                },
              ],
              onTrue: [
                { type: 'dialogue', speaker: 'char.huang_yaoshi.name', enemyProfile: 'huang_yaoshi', text: 'ev.huang_yaoshi_trial.line_2' },
                {
                  type: 'choice',
                  options: [
                    { label: 'ev.huang_yaoshi_trial.opt_3', actions: [{ type: 'startBattle', battleId: 'huang_yaoshi_trial' }] },
                    { label: 'ev.huang_yaoshi_trial.opt_4', actions: [{ type: 'startBattle', battleId: 'taohua_duo_trial' }] },
                    { label: 'ev.huang_yaoshi_trial.opt_5', actions: [] },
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
          speaker: 'char.hong_qigong.name',
          enemyProfile: 'hong_qigong',
          text: 'ev.hong_qigong_trial.line_6',
        },
      ],
      onAllowed: [
        { type: 'dialogue', speaker: 'char.hong_qigong.name', enemyProfile: 'hong_qigong', text: 'ev.hong_qigong_trial.line_2' },
        {
          type: 'choice',
          options: [
            { label: 'ev.hong_qigong_trial.opt_3', actions: [{ type: 'startBattle', battleId: 'hong_qigong_trial' }] },
            { label: 'ev.hong_qigong_trial.opt_4', actions: [] },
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
        { type: 'dialogue', speaker: 'char.persian_envoy.name', enemyProfile: 'persian_envoy', text: 'ev.lingshe_persian_event.line_4' },
        {
          type: 'choice',
          options: [
            { label: 'ev.lingshe_persian_event.opt_5', actions: [{ type: 'startBattle', battleId: 'lingshe_persian_battle' }] },
            { label: 'ev.book_03_event.opt_6', actions: [] },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.persian_envoy.name', enemyProfile: 'persian_envoy', text: 'ev.lingshe_persian_event.line_2' }],
    },
  ],

  recruit_di_yun: [
    {
      type: 'checkParty',
      companionId: 'di_yun',
      onTrue: [{ type: 'dialogue', speaker: 'char.di_yun.name', companionId: 'di_yun', text: 'ev.recruit_di_yun.line_2' }],
      onFalse: [
        {
          type: 'checkFlag',
          flag: 'book_03_done',
          onFalse: [{ type: 'dialogue', speaker: 'char.di_yun.name', companionId: 'di_yun', text: 'ev.recruit_di_yun.line_10' }],
          onTrue: [
            {
              type: 'checkMorality',
              op: 'gte',
              value: BALANCE.recruitment.diYunMinMorality,
              onFalse: [{ type: 'dialogue', speaker: 'char.di_yun.name', companionId: 'di_yun', text: 'ev.recruit_di_yun.line_8' }],
              onTrue: [
                { type: 'dialogue', speaker: 'char.di_yun.name', companionId: 'di_yun', text: 'ev.recruit_di_yun.line_4' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: 'ev.recruit_di_yun.opt_5',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'di_yun',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_di_yun', value: true }],
                        },
                      ],
                    },
                    { label: 'ev.recruit_di_yun.opt_6', actions: [] },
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
      onTrue: [{ type: 'dialogue', speaker: 'char.shi_potian.name', companionId: 'shi_potian', text: 'ev.recruit_shi_potian.line_2' }],
      onFalse: [
        {
          type: 'checkFlag',
          flag: 'book_11_done',
          onFalse: [{ type: 'dialogue', speaker: 'char.shi_potian.name', companionId: 'shi_potian', text: 'ev.recruit_shi_potian.line_10' }],
          onTrue: [
            {
              type: 'checkBooks',
              count: BALANCE.recruitment.shiPotianMinBooks,
              onFalse: [{ type: 'dialogue', speaker: 'char.shi_potian.name', companionId: 'shi_potian', text: 'ev.recruit_shi_potian.line_8' }],
              onTrue: [
                { type: 'dialogue', speaker: 'char.shi_potian.name', companionId: 'shi_potian', text: 'ev.recruit_shi_potian.line_4' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: 'ev.recruit_shi_potian.opt_5',
                      actions: [
                        {
                          type: 'recruit',
                          companionId: 'shi_potian',
                          onSuccess: [{ type: 'setFlag', flag: 'recruited_shi_potian', value: true }],
                        },
                      ],
                    },
                    { label: 'ev.recruit_shi_potian.opt_6', actions: [] },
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
