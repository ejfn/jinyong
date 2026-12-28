import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_LANG,
  LANGS,
  initLang,
  getLang,
  setLang,
  onLangChange,
  t,
  tIn,
  hasTranslation,
  isDefaultHeroName,
  tLocationName,
  tSceneName,
} from '../src/i18n/index.ts';
import { createNewGameState, deserializeState, serializeState } from '../src/core/state.ts';
import { EN } from '../src/i18n/en.ts';
import { ZH_HANT } from '../src/i18n/zh-hant.ts';
import { storageGet, storageRemove, storageSet } from '../src/core/state.ts';
import { LOCATIONS } from '../src/data/overworld.ts';
import { SCENES } from '../src/data/scenes.ts';
import { ITEMS, BOOKS } from '../src/data/items.ts';
import { SKILLS } from '../src/data/skills.ts';
import { COMPANIONS, ENEMIES, NPC_PROFILES } from '../src/data/characters.ts';
import { BATTLES, EVENTS } from '../src/data/events.ts';
import { SKILL_CATEGORIES, ALIGNMENTS } from '../src/core/constants.ts';
import { BOOK_TIER_LABELS } from '../src/systems/quest.ts';
import { NPC_MIGRATION_RULES } from '../src/systems/npcMigration.ts';
import type { EventStep } from '../src/types.ts';

const CJK_RE = /[\u4e00-\u9fff]/;
const ASCII_KEY_RE = /^[a-z0-9._-]+$/;

function decodeHtml(s: string): string {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

function collectAllSourceKeys(): Set<string> {
  const keys = new Set<string>();
  const add = (v: string | undefined): void => {
    if (typeof v === 'string' && v.trim().length > 0) keys.add(v);
  };

  for (const l of LOCATIONS) {
    add(l.name);
    add(l.region);
  }
  for (const sc of Object.values(SCENES)) {
    add(sc.name);
    for (const n of sc.npcs || []) add(n.name);
    for (const c of sc.chests || []) add(c.label);
  }
  for (const it of Object.values(ITEMS)) {
    add(it.name);
    add(it.description);
  }
  for (const b of BOOKS) {
    add(b.char);
    add(b.name);
    add(b.rumor);
    add(b.rumorSource);
    add(b.hint);
    add(b.intel);
  }
  for (const sk of Object.values(SKILLS)) {
    add(sk.name);
    add(sk.description);
  }
  for (const c of Object.values(COMPANIONS)) {
    add(c.name);
    add(c.title);
  }
  for (const e of Object.values(ENEMIES)) {
    add(e.name);
    add(e.title);
  }
  for (const p of Object.values(NPC_PROFILES)) {
    add(p.name);
    add(p.title);
  }
  for (const b of Object.values(BATTLES)) add(b.name);
  for (const c of Object.values(SKILL_CATEGORIES)) add(c.label);
  for (const a of Object.values(ALIGNMENTS)) add(a.label);
  for (const l of Object.values(BOOK_TIER_LABELS)) add(l);
  for (const rule of NPC_MIGRATION_RULES) {
    for (const st of rule.stages) add(st.whereaboutsNote);
  }

  const walkSteps = (steps: EventStep[] | undefined): void => {
    for (const s of steps || []) {
      if (s.type === 'dialogue') {
        add(s.speaker);
        add(s.text);
      } else if (s.type === 'choice') {
        add(s.prompt);
        for (const o of s.options) {
          add(o.label);
          walkSteps(o.actions);
        }
      } else if (s.type === 'toast') {
        add(s.text);
      } else if (s.type === 'showRumor') {
        add(s.speaker);
      } else if (s.type === 'announceSummit') {
        add(s.speaker);
        add(s.textTemplate);
      }
      if ('onTrue' in s) walkSteps(s.onTrue);
      if ('onFalse' in s) walkSteps(s.onFalse);
      if ('onSuccess' in s) walkSteps(s.onSuccess);
      if ('onFail' in s) walkSteps(s.onFail);
      if ('onAllowed' in s) walkSteps(s.onAllowed);
      if ('onTooWeak' in s) walkSteps(s.onTooWeak);
      if ('onTooStrong' in s) walkSteps(s.onTooStrong);
    }
  };
  for (const ev of Object.values(EVENTS)) walkSteps(ev);

  const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
  for (const m of html.matchAll(/\bdata-i18n="([^"]+)"/g)) {
    add(decodeHtml(m[1]));
  }
  for (const m of html.matchAll(/\bdata-i18n-html="([^"]+)"/g)) {
    add(m[1]);
  }
  for (const m of html.matchAll(/data-i18n-(?:title|aria-label|placeholder)="([^"]+)"/g)) {
    add(decodeHtml(m[1]));
  }

  const walkDir = (dir: string): void => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walkDir(p);
      else if (ent.name.endsWith('.ts') && !p.startsWith(path.join('src', 'i18n'))) {
        const code = fs.readFileSync(p, 'utf8');
        for (const m of code.matchAll(/\bt\(\s*'([^']+)'/g)) add(m[1].replace(/\\n/g, '\n'));
        for (const m of code.matchAll(/\bt\(\s*"([^"]+)"/g)) add(m[1].replace(/\\n/g, '\n'));
      }
    }
  };
  walkDir('src');

  return keys;
}

