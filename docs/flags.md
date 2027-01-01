# Flags

Source of truth: `FLAGS` in `src/data/flags.ts`. `tests/world.test.ts` requires every produced and consumed flag to be listed, and every listed flag to be produced (or listed in `SAVE_MIGRATION_FLAGS`).

Naming:

- `nanxian_met` — one-time meeting
- `book_NN_done` — Heavenly Book battle cleared
- `*_spar_won` / `*_trial_won` — sparring or trial cleared
- `recruited_*` — companion joined at least once
- `*_done` — side event finished

Producers are `setFlag` steps and battle `onVictoryFlags`. Consumers are `checkFlag`, chest `unlockFlag`, `NPC_MIGRATION_RULES`, and sparring gates in `src/config/balance.ts`. Save migration in `src/core/state.ts` also reads a subset when backfilling manuals.

Consumer cells list up to three readers.

| Flag | Produced by | Read by |
|---|---|---|
| `binghuo_done` | event:binghuo_event | event:binghuo_event |
| `binghuo_reunion_done` | event:binghuo_event | event:binghuo_event, event:lingshe_persian_event, event:book_12_event, chest:chest_binghuo |
| `book_01_done` | battle:book_01_battle | event:book_01_event, chest:chest_miao |
| `book_02_done` | battle:book_02_battle | event:book_02_event, migrate:npc_tian_guinong |
| `book_03_done` | battle:book_03_battle | event:book_03_event, event:recruit_di_yun, migrate:npc_xuedao |
| `book_04_done` | battle:book_04_battle | event:recruit_wang_yuyan, event:book_04_event, event:xueshan_sect_event |
| `book_05_done` | battle:book_05_battle | event:recruit_huang_rong, event:book_05_event, chest:chest_taohua |
| `book_06_done` | battle:book_06_battle | event:book_06_event |
| `book_07_done` | battle:book_07_battle | event:book_07_event, migrate:npc_hong_antong |
| `book_08_done` | battle:book_08_battle | event:book_08_event, migrate:npc_linghu, migrate:npc_dongfang |
| `book_09_done` | battle:book_09_battle | event:book_09_event, chest:chest_hui |
| `book_10_done` | battle:book_10_battle | event:recruit_xiaolongnv, event:book_10_event, chest:chest_jueqing_swords |
| `book_11_done` | battle:book_11_battle | event:book_11_event |
| `book_12_done` | battle:book_12_battle | event:book_12_event, chest:chest_bright_peak |
| `book_13_done` | battle:book_13_battle | event:book_13_event |
| `book_14_done` | battle:book_14_battle | event:book_14_event, chest:chest_yuanyang |
| `feng_qingyang_won` | battle:feng_qingyang_spar | gate:feng_qingyang_spar |
| `fuwei_done` | event:fuwei_event, battle:fuwei_bandits | event:fuwei_event, chest:chest_fuwei_bixie |
| `gaochang_secret_opened` | event:book_06_event | event:book_06_event |
| `hong_qigong_trial_won` | battle:hong_qigong_trial | migrate:npc_hong_qigong, gate:hong_qigong_trial |
| `huang_yaoshi_trial_won` | battle:huang_yaoshi_trial | event:huang_yaoshi_trial, gate:huang_yaoshi_trial |
| `huashan_won` | summit battles | ending flow |
| `leigu_done` | event:leigu_event | event:leigu_event, chest:chest_leigu, migrate:npc_xuzhu |
| `lingshe_done` | battle:lingshe_persian_battle | event:lingshe_persian_event, event:book_12_event |
| `nanxian_met` | event:nanxian_talk | event:nanxian_talk, chest:chest_nanxian |
| `pili_done` | event:pili_event | event:pili_event, chest:chest_pili |
| `recruited_cheng_lingsu` | event:recruit_cheng_lingsu | chest:chest_yaowang |
| `recruited_di_yun` | event:recruit_di_yun | — |
| `recruited_duan_yu` | event:recruit_duan_yu | — |
| `recruited_guo_jing` | event:book_05_event | — |
| `recruited_hu_fei` | event:recruit_hu_fei | event:recruit_hu_fei |
| `recruited_huang_rong` | event:recruit_huang_rong | — |
| `recruited_linghu` | event:recruit_linghu | chest:chest_huashan |
| `recruited_shi_potian` | event:recruit_shi_potian | — |
| `recruited_tian_boguang` | event:recruit_tian_boguang | event:recruit_tian_boguang |
| `recruited_wang_yuyan` | event:recruit_wang_yuyan | — |
| `recruited_xiaolongnv` | event:recruit_xiaolongnv | — |
| `recruited_xuzhu` | event:recruit_xuzhu | — |
| `recruited_yang_guo` | event:book_10_event | — |
| `recruited_yuan_chengzhi` | event:book_13_event | — |
| `recruited_zhang_wuji` | event:recruit_zhang_wuji | — |
| `saodi_spar_won` | battle:saodi_spar | gate:saodi_spar |
| `shaolin_blessing_done` | event:shaolin_event | event:shaolin_event |
| `shaolin_spar_won` | battle:shaolin_spar | chest:chest_shaolin, gate:shaolin_spar |
| `taohua_duo_trial_won` | battle:taohua_duo_trial | — |
| `wudang_spar_won` | battle:wudang_spar | chest:chest_wudang, gate:wudang_spar |
| `xueshan_spar_won` | battle:xueshan_spar | chest:chest_xueshan, gate:xueshan_monk_spar |
| `yang_guo_cured` | event:book_10_event, event:shendiao_cave_event | event:book_10_event, event:shendiao_cave_event |
| `zhou_botong_spar_won` | battle:zhou_botong_spar | — |
| `zuoyou_given` | event:zuoyou_event | event:zuoyou_event |
