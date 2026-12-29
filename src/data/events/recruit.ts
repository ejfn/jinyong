import type { EventStep } from '../../types.ts';
import type { GameEventIds } from './ids.ts';
import { BALANCE } from '../../config/balance.ts';

export const RECRUIT_EVENTS = {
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
        {
          type: 'checkFlag',
          flag: 'wuliang_statue_seen',
          onFalse: [
            { type: 'dialogue', speaker: 'char.duan_yu.name', companionId: 'duan_yu', text: 'ev.recruit_duan_yu.need_statue' },
          ],
          onTrue: [
            {
              type: 'checkFlag',
              flag: 'book_04_done',
              onTrue: [
                { type: 'dialogue', speaker: 'char.duan_yu.name', companionId: 'duan_yu', text: 'ev.recruit_duan_yu.after_yanziwu' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'char.duan_yu.name', companionId: 'duan_yu', text: 'ev.recruit_duan_yu.line_4' },
              ],
            },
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
            {
              type: 'checkFlag',
              flag: 'book_08_done',
              onTrue: [
                { type: 'dialogue', speaker: 'char.linghu_chong.name', companionId: 'linghu_chong', text: 'ev.recruit_linghu.post_heimu' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'char.linghu_chong.name', companionId: 'linghu_chong', text: 'ev.recruit_linghu.line_4' },
              ],
            },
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
            {
              type: 'checkFlag',
              flag: 'book_08_done',
              onTrue: [
                { type: 'dialogue', speaker: 'char.linghu_chong.name', companionId: 'linghu_chong', text: 'ev.recruit_linghu.post_heimu_short' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'char.linghu_chong.name', companionId: 'linghu_chong', text: 'ev.recruit_linghu.line_8' },
              ],
            },
          ],
        },
      ],
      onTrue: [
        {
          type: 'checkFlag',
          flag: 'book_08_done',
          onTrue: [
            { type: 'dialogue', speaker: 'char.linghu_chong.name', companionId: 'linghu_chong', text: 'ev.recruit_linghu.post_heimu_party' },
          ],
          onFalse: [
            { type: 'dialogue', speaker: 'char.linghu_chong.name', companionId: 'linghu_chong', text: 'ev.recruit_linghu.line_2' },
          ],
        },
      ],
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

  recruit_yang_guo: [
    {
      type: 'checkParty',
      companionId: 'yang_guo',
      onTrue: [{ type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.book_10_event.line_4' }],
      onFalse: [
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
                { type: 'changeMorality', delta: 3 },
                { type: 'giveItem', itemId: 'tianwang_pill', qty: 1 },
                { type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.book_10_event.line_2' },
              ],
              onFalse: [
                { type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.recruit_yang_guo.need_herb' },
              ],
            },
          ],
        },
        {
          type: 'checkFlag',
          flag: 'yang_guo_cured',
          onTrue: [
            {
              type: 'checkBooks',
              count: BALANCE.recruitment.yangGuoMinBooks,
              onFalse: [
                {
                  type: 'checkFlag',
                  flag: 'book_10_done',
                  onTrue: [
                    { type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.recruit_yang_guo.reunited_wait' },
                  ],
                  onFalse: [
                    { type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.book_10_event.line_10' },
                  ],
                },
              ],
              onTrue: [
                {
                  type: 'checkFlag',
                  flag: 'book_10_done',
                  onTrue: [
                    {
                      type: 'checkParty',
                      companionId: 'xiao_longnv',
                      onTrue: [
                        { type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.recruit_yang_guo.reunited_join' },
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
                      onFalse: [
                        { type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.book_10_event.line_6' },
                        {
                          type: 'choice',
                          options: [
                            {
                              label: 'ev.book_10_event.opt_pair',
                              actions: [
                                {
                                  type: 'recruit',
                                  companionId: 'yang_guo',
                                  onSuccess: [
                                    { type: 'setFlag', flag: 'recruited_yang_guo', value: true },
                                    { type: 'setFlag', flag: 'recruited_xiaolongnv', value: true },
                                  ],
                                },
                              ],
                            },
                            { label: 'ev.book_10_event.opt_8', actions: [] },
                          ],
                        },
                      ],
                    },
                  ],
                  onFalse: [
                    { type: 'dialogue', speaker: 'char.yang_guo.name', companionId: 'yang_guo', text: 'ev.recruit_yang_guo.join_save_gugu' },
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
            },
          ],
        },
      ],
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
                {
                  type: 'checkFlag',
                  flag: 'yang_guo_cured',
                  onTrue: [
                    { type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.book_10_event.xl_reunited_wait' },
                  ],
                  onFalse: [
                    { type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.recruit_xiaolongnv.line_8' },
                  ],
                },
              ],
              onTrue: [
                {
                  type: 'checkFlag',
                  flag: 'yang_guo_cured',
                  onTrue: [
                    {
                      type: 'checkParty',
                      companionId: 'yang_guo',
                      onTrue: [
                        { type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.book_10_event.xl_reunited_join' },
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
                      onFalse: [
                        { type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.book_10_event.xl_reunited_pair' },
                        {
                          type: 'choice',
                          options: [
                            {
                              label: 'ev.book_10_event.opt_pair',
                              actions: [
                                {
                                  type: 'recruit',
                                  companionId: 'xiao_longnv',
                                  onSuccess: [
                                    { type: 'setFlag', flag: 'recruited_xiaolongnv', value: true },
                                    { type: 'setFlag', flag: 'recruited_yang_guo', value: true },
                                  ],
                                },
                              ],
                            },
                            { label: 'ev.recruit_wang_yuyan.opt_6', actions: [] },
                          ],
                        },
                      ],
                    },
                  ],
                  onFalse: [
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
        },
      ],
      onTrue: [{ type: 'dialogue', speaker: 'char.xiao_longnv.name', companionId: 'xiao_longnv', text: 'ev.recruit_xiaolongnv.line_2' }],
    },
  ]
} satisfies Record<string, EventStep<GameEventIds>[]>;