test('default language is Traditional Chinese (zh-Hant), zh-Hans migrates, and switching notifies listeners', () => {
  assert.deepEqual(
    LANGS.map((l) => l.id),
    ['zh-Hant', 'en']
  );
  assert.deepEqual(
    LANGS.map((l) => l.label),
    ['中文', 'English']
  );

  storageRemove('jinyong.lang');
  assert.equal(DEFAULT_LANG, 'zh-Hant');
  assert.equal(initLang(), 'zh-Hant');
  assert.equal(getLang(), 'zh-Hant');

  // Unsupported persisted languages (including legacy zh-Hans) automatically fall back to default zh-Hant
  storageSet('jinyong.lang', 'zh-Hans');
  assert.equal(initLang(), 'zh-Hant');
  assert.equal(getLang(), 'zh-Hant');
  assert.equal(storageGet('jinyong.lang'), 'zh-Hant');

  storageSet('jinyong.lang', 'ja');
  assert.equal(initLang(), 'zh-Hant');
  assert.equal(getLang(), 'zh-Hant');
  assert.equal(storageGet('jinyong.lang'), 'zh-Hant');

  const seen: string[] = [];
  const off = onLangChange((lang) => seen.push(lang));
  setLang('en');
  assert.equal(getLang(), 'en');
  assert.equal(t('ui.books_n_14', { n: 7 }), 'Books 7/14');
  setLang('zh-Hant');
  assert.equal(t('ui.books_n_14', { n: 7 }), '天書 7/14');
  off();

  assert.deepEqual(seen, ['en', 'zh-Hant']);
});

