import type { EventStep } from '../../types.ts';
import type { GameEventIds } from './ids.ts';
import { BALANCE } from '../../config/balance.ts';

export const TRIAL_EVENTS = {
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
                { label: 'ev.huang_yaoshi_trial.opt_summon_zhou', actions: [{ type: 'startBattle', battleId: 'zhou_botong_spar' }] },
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
                    { label: 'ev.huang_yaoshi_trial.opt_summon_zhou', actions: [{ type: 'startBattle', battleId: 'zhou_botong_spar' }] },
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
        {
          type: 'checkParty',
          companionId: 'zhang_wuji',
          onFalse: [
            {
              type: 'checkFlag',
              flag: 'binghuo_reunion_done',
              onTrue: [
                { type: 'dialogue', speaker: 'char.jinhua_popo.name', enemyProfile: 'jinhua_popo', text: 'ev.lingshe_persian_event.need_wuji_bright_peak' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'char.jinhua_popo.name', enemyProfile: 'jinhua_popo', text: 'ev.lingshe_persian_event.need_wuji' },
              ],
            },
          ],
          onTrue: [
            {
              type: 'checkFlag',
              flag: 'book_12_done',
              onFalse: [
                { type: 'dialogue', speaker: 'char.zhang_wuji.name', companionId: 'zhang_wuji', text: 'ev.lingshe_persian_event.need_bright_peak' },
              ],
              onTrue: [
                { type: 'dialogue', speaker: 'char.jinhua_popo.name', enemyProfile: 'jinhua_popo', text: 'ev.lingshe_persian_event.jinhua_intro' },
                {
                  type: 'choice',
                  options: [
                    {
                      label: 'ev.lingshe_persian_event.opt_5',
                      actions: [
                        { type: 'dialogue', speaker: 'char.daiqisi.name', enemyProfile: 'daiqisi', text: 'ev.lingshe_persian_event.daiqisi_reveal' },
                        { type: 'startBattle', battleId: 'lingshe_persian_battle' },
                      ],
                    },
                    { label: 'ev.book_03_event.opt_6', actions: [] },
                  ],
                },
              ],
            },
          ],
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.daiqisi.name', enemyProfile: 'daiqisi', text: 'ev.lingshe_persian_event.daiqisi_after' }],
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
  ]
} satisfies Record<string, EventStep<GameEventIds>[]>;
