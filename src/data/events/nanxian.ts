import type { EventStep } from '../../types.ts';
import type { GameEventIds } from './ids.ts';
import { BALANCE } from '../../config/balance.ts';

export const NANXIAN_EVENTS = {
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
        {
          type: 'checkFlag',
          flag: 'shangshan_token_given',
          onFalse: [
            {
              type: 'checkBooks',
              count: BALANCE.tokens.shangshanTokenMinBooks,
              onTrue: [
                { type: 'dialogue', speaker: 'char.nanxian.name', profile: 'nanxian', text: 'ev.nanxian_talk.give_shangshan' },
                { type: 'giveItem', itemId: 'shangshan_token', qty: 1 },
                { type: 'setFlag', flag: 'shangshan_token_given', value: true },
              ],
            },
          ],
        },
        {
          type: 'checkFlag',
          flag: 'hero_invite_given',
          onFalse: [
            {
              type: 'checkBooks',
              count: 14,
              onTrue: [
                { type: 'dialogue', speaker: 'char.nanxian.name', profile: 'nanxian', text: 'ev.nanxian_talk.give_hero_invite' },
                { type: 'giveItem', itemId: 'hero_invite', qty: 1 },
                { type: 'setFlag', flag: 'hero_invite_given', value: true },
              ],
            },
          ],
        },
        {
          type: 'checkBooks',
          count: 14,
          onTrue: [
            { type: 'dialogue', speaker: 'char.nanxian.name', profile: 'nanxian', text: 'ev.nanxian_talk.line_all_books' },
          ],
          onFalse: [
            { type: 'dialogue', speaker: 'char.nanxian.name', profile: 'nanxian', text: 'ev.nanxian_talk.line_2' },
          ],
        },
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
              hideWhenAllBooksCollected: true,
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
                      type: 'checkBooks',
                      count: 14,
                      onTrue: [
                        {
                          type: 'dialogue',
                          speaker: 'char.nanxian.name',
                          profile: 'nanxian',
                          text: 'ev.nanxian_talk.route_righteous_final',
                        },
                      ],
                      onFalse: [
                        {
                          type: 'dialogue',
                          speaker: 'char.nanxian.name',
                          profile: 'nanxian',
                          text: 'ev.nanxian_talk.line_12',
                        },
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
                          type: 'checkBooks',
                          count: 14,
                          onTrue: [
                            {
                              type: 'dialogue',
                              speaker: 'char.nanxian.name',
                              profile: 'nanxian',
                              text: 'ev.nanxian_talk.route_evil_final',
                            },
                          ],
                          onFalse: [
                            {
                              type: 'dialogue',
                              speaker: 'char.nanxian.name',
                              profile: 'nanxian',
                              text: 'ev.nanxian_talk.line_14',
                            },
                          ],
                        },
                      ],
                      onFalse: [
                        {
                          type: 'checkBooks',
                          count: 14,
                          onTrue: [
                            {
                              type: 'dialogue',
                              speaker: 'char.nanxian.name',
                              profile: 'nanxian',
                              text: 'ev.nanxian_talk.route_neutral_final',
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
  ]
} satisfies Record<string, EventStep<GameEventIds>[]>;