test('official Jin Yong English titles and Traditional Chinese proper nouns match style guide', () => {
  const enBookTitles = [
    'The Young Flying Fox',
    'Fox Volant of the Snowy Mountain',
    'A Deadly Secret',
    'Demi-Gods and Semi-Devils',
    'The Legend of the Condor Heroes',
    'White Horse Neighs in the Western Wind',
    'The Deer and the Cauldron',
    'The Smiling, Proud Wanderer',
    'The Book and the Sword',
    'The Return of the Condor Heroes',
    'Ode to Gallantry',
    'The Heaven Sword and Dragon Sabre',
    'Sword Stained with Royal Blood',
    'Mandarin Duck Blades',
  ];
  const zhBookTitles = [
    '飛狐外傳',
    '雪山飛狐',
    '連城訣',
    '天龍八部',
    '射鵰英雄傳',
    '白馬嘯西風',
    '鹿鼎記',
    '笑傲江湖',
    '書劍恩仇錄',
    '神鵰俠侶',
    '俠客行',
    '倚天屠龍記',
    '碧血劍',
    '鴛鴦刀',
  ];
  for (let i = 0; i < 14; i += 1) {
    const id = String(i + 1).padStart(2, '0');
    assert.equal(tIn('en', `item.book_${id}.name`), enBookTitles[i]);
    if (hasTranslation('en', `book.book_${id}.name`)) {
      assert.equal(tIn('en', `book.book_${id}.name`), enBookTitles[i]);
    }
    assert.equal(tIn('zh-Hant', `item.book_${id}.name`), `《${zhBookTitles[i]}》`);
    if (hasTranslation('zh-Hant', `book.book_${id}.name`)) {
      assert.equal(tIn('zh-Hant', `book.book_${id}.name`), zhBookTitles[i]);
    }
  }

  assert.equal(tIn('en', 'item.yitian_jian.name'), 'Heaven Sword');
  assert.equal(tIn('en', 'item.tulong_dao.name'), 'Dragon Sabre');
  assert.equal(tIn('en', 'item.jinshe_jian.name'), 'Golden Snake Sword');
  assert.equal(tIn('en', 'ui.heroes_of_jin_yong'), 'Heroes of Jin Yong');
  assert.equal(tIn('en', 'char.xiao_xiami.name'), 'Xiao Xiami');

  assert.equal(tIn('zh-Hant', 'char.murong_fu.name'), '慕容復');
  assert.equal(tIn('zh-Hant', 'char.linghu_chong.name'), '令狐沖');
  assert.equal(tIn('zh-Hant', 'skill.qiankun_shift.name'), '乾坤大挪移');
  assert.equal(tIn('zh-Hant', 'item.sacred_key.name'), '聖堂金鑰');
  assert.equal(tIn('zh-Hant', 'ui.copy_save_code'), '複製存檔代碼');
  assert.equal(tIn('en', 'skill.dugu_nine_swords.name'), 'Dugu Nine Swords');
  assert.equal(tIn('en', 'item.manual_dugu.name'), 'Dugu Nine Swords Manual');
  assert.equal(tIn('en', 'skill.qiankun_shift.name'), 'Great Shift of Heaven and Earth');
  assert.equal(tIn('en', 'skill.zuoyou_hubo.name'), 'Left-Right Combat');
  assert.equal(tIn('en', 'skill.toad_gong.name'), 'Toad Style');
  assert.equal(tIn('en', 'skill.anran_palm.name'), 'Sorrowful Heartbreak Palm');
  assert.equal(tIn('en', 'skill.six_meridian_sword.name'), 'Six Meridians Divine Sword');
  assert.equal(tIn('en', 'item.manual_beiming.name'), 'Beiming Divine Skill');
  assert.equal(tIn('en', 'item.ruanwei_armor.name'), 'Soft Hedgehog Armour');
  assert.equal(tIn('en', 'skill.tanzhi_finger.name'), 'Flicking Finger Divine Power');
  assert.equal(tIn('en', 'skill.tianshan_zhemei.name'), 'Tianshan Plum-Plucking Hand');
  assert.equal(tIn('en', 'item.manual_lingbo.name'), 'Lingbo Weibu');
  assert.equal(tIn('en', 'item.yuzhen_san.name'), 'Jade Truth Powder');
  assert.equal(tIn('en', 'item.heiyu_ointment.name'), 'Black Jade Intermittent Ointment');
  assert.equal(tIn('en', 'skill.fuqi_blade.name'), 'Husband-and-Wife Sabre Technique');
  assert.equal(tIn('en', 'char.xuedao_laozu.name'), 'Blood Sabre Elder');
  assert.equal(tIn('en', 'item.xuedao.name'), 'Blood Sabre');
  assert.equal(tIn('en', 'item.manual_blood_blade.name'), 'Blood Sabre Sutra');
  assert.equal(tIn('en', 'skill.blood_blade.name'), 'Blood Sabre Skill');
  assert.equal(tIn('en', 'char.cheng_kun.title'), 'Hunyuan Thunderbolt Hand');
  assert.equal(tIn('en', 'loc.pili_hall.name'), 'Thunderbolt Hall');
  assert.equal(tIn('en', 'item.pili_bomb.name'), 'Thunderbolt Bomb');
  assert.equal(tIn('en', 'skill.pili_blade.name'), 'Thunderbolt Sabre Technique');
  assert.equal(tIn('en', 'item.shangshan_token.name'), 'Reward-Good-Punish-Evil Tokens');
  assert.equal(tIn('en', 'item.shengsheng_pill.name'), 'Life-Renewing Creation Pill');
  assert.equal(tIn('en', 'item.tianwang_pill.name'), 'Celestial Life-Saving Pill');
  assert.equal(tIn('en', 'ui.flying_snow_to_white_deer_smiling_wanderer_t'), 'Flying Snow to White Deer · Smiling Wanderer to Mandarin Blades');
  assert.equal(tIn('en', 'ui.hp'), 'HP');
  assert.equal(tIn('en', 'ui.mp'), 'MP');
  assert.equal(tIn('en', 'ui.vitality'), 'HP');
  assert.equal(tIn('en', 'ui.insufficient_internal_energy'), 'Insufficient MP');
  assert.match(tIn('en', 'item.zhixue_cao.desc'), /\bHP\b/);
  assert.match(tIn('en', 'item.xiaohuan_dan.desc'), /\bMP\b/);
  assert.match(tIn('en', 'skill.beiming_gong.desc'), /\bMP\b/);
  assert.match(tIn('en', 'item.manual_beiming.desc'), /\bMP\b/);
});

test('starter home landmark follows a custom protagonist name across languages and save/load', () => {
  const home = { id: 'xiaoxiami_home', name: 'loc.xiaoxiami_home.name' };
  const scene = { id: 'xiaoxiami_home', name: 'loc.xiaoxiami_home.name' };

  assert.equal(isDefaultHeroName('char.xiao_xiami.name'), true);
  assert.equal(isDefaultHeroName('小蝦米'), true);
  assert.equal(isDefaultHeroName('小虾米'), true);
  assert.equal(isDefaultHeroName('Xiao Xiami'), true);
  assert.equal(tLocationName(home, 'char.xiao_xiami.name', 'zh-Hant'), '小蝦米居');
  assert.equal(tLocationName(home, 'char.xiao_xiami.name', 'en'), "Xiao Xiami's Home");
  assert.equal(tSceneName(scene, '', 'zh-Hant'), '小蝦米居');

  assert.equal(tLocationName(home, '阿青', 'zh-Hant'), '阿青居');
  assert.equal(tLocationName(home, '阿青', 'en'), "阿青's Home");
  assert.equal(tSceneName(scene, '阿青', 'en'), "阿青's Home");
  assert.equal(tLocationName(home, 'Qing', 'en'), "Qing's Home");

  const gs = createNewGameState('阿青');
  assert.equal(gs.playerName, '阿青');
  const restored = deserializeState(serializeState(gs));
  assert.equal(restored.playerName, '阿青');
  assert.equal(tLocationName(home, restored.playerName, 'zh-Hant'), '阿青居');
  assert.equal(tLocationName(home, restored.playerName, 'en'), "阿青's Home");

  const legacy = createNewGameState('小虾米');
  const migrated = deserializeState(serializeState(legacy));
  assert.equal(migrated.playerName, 'char.xiao_xiami.name');
  assert.equal(tLocationName(home, migrated.playerName, 'zh-Hant'), '小蝦米居');
  assert.equal(tLocationName(home, migrated.playerName, 'en'), "Xiao Xiami's Home");
});

test('100% of game data, events, UI, and HTML keys are pure ASCII and translated in en and zh-Hant', () => {
  const keys = collectAllSourceKeys();
  assert.ok(keys.size >= 900, `expected >= 900 keys, got ${keys.size}`);

  const nonAscii: string[] = [];
  const missingEn: string[] = [];
  const missingHant: string[] = [];
  for (const k of keys) {
    if (!ASCII_KEY_RE.test(k)) nonAscii.push(k);
    if (!hasTranslation('en', k)) missingEn.push(k);
    if (!hasTranslation('zh-Hant', k)) missingHant.push(k);
  }
  assert.deepEqual(nonAscii, [], `Non-ASCII i18n keys found: ${nonAscii.slice(0, 10).join(', ')}`);
  assert.deepEqual(missingEn, [], `Missing EN keys: ${missingEn.slice(0, 10).join(', ')}`);
  assert.deepEqual(missingHant, [], `Missing zh-Hant keys: ${missingHant.slice(0, 10).join(', ')}`);
});

test('EN and zh-Hant dictionaries use pure ASCII keys, have no empty entries, and preserve placeholders', () => {
  const placeholders = (s: string): string[] => [...new Set(s.match(/\{\w+\}/g) || [])].sort();

  for (const [key, val] of Object.entries(EN)) {
    assert.ok(ASCII_KEY_RE.test(key), `Non-ASCII key in EN: ${key}`);
    assert.ok(val.trim().length > 0, `Empty EN translation for: ${key}`);
    assert.ok(!CJK_RE.test(val), `Leftover CJK in EN translation for "${key}": "${val}"`);
    assert.ok(key in ZH_HANT, `EN key missing from ZH_HANT: ${key}`);
    assert.deepEqual(
      placeholders(val),
      placeholders(ZH_HANT[key]),
      `Placeholder mismatch between EN and zh-Hant for "${key}"`
    );
  }

  for (const [key, val] of Object.entries(ZH_HANT)) {
    assert.ok(ASCII_KEY_RE.test(key), `Non-ASCII key in ZH_HANT: ${key}`);
    assert.ok(val.trim().length > 0, `Empty zh-Hant translation for: ${key}`);
    assert.ok(key in EN, `ZH_HANT key missing from EN: ${key}`);
    assert.ok(!/<(?:canvas|div)\b/i.test(val), `Unexpected layout HTML in ZH_HANT["${key}"]`);
    assert.ok(!/<(?:canvas|div)\b/i.test(EN[key]), `Unexpected layout HTML in EN["${key}"]`);
  }
});

test('index.html data-i18n attributes are well-formed and never overwrite container DOM', () => {
  const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
  assert.equal(html.match(/data-i18n="[^"]+"-/g), null, 'Malformed data-i18n="..."-<suffix> attribute in index.html');
  assert.equal(html.match(/\bdata-i18n(?:-[a-z-]+)?(?=\s|>)/g), null, 'Bare data-i18n attribute without key value in index.html');
  assert.match(
    html,
    /<div id="minimap-wrap"[^>]*data-i18n-title="ui\.click_to_open_world_map_m"[^>]*>/,
    'minimap-wrap must use data-i18n-title (never data-i18n which would wipe minimap-canvas)'
  );
  assert.doesNotMatch(
    html,
    /<div id="minimap-wrap"[^>]*\bdata-i18n="/,
    'minimap-wrap must not have data-i18n attribute'
  );
});

test('no bare untranslated ui.text separator literals leak into UI code', () => {
  const walkTs = (dir: string, out: string[] = []): string[] => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (ent.name === 'i18n' || ent.name === 'data') continue;
        walkTs(p, out);
      } else if (ent.name.endsWith('.ts')) {
        out.push(p);
      }
    }
    return out;
  };

  const offenders: string[] = [];
  for (const file of walkTs('src')) {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, idx) => {
      if (/\.join\(\s*['"]ui\./.test(line)) {
        offenders.push(`${file}:${idx + 1}: ${line.trim()}`);
      }
      const rawUiText = /(['"])ui\.text\1/g;
      let m: RegExpExecArray | null;
      while ((m = rawUiText.exec(line)) !== null) {
        if (!/\bt\(\s*$/.test(line.slice(0, m.index))) {
          offenders.push(`${file}:${idx + 1}: ${line.trim()}`);
          break;
        }
      }
    });
  }
  assert.deepEqual(offenders, [], `Untranslated i18n separator literals found:\n${offenders.join('\n')}`);
});
