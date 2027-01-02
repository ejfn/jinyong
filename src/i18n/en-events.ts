/** English dictionary for event dialogue and choices (see Localization Style Guide in AGENTS.md). */
export const EN_EVENTS: Record<string, string> = {
  "ev.home_rest_event.line_2":
    "You've a long road ahead. Rest up before you head out again? Meditate here to restore the party's HP and MP.",
  "ev.home_rest_event.opt_3": "Rest & Meditate (Free)",
  "ev.home_rest_event.line_5":
    "A deep, restful sleep leaves you refreshed, with HP and MP fully restored!",
  "ev.home_rest_event.opt_6": "Not now",
  "ev.nanxian_talk.line_2":
    "Ask me anytime for the whereabouts of heroes across the jianghu; for exact intel on all fourteen Heavenly Books, visit Beichou's Abode to the north. Remember: if you train Baseball Fist to Level 10, it becomes extremely powerful!",
  "ev.nanxian_talk.opt_3": "Ask Nanxian to heal the party",
  "ev.nanxian_talk.toast_4":
    "Nanxian fully heals the party!",
  "ev.nanxian_talk.opt_18": "Take leave",
  "ev.nanxian_talk.line_20":
    "Young hero, you are awake at last! You come from another world. Gather all fourteen books and go to Mount Hua Sacred Hall, and you can return home.",
  "ev.nanxian_talk.line_22":
    "Here's a Ship Pass so you can sail the East Sea to Peach Blossom, Divine Dragon, Spirit Snake, Mandarin Duck, and Ice and Fire Islands. Once you have gathered 5 books, return for the Reward-Good-Punish-Evil Tokens to visit Xiake Island. First, visit Heluo Inn next door and ask Hu Fei to join you.",
  "ev.inn_rest_heluo.line_2":
    "Food or a room? A night's rest is just 20 Gold! Hu Fei over there seems to be waiting for someone.",
  "ev.inn_rest_heluo.opt_3": "Stay the night (20 Gold)",
  "ev.inn_rest_heluo.toast_4":
    "A peaceful night's rest—HP and MP are fully restored!",
  "ev.inn_rest_heluo.line_6":
    "You don't have enough Gold.",
  "ev.inn_rest_heluo.opt_16": "Ask for jianghu rumors",
  "ev.inn_rest_heluo.opt_18": "Just looking around",
  "ev.inn_rest_yuelai.line_2":
    "Yuelai Inn is famed far and wide! 20 Gold restores the whole party's HP and MP.",
  "ev.inn_rest_yuelai.opt_3": "Stay the night (20 Gold)",
  "ev.inn_rest_yuelai.toast_4": "In high spirits and fully restored!",
  "ev.inn_rest_yuelai.line_6": "Not enough Gold.",
  "ev.inn_rest_yuelai.opt_13": "Leave",
  "ev.sparring_heluo.line_2":
    "You've got skill! Want to spar? Good practice, and there's Gold for the winner.",
  "ev.sparring_heluo.opt_3": "Let's spar!",
  "ev.sparring_heluo.opt_4": "Another time",
  "ev.recruit_hu_fei.line_2":
    "Ready whenever you are—Miao Renfeng's Home is in the Northlands!",
  "ev.recruit_hu_fei.line_4":
    "I am Hu Fei. I hear you seek the fourteen books and help the weak. I would gladly go north with you to Miao Renfeng's Home and learn what happened to my late father!",
  "ev.recruit_hu_fei.opt_5": "Splendid! Join us, Brother Hu!",
  "ev.recruit_hu_fei.opt_6": "Perhaps later",
  "ev.recruit_duan_yu.line_2":
    "I wonder if Miss Wang is well? Let us hurry to Swallow Villa.",
  "ev.recruit_duan_yu.line_4":
    "I am Duan Yu of Dali. I would be glad to travel the jianghu with you—and visit Miss Wang at Swallow Villa along the way!",
  "ev.recruit_duan_yu.opt_5": "Invite Duan Yu to join",
  "ev.recruit_tian_boguang.line_2":
    "My Wild Wind Sabre Technique is ready to clear the path for you anytime!",
  "ev.recruit_tian_boguang.line_4":
    "Heh heh! If you're a bold sort, why not share some wine and travel the jianghu together? Though I suppose those upright gentlemen dislike my reputation.",
  "ev.recruit_tian_boguang.opt_5": "A hero is not judged by birth—join us!",
  "ev.recruit_tian_boguang.opt_6": "Our paths do not align",
  "ev.recruit_wang_yuyan.line_2":
    "With me watching over you, fight without hesitation!",
  "ev.recruit_wang_yuyan.line_4":
    "I know no martial arts myself, but I have read books from every school. I can point out our foes' openings from the sidelines (Party Attack & Defense +15%).",
  "ev.recruit_wang_yuyan.opt_5": "Thank you for your aid, Miss Wang!",
  "ev.recruit_wang_yuyan.opt_6": "Maybe later",
  "ev.recruit_wang_yuyan.line_8":
    "Ah, Young Master Duan sent you! I know no martial arts myself, but I have read books from every school and can call out our foes' openings (Party Attack & Defense +15%).",
  "ev.recruit_wang_yuyan.line_12":
    "My cousin is busy at Swallow Villa. Without Young Master Duan's introduction—or until things here are settled—I cannot leave.",
  "ev.recruit_xuzhu.line_2":
    "Amitabha. I'll do my best.",
  "ev.recruit_xuzhu.line_4":
    "Amitabha. This humble monk is Xuzhu. If you mean well, I will gladly travel with you.",
  "ev.recruit_xuzhu.opt_5": "Invite Master Xuzhu to join",
  "ev.recruit_xuzhu.opt_6": "I won't disturb your cultivation",
  "ev.recruit_xuzhu.line_8":
    "Amitabha. Thank you for the offer, benefactor, but the Abbot told me to travel only with heroes of high Morality (Requires Morality ≥ 60).",
  "ev.recruit_linghu.line_2":
    "With Dugu Nine Swords in hand, what is there to fear on Blackwood Cliff!",
  "ev.recruit_linghu.line_4":
    "Haha! I've been cooped up on Repentance Cliff far too long—I'm itching for a drinking companion to head up Blackwood Cliff and test Dongfang Bubai!",
  "ev.recruit_linghu.opt_5": "Join us at once, Brother Linghu!",
  "ev.recruit_linghu.opt_6": "Wait a moment",
  "ev.recruit_linghu.line_8":
    "Haha! Repentance Cliff is dull, true, but before we go to Blackwood Cliff together I need to see what you can do—find at least 2 books, then come drink with me and we can travel together!",
  "ev.recruit_cheng_lingsu.line_2":
    "My medicine pouch is packed and ready whenever you are.",
  "ev.recruit_cheng_lingsu.line_4":
    "I am Cheng Lingsu of Apothecary Manor. The jianghu is dangerous—let me travel with you to treat wounds and rare poisons.",
  "ev.recruit_cheng_lingsu.opt_5": "Thank you, Miss Cheng!",
  "ev.recruit_cheng_lingsu.opt_6": "I'll visit another day",
  "ev.recruit_zhang_wuji.line_2":
    "All of the Ming Cult stands with you, come what may!",
  "ev.recruit_zhang_wuji.line_4":
    "Cheng Kun's plot is still unbroken, and my godfather Xie Xun remains on Ice and Fire Island. I will travel with you to find him, then hold Bright Peak. Granny Golden Flower and the Persian envoys on Spirit Snake Island can wait until Bright Peak is safe.",
  "ev.recruit_zhang_wuji.opt_5": "Invite Leader Zhang to join!",
  "ev.recruit_zhang_wuji.opt_6": "Discuss later",
  "ev.recruit_zhang_wuji.line_8":
    "I am waiting on Mount Wudang. Gather at least 5 books, then come invite me!",
  "ev.recruit_zhang_wuji.miss_godfather":
    "I still miss my godfather. If you want me along again, I will travel with you.",
  "ev.recruit_zhang_wuji.line_10":
    "I will only travel with heroes of high Morality. Your deeds are not upright enough yet (Requires Morality ≥ 60).",
  "ev.recruit_huang_rong.line_2":
    "It'll be even better with Brother Jing in the party!",
  "ev.recruit_huang_rong.line_4":
    "Brother Jing is in your party too! Heehee, then I'm definitely coming along—my Dog-Beating Staff Technique and Soft Hedgehog Armour will keep us safe!",
  "ev.recruit_huang_rong.opt_5": "Welcome, Chief Huang!",
  "ev.recruit_huang_rong.opt_6": "Not right now",
  "ev.recruit_huang_rong.line_8":
    "Brother Jing isn't in your party yet! Heehee, recruit Brother Jing first, and I'll come along with him!",
  "ev.recruit_huang_rong.line_10":
    "Heehee, you're a clever one, aren't you? But Ouyang Feng and his son are causing trouble on Peach Blossom Island! Drive them off and invite Brother Jing to join first, then I'll come with you.",
  "ev.recruit_xiaolongnv.line_2":
    "Our twin swords work as one.",
  "ev.recruit_xiaolongnv.line_4":
    "Guo'er is with you, so I will leave Heartless Valley with you both.",
  "ev.recruit_xiaolongnv.opt_5": "Invite Miss Long to join",
  "ev.recruit_xiaolongnv.line_10":
    "Jinlun Fawang is still watching Heartless Valley. Please help me drive him off first so we can have peace.",
  "ev.fuwei_event.after_extort":
    "You already extorted our manual. You are not welcome at Fuwei Escort Agency—leave!",
  "ev.fuwei_event.line_2":
    "Thank you for coming to our rescue, young hero. An heirloom of the Lin family lies hidden in the secret casket of the ancestral hall.",
  "ev.fuwei_event.line_4":
    "Qingcheng Sect fighters have stormed Fuwei Escort Agency! Help us, and the Lin family will reward you well!",
  "ev.fuwei_event.opt_5": "Draw your blade to help! (Morality +2)",
  "ev.fuwei_event.opt_6": "Extort the Evil-Warding Swordplay Manual (Morality -8)",
  "ev.fuwei_event.line_8":
    "You... taking advantage of our plight! The Lin family will never forget this grudge!",
  "ev.fuwei_event.opt_9": "Stand by and watch",
  "ev.shaolin_event.line_2":
    "Amitabha! Your good name is known across the jianghu. The Abbot gives you a Nine-Flower Jade Dew Pill as a gift.",
  "ev.shaolin_event.line_4":
    "Amitabha! You may challenge the Shaolin Arhat Formation anytime to hone your martial arts.",
  "ev.shaolin_event.line_6":
    "Amitabha. Your intent carries heavy bloodlust; Shaolin cannot grant you blessings or elixirs. If you insist on testing the Arhat Formation, proceed.",
  "ev.shaolin_event.line_8":
    "Amitabha! Young heroes looking to practice may challenge the Arhat Formation.",
  "ev.shaolin_event.opt_9": "Challenge the Formation",
  "ev.shaolin_event.opt_15": "Bow and depart",
  "ev.wudang_event.line_2":
    "You've come far, young hero. Care to trade a few Tai Chi Fist moves with this old Daoist?",
  "ev.wudang_event.opt_3": "Seek guidance from Master Zhang!",
  "ev.wudang_event.opt_4": "Another day",
  "ev.wudang_event.opt_insights": "Ask about internal arts",
  "ev.wudang_event.insight_1":
    "Before mastering forms, build your foundation—internal arts are the root of all martial skill. Equipping and leveling internal manuals such as Taixuan Sutra Stone Rubbing, Nine Yin True Sutra, Nine Yang True Sutra, or Divine Illumination Sutra permanently raises HP, MP, and Defense, letting softness overcome strength.",
  "ev.wudang_event.insight_2":
    "Match alignment with your arts for bonus power, and rest when Stamina runs low (low Stamina weakens strikes). Higher Aptitude trains manuals faster—even at max character level, you can keep training manuals by sparring at Heluo Inn, Shaolin Temple, Great Wheel Monastery (evil-path arts), Peach Blossom Island, Repentance Cliff, and Mount Wudang.",
  "ev.huashan_sect_event.line_2":
    "Brother Linghu is confined on Repentance Cliff to the west, where Master Feng also teaches swordplay. Gather all 14 books and ascend Mount Hua Sacred Hall. The Mount Hua Duel pits you against several grandmasters—bring strong allies!",
  "ev.feng_qingyang_event.line_2":
    "You wish to learn Dugu Nine Swords? Take a few of my strokes first!",
  "ev.feng_qingyang_event.opt_3": "Teach me, Master!",
  "ev.feng_qingyang_event.opt_4": "Ask about combat techniques",
  "ev.feng_qingyang_event.line_6":
    "Techniques are meant to be used freely, not rigidly! Manual training only settles after battle, so equip whichever manual you want to level and fight with your sharpest art. Raising fist, sword, sabre, and special manuals also permanently boosts Attack and weapon mastery.",
  "ev.feng_qingyang_event.line_8":
    "True mastery also pairs weapon with footwork. Wielding a renowned weapon with a matching art—such as Dark Iron Heavy Sword with Dugu Nine Swords, or Dragon Sabre with sabre arts—unleashes bonus power. Training Lingbo Weibu permanently raises Speed, letting you strike first, move one extra tile, break the usual 6-tile cap to reach 7, and land more critical hits!",
  "ev.feng_qingyang_event.opt_9": "Withdraw for now",
  "ev.leigu_event.line_2":
    "The Carefree Sect's arts are powerful—use them well, young hero.",
  "ev.leigu_event.line_4":
    "Though you forced open the Zhenlong Go Puzzle, your methods are ruthless! I cannot entrust our orthodox arts to you—take this Classic of Poisons and Black Jade Intermittent Ointment instead.",
  "ev.leigu_event.line_6":
    "You actually solved part of the Zhenlong Go Puzzle! Take this Six Meridians Divine Sword Manual and this elixir, and use them to help people.",
  "ev.pili_event.line_2":
    "Drop by Thunderbolt Hall anytime for firearms—plenty in stock at fair prices!",
  "ev.pili_event.line_4":
    "Welcome to Thunderbolt Hall! Take a few Thunderbolt Bombs for self-defense—they'll catch your foes off guard!",
  "ev.binghuo_event.line_2":
    "Leaving Wuji in your care puts this old man's heart at ease.",
  "ev.binghuo_event.line_4":
    "Well done reaching Ice and Fire Island! Yet the Dragon Sabre and Nine Yang True Sutra stay here until I know my godson Zhang Wuji is safe.",
  "ev.saodi_spar_event.line_2":
    "Amitabha. Your martial arts are coming along, benefactor. If you want to spar, this humble monk is ready.",
  "ev.saodi_spar_event.opt_3": "Seek guidance from the Sweeper Monk!",
  "ev.saodi_spar_event.opt_4": "Amitabha, I shall not disturb you",
  "ev.zuoyou_event.line_2":
    "Draw a square with the left hand, a circle with the right—heehee! Come trade a few moves with this Old Urchin for fun!",
  "ev.zuoyou_event.opt_3": "Spar with the Old Urchin!",
  "ev.zuoyou_event.opt_4": "Play another day",
  "ev.zuoyou_event.line_6":
    "What fun! I'll teach you Left-Right Combat—every attack hits twice! Only someone simple-hearted (Aptitude below 45) can learn it!",
  "ev.book_01_event.line_2":
    "Carry Li Zicheng's Sabre north to Li Zicheng's Vault, and you will find the next book.",
  "ev.book_01_event.line_4":
    "That wicked doctor Yan Ji stole secrets about Brother Hu and me, and even tried to poison me! If you defeat Yan Ji for me, I will give you The Young Flying Fox and Li Zicheng's Sabre!",
  "ev.book_01_event.opt_5": "Capture Yan Ji for Miao Renfeng!",
  "ev.book_01_event.opt_6": "Leave for now",
  "ev.book_02_event.speaker_1": "Cavern Stone Wall",
  "ev.book_02_event.line_2":
    "Fox Volant of the Snowy Mountain is already yours.",
  "ev.book_02_event.line_4":
    "Hmph! You want Li Zicheng's Vault and Fox Volant of the Snowy Mountain? Beat me first—I am Tian Guinong!",
  "ev.book_02_event.line_6":
    "Without Li Zicheng's Sabre, no one can open Li Zicheng's Vault! (Hint: Get the sabre at Miao Renfeng's Home first.)",
  "ev.book_03_event.speaker_1": "Stone Wall",
  "ev.book_03_event.line_2":
    "The Blood Sabre Elder is defeated, and A Deadly Secret has been claimed.",
  "ev.book_03_event.line_4":
    "Ha ha ha! A Deadly Secret in Tang Poetry Cave belongs to me! Try to take it and I'll kill you!",
  "ev.book_03_event.opt_5": "Defeat him!",
  "ev.book_04_event.line_2": "So be it... such is the will of Heaven.",
  "ev.book_04_event.line_4":
    "The restoration of Great Yan is almost here! You dare try to take Demi-Gods and Semi-Devils? Neither I nor the Great Wheel Wisdom King will allow it!",
  "ev.book_04_event.opt_5": "Stop his plot!",
  "ev.book_04_event.opt_6": "Regroup first",
  "ev.book_05_event.line_2":
    "The greatest of heroes serves the nation and its people.",
  "ev.book_05_event.line_4":
    "The greatest of heroes serves the nation and its people. If you need my help, I am ready to travel with you again anytime!",
  "ev.book_05_event.opt_5": "Invite Guo Jing to join!",
  "ev.book_05_event.opt_6": "Come back later",
  "ev.book_05_event.line_8":
    "Thank you for driving off Western Venom! Peach Blossom Island still needs guarding for now—gather at least 3 books and gain more experience, then come travel with me!",
  "ev.book_05_event.line_10":
    "The greatest of heroes serves the nation and its people. I care most about doing what is right. Do more good deeds before asking me to join (Requires Morality ≥ 65).",
  "ev.book_05_event.line_12":
    "You arrived just in time! Western Venom Ouyang Feng and his son are making trouble on Peach Blossom Island again. Help me drive them off and The Legend of the Condor Heroes is yours. If your Morality and experience are high enough, I will gladly join you!",
  "ev.book_05_event.opt_13": "Stand up and repel Ouyang Feng!",
  "ev.book_05_event.opt_14": "Prepare first",
  "ui.white_horse_neighs_in_the_western_wind_is_al":
    "White Horse Neighs in the Western Wind is already yours.",
  "ev.book_06_event.line_8":
    "Intruders in Gaochang Labyrinth! Beat us, and White Horse Neighs in the Western Wind is yours!",
  "ev.book_06_event.opt_9": "Show us your skill!",
  "ev.book_06_event.opt_10": "Step back",
  "ev.book_07_event.speaker_1": "Divine Dragon Stele",
  "ev.book_07_event.line_2":
    "Divine Dragon Island has been pacified, and The Deer and the Cauldron is in hand.",
  "ev.book_07_event.line_4":
    "How dare you trespass on Divine Dragon Island! Elders, strike with me—you will not leave here alive!",
  "ev.book_07_event.opt_5": "Fight the Divine Dragon Cult!",
  "ev.book_07_event.opt_6": "Retreat for now",
  "ev.book_08_event.line_2":
    "The song is over, and the crowd has gone.",
  "ev.book_08_event.line_4":
    "The sun rises in the East; I alone am undefeated! Few people ever reach Blackwood Cliff. Survive my embroidery needle, and The Smiling, Proud Wanderer is yours!",
  "ev.book_08_event.opt_5": "Fight with all you have!",
  "ev.book_08_event.opt_6": "Let me prepare",
  "ev.book_09_event.line_2": "Thank you for your great kindness, young hero!",
  "ev.book_09_event.line_4":
    "Help us, young hero! Qing soldiers are attacking our Hui Tribe—please help us defend our home, and The Book and the Sword is yours!",
  "ev.book_09_event.opt_5": "Draw your blade to help!",
  "ev.book_09_event.opt_6": "Return later",
  "ev.book_10_event.line_4":
    "Reuniting with Gugu—I owe it all to you, brother!",
  "ev.book_10_event.line_6":
    "Thanks to you curing my poison and driving off our foes, Gugu and I are reunited in Heartless Valley at last! Whenever you wish to roam the jianghu, just call on me!",
  "ev.book_10_event.opt_7": "Invite Brother Yang to join!",
  "ev.book_10_event.opt_8": "Meet again another day",
  "ev.book_10_event.line_10":
    "Thank you for curing my poison, brother! Once you gather at least 4 books, I'll draw my Dark Iron Heavy Sword and ride with you!",
  "ev.book_10_event.line_12":
    "Jinlun Fawang has tracked us to Heartless Valley! Help Gugu and me drive him back, and I'll give you The Return of the Condor Heroes!",
  "ev.book_10_event.opt_13": "Face Jinlun Fawang!",
  "ev.book_11_event.line_2":
    "The Taixuan Sutra has found a worthy successor—well done!",
  "ev.book_11_event.line_4":
    "You carry the Reward-Good-Punish-Evil Tokens—come test our Taixuan Sutra! Win, and Ode to Gallantry is yours!",
  "ev.book_11_event.opt_5": "Please teach us, Island Masters!",
  "ev.book_12_event.line_2":
    "Heaven Sword and Dragon Sabre—righteousness endures forever.",
  "ev.book_12_event.with_wuji":
    "Zhang Wuji says grimly: 'Cheng Kun stirred the Six Great Sects against Bright Peak. Now that I have reunited with my godfather, we expose his plot today!'",
  "ev.book_12_event.need_chain":
    "Bright Peak is not yet settled. Invite Zhang Wuji on Mount Wudang, reunite him with Xie Xun on Ice and Fire Island, and only then may you battle for The Heaven Sword and Dragon Sabre.",
  "ev.book_12_event.need_binghuo":
    "Zhang Wuji says grimly: 'My godfather is still on Ice and Fire Island. Until we reunite with him, the Bright Peak battle must wait.'",
  "ev.book_12_event.line_4":
    "The Six Great Sects and the Ming Cult have worn each other down—Bright Peak is mine at last! You want to save the Ming Cult and take The Heaven Sword and Dragon Sabre? In your dreams!",
  "ev.book_12_event.opt_5": "Expose the plot—battle on Bright Peak!",
  "ev.book_12_event.opt_6": "Fight later",
  "ui.your_sword_intent_is_razor_sharp_you_have_my":
    "Your swordsmanship is razor-sharp—you have my admiration!",
  "ev.book_13_event.line_10":
    "The legacy of the Golden Snake Lord lies right here. Care to cross blades with me, young hero? Best me, and Sword Stained with Royal Blood is yours!",
  "ev.book_13_event.opt_11": "Let's cross blades, Brother Yuan!",
  "ev.book_14_event.line_2":
    "The benevolent have no rival—may you succeed soon!",
  "ev.book_14_event.line_4":
    "The secret of the Mandarin Duck Blades is that the benevolent have no rival! Withstand our Husband-and-Wife Sabre Technique, and the book is yours!",
  "ev.book_14_event.opt_5": "Test the Husband-and-Wife Sabre!",
  "ev.book_14_event.opt_6": "Regroup first",
  "ev.sacred_hall_event.summit_2":
    "All fourteen books are gathered, and the righteous heroes stand together!\n{bosses} block your way—win the Golden Key of the Sacred Hall to enter!",
  "ev.sacred_hall_event.opt_3": "Begin Mount Hua Finale: Purge Evil!",
  "ev.sacred_hall_event.opt_4": "Regroup the party first",
  "ev.sacred_hall_event.summit_6":
    "All fourteen books are united, and an evil presence hangs over the summit!\n{bosses} gather to stop you—claim the Golden Key of the Sacred Hall to enter!",
  "ev.sacred_hall_event.opt_7": "Begin Mount Hua Finale: Face the Heroes!",
  "ev.sacred_hall_event.summit_10":
    "All fourteen books shine as one at Mount Hua Sacred Hall!\n{bosses} await at the summit! Win the Golden Key of the Sacred Hall to open the gate home!",
  "ev.sacred_hall_event.opt_11": "Begin the Final Sword Debate!",
  "ev.sacred_hall_event.line_14":
    "The Sacred Hall remains sealed.\nKeep traveling the jianghu and gather all fourteen books first!",
  "ev.nanxian_talk.opt_10": "Ask about the righteous vs. evil path",
  "ev.nanxian_talk.line_12":
    "Your Morality is high, so you now walk the Righteous path. At the Mount Hua Duel, villains like Dongfang Bubai will join forces against you. For exact intel, visit Beichou's Abode to the north.",
  "ev.nanxian_talk.line_14":
    "Your deeds are ruthless, so you now walk the Evil path. At the summit of Mount Hua, righteous heroes will surround you. If you have gold to spare, visit Beichou's Abode for exact intel and rare elixirs.",
  "ev.nanxian_talk.line_16":
    "You stand between good and evil on the Neutral path (Morality ≥60 is Righteous, below 40 is Evil). For exact book intel and clues, visit Beichou's Abode in the north.",
  "ev.beichou_talk.line_2":
    "Heh heh! That old man Nanxian tracks everyone's whereabouts, while exact intel on all fourteen Heavenly Books and rare goods belong to me—Beichou! Fair prices, no haggling!",
  "ev.beichou_talk.opt_intel": "Buy Heavenly Book Intel ({price} gold)",
  "ev.beichou_talk.opt_6": "Browse Beichou's Rare Goods",
  "ev.beichou_talk.prompt_7":
    "Northland rarities and hidden weapons, always in stock—fair prices, no haggling!",
  "ev.beichou_talk.opt_8": "Celestial Life-Saving Pill ×2 (260 gold)",
  "ev.beichou_talk.toast_10": "Not enough gold—I don't sell on credit!",
  "ev.beichou_talk.opt_11": "Life-Renewing Creation Pill ×2 (220 gold)",
  "ev.beichou_talk.opt_14": "Thunderbolt Bomb ×6 (180 gold)",
  "ev.beichou_talk.opt_17": "Ice-Soul Silver Needle ×6 (140 gold)",
  "ev.beichou_talk.opt_20": "Back",
  "ev.nanxian_talk.opt_17": "Ask about heroes' whereabouts",
  "ev.xueshan_sect_event.line_6":
    "This is the Great Wheel Monastery in the snowy mountains, a training ground for evil-path arts. Our Dharma King has gone south to Swallow Villa. You may still spar with our guardian lamas as often as you like.",
  "ev.xueshan_sect_event.opt_7": "Seek instruction from the guardian lama!",
  "ev.xueshan_sect_event.duo_intro":
    "Jinlun Fawang has joined the Dharma King here. Spar with the Dharma King and his lamas, or challenge both masters together!",
  "ev.xueshan_sect_event.opt_duo": "Challenge Jiumozhi & Jinlun together!",
  "ev.xueshan_sect_event.line_2":
    "Our Dharma King has returned from Swallow Villa with two Guardian Lamas. You may challenge the Dharma King—beat him and the sutra casket is yours to study.",
  "ev.huang_yaoshi_trial.line_2":
    "Your name is now known across the jianghu, young friend. If sparring alone is too easy, I can call the Old Urchin to fight you together!",
  "ev.huang_yaoshi_trial.opt_4": "Challenge Eastern Heretic & Old Urchin together!",
  "ev.sparring_heluo.line_6":
    "Haha! Everyone knows your name now. My skills are too weak to spar with you. Save your strength for the grandmasters!",
  "ev.shaolin_event.line_17":
    "Amitabha. You have gone as far as the Arhat Formation can take you, benefactor. If you want a harder spar, seek the Sweeper Monk in the Sutra Library.",
  "ev.wudang_event.line_6":
    "You're still too inexperienced, and my Tai Chi might injure you. Come back when your party averages Lv.13 or you hold 4 books.",
  "ev.feng_qingyang_event.line_11":
    "You're not ready yet to take my sword moves, youngster. Come back at avg. Lv.9, with 2 books, or bring Linghu Chong along!",
  "ev.saodi_spar_event.line_6":
    "Amitabha. Your foundation isn't ready—clear the Arhat Formation, reach avg. Lv.20, and gather 9 books first.",
  "ev.huang_yaoshi_trial.line_15":
    "Hmph! Peach Blossom Island is not open to just anyone. Drive off Western Venom first, then reach avg. Lv.11 or 3 books (or bring Guo Jing or Huang Rong) before asking me for pointers.",
  "ev.hong_qigong_trial.line_6":
    "Heh heh, you're still too inexperienced, kid! Reach avg. Lv.8, gather 2 books, or bring Guo Jing or Huang Rong and buy this old beggar a drink first!",
  "ev.xueshan_sect_event.opt_3": "Seek instruction from the Dharma King!",
  "ev.xueshan_sect_event.opt_4": "Take leave for now",
  "ev.shendiao_cave_event.line_4":
    "I didn't expect you'd bring Heartbreak Grass while we revisited the Sword Tomb! The Passion Flower poison is purged—please accept this Celestial Life-Saving Pill!",
  "ev.motian_cliff_event.line_2":
    "Mist covers these steep cliffs. Faint traces of the Dark Iron Token remain at the peak, waiting for the right person.",
  "ev.shendiao_cave_event.line_2":
    "\"I roamed the jianghu for thirty years, slaying every foe and defeating every hero...\" The tomb of Sword Demon Dugu Qiubai stands silent in the valley.",
  "ev.wuliang_cave_event.line_2":
    "A clear spring runs beside a dusty jade statue. Faint traces of the Carefree Sect's footwork are still on the stone floor.",
  "ev.lingshe_island_event.line_2":
    "Strong sea winds blow across this lonely East Sea island of thick woods. Legend says a strange master from the Western Regions once lived here.",
  "ev.lingshe_island_event.persian_clue":
    "Faded carvings mention the Persian Main Altar and the Sacred Flame Tablets. After Bright Peak is settled and Zhang Wuji is with you, you can question Granny Golden Flower here.",
  "ev.book_06_event.line_4":
    "It really is the Gaochang Fragment! The hidden chamber opens for you—take these rare desert elixirs!",
  "ev.book_06_event.line_6":
    "White Horse Neighs in the Western Wind is yours. If you find the Gaochang Fragment in the stone casket, you can unlock the secret vault.",
  "ev.book_06_event.line_2":
    "The whole Gaochang vault is yours—safe travels!",
  "ev.book_10_event.line_2":
    "Thank you for finding Heartbreak Grass, brother! The Passion Flower poison is purged—accept this Celestial Life-Saving Pill!",
  "ev.book_13_event.line_8":
    "Your swordsmanship is razor-sharp—you have my admiration! Once you gather at least 3 books, I will join your journey!",
  "ev.book_13_event.line_4":
    "You've got real courage! I will take up the Golden Snake Sword and fight beside you!",
  "ev.book_13_event.opt_5": "Invite Brother Yuan to join!",
  "ev.book_13_event.line_2": "Golden Snake Sword in hand—ready to depart anytime!",
  "ev.huang_yaoshi_trial.line_7":
    "Hmph! Peach Blossom Island is not a place anyone can wander in and out of! Since you're here, try blocking a few strikes of my Flicking Finger Divine Power!",
  "ev.huang_yaoshi_trial.opt_3": "Teach me, Master Huang!",
  "ev.huang_yaoshi_trial.opt_5": "I won't disturb you for now",
  "ev.hong_qigong_trial.line_2":
    "Fine wine and food here! Spar with me and I'll hand you the Dog-Beating Staff Technique Manual on your first win!",
  "ev.hong_qigong_trial.opt_3": "Spar with Hong Qigong!",
  "ev.hong_qigong_trial.opt_4": "Treat you to wine another day",
  "ev.lingshe_persian_event.line_4":
    "By order of the Persian Main Altar, hand over the Sacred Flame Tablets and the Dragon Sabre! Surrender now!",
  "ev.lingshe_persian_event.opt_5": "Battle the Persian Envoys!",
  "ev.book_03_event.opt_6": "Fall back for now",
  "ev.lingshe_persian_event.line_2":
    "The heroes of the Central Plains are as strong as people say. Keep the Sacred Flame Tablets.",
  "ui.let_s_talk_another_day": "Let's talk another day",
  "ev.recruit_di_yun.line_2":
    "With the Divine Illumination Sutra guarding me, I'll do everything I can to help you!",
  "ev.recruit_di_yun.line_10":
    "The Blood Sabre Elder is merciless—please defeat him in the snow mountains first!",
  "ev.recruit_di_yun.line_8":
    "I hate schemers and cheats. Behave more honestly before asking me to join (requires Morality ≥ 55).",
  "ev.recruit_di_yun.line_4":
    "Thank you for defeating the Blood Sabre Elder! I'll follow you down the mountain to repay this debt!",
  "ev.recruit_di_yun.opt_5": "Invite Brother Di to join!",
  "ev.recruit_di_yun.opt_6": "Part ways for now",
  "ev.recruit_shi_potian.line_2":
    "Wherever you go, Big Brother, I'll follow right behind you!",
  "ev.recruit_shi_potian.line_8":
    "Once you've had a few more adventures and gathered 3 books, I'll travel the jianghu with you!",
  "ev.recruit_shi_potian.line_4":
    "You seem like a good person! Let me travel with you—we can visit those two Xiake Island masters later!",
  "ev.recruit_shi_potian.opt_5": "Invite Brother Shi to join!",
  "ev.recruit_shi_potian.opt_6": "Let's meet another day",
  "ev.inn_rest_heluo.opt_12": "Dine and dash for a free rest (full heal, Morality -8)",
  "ev.inn_rest_heluo.line_14":
    "Mercy, hero! Food and lodging are on the house—please don't wreck the inn!",
  "ev.inn_rest_heluo.toast_15":
    "You ate and left without paying. HP & MP fully restored (Morality -8).",
  "mig.npc_huang_yaoshi.0": "Hidden in Peach Blossom formations until you defeat Zhou Botong once and repel Ouyang Feng.",
  "mig.npc_zhou_botong.0": "Called back behind the hill by Huang Yaoshi; ask the Island Master to summon him for sparring.",
  "ev.book_09_event.gaochang_clue": "Our elders say the ancient Gaochang Labyrinth lies further north beneath the desert cliff face. It blends into the rock and only reveals itself when you walk right up to it.",
  "ev.book_10_event.xl_intro": "I have waited for Guo'er so long, yet Jinlun Fawang and Huo Du found us first! Help me drive them off—Guo'er awaits at the Condor Sword Tomb to the southwest.",
  "ev.book_10_event.xl_intro_with_yang": "Guo'er... you're here at last! Yet Jinlun Fawang and Huo Du found us first—please help us drive them off!",
  "ev.book_10_event.xl_need_yang": "Guo'er isn't with you. I won't leave Heartless Valley without him. Invite him first, and I'll come along.",
  "ev.book_10_event.xl_reunited_join": "Guo'er is traveling with you, so I'll leave Heartless Valley with you both.",
  "ev.book_11_event.need_token": "Without the Reward-Good-Punish-Evil Tokens from Nanxian, you may not challenge us. Gather 5 books and earn them first.",
  "ev.xueshan_sect_event.done": "You have already bested the Dharma King, and the sutra casket is open. Spar with him anytime to train evil-path arts.",
  "ev.wuliang_cave_event.statue_first": "A lifelike jade statue stands here. You bow respectfully—and find a hidden scroll of Lingbo Weibu under the cushion!",
  "ev.recruit_duan_yu.need_statue": "I can never forget the Fairy Sister's jade statue in Wuliang Cavern to the southwest. See her likeness too, and we'll travel together!",
  "ev.recruit_duan_yu.after_yanziwu": "You've seen the jade statue too! With Swallow Villa settled, I gladly join your journey!",
  "ev.recruit_linghu.post_heimu": "What a fight at Blackwood Cliff! With Dongfang Bubai defeated, let's roam the jianghu with wine and sword!",
  "ev.recruit_linghu.post_heimu_short": "Dongfang Bubai has fallen, and I'm back at Mount Hua. Gather 2 books and we'll ride together!",
  "ev.recruit_linghu.post_heimu_party": "With Dongfang Bubai gone from the jianghu, there's finally peace for good wine and swordplay!",
  "ev.recruit_yang_guo.join_save_gugu": "With the Passion Flower poison gone, let's head straight to Heartless Valley for Gugu!",
  "ev.recruit_yang_guo.reunited_wait": "Thank you for curing my poison and driving off our foes! Gather 4 books and visit Gugu and me in Heartless Valley, and I'll join you.",
  "ev.recruit_yang_guo.need_herb": "Passion Flower poison pins me here while Gugu is trapped in Heartless Valley... Only Heartbreak Grass from there can cure me—please bring some back!",
  "ev.recruit_yang_guo.need_herb_after_battle": "Passion Flower poison pins me here, so I can't join Gugu in Heartless Valley yet... Only Heartbreak Grass from there can cure me—please bring some back!",
  "ev.huashan_sect_event.post_heimu": "Word reached us of the victory at Blackwood Cliff! Brother Linghu has returned to Mount Hua.",
  "ev.shaolin_event.evil_refuse_blessing": "Amitabha. One on the wicked path cannot receive Shaolin's blessing. You may still test the Arhat Formation.",
  "ev.leigu_event.xuzhu_solve": "Little Master Xuzhu broke the Zhenlong Go Puzzle by sheer chance! Take the Carefree Sect's treasure!",
  "ev.leigu_event.puzzle_intro": "Solve three moves of the Zhenlong Go Puzzle for the reward. One wrong move—or forcing through—will alert Ding Chunqiu!",
  "ev.leigu_event.puzzle_q1": "Move 1: Your corner group is short of liberties and White looms outside. Where do you play?",
  "ev.leigu_event.puzzle_q1_wrong_a": "Diagonal wedge to cut White",
  "ev.leigu_event.puzzle_q1_right": "Fill your own eye to seal retreat",
  "ev.leigu_event.puzzle_q1_wrong_b": "Crawl along the edge to live",
  "ev.leigu_event.puzzle_q2": "Move 2: White captures and counterattacks—center and corner are both in peril!",
  "ev.leigu_event.puzzle_q2_wrong_a": "Start a ko fight for the corner",
  "ev.leigu_event.puzzle_q2_wrong_b": "Mend the cut, protect the center",
  "ev.leigu_event.puzzle_q2_right": "Sacrifice the corner, play elsewhere",
  "ev.leigu_event.puzzle_q3": "Move 3: Three vital points remain. Where does the final stone fall?",
  "ev.leigu_event.puzzle_q3_right": "Throw-in amid the dead stones",
  "ev.leigu_event.puzzle_q3_wrong_a": "Close in for a capturing race",
  "ev.leigu_event.puzzle_q3_wrong_b": "Connect to prevent a counter-ko",
  "ev.leigu_event.puzzle_force": "Forget the puzzle—storm the mountain!",
  "ev.leigu_event.puzzle_leave": "Step back and watch for now",
  "ev.leigu_event.ding_ambush": "Old fool Su Xinghe, showing off that little trick before me? Prepare to face my poison!",
  "ev.leigu_event.ding_return": "The board is ruined—still daring to climb Mount Leigu? Taste my Power-Dissolving Art!",
  "ev.leigu_event.ding_fight": "Fight Ding Chunqiu!",
  "ev.leigu_event.ding_retreat": "Withdraw for now",
  "ev.pili_event.shop_prompt": "Pick whatever firepower you need!",
  "ev.pili_event.buy_bomb": "Thunderbolt Bomb ×4 (160 Gold)",
  "ev.pili_event.buy_hansha": "Shadow-Shooting Sand ×4 (140 Gold)",
  "ev.pili_event.buy_feihuang": "Flying Locust Stone ×8 (50 Gold)",
  "ev.binghuo_event.need_wuji": "The Dragon Sabre and Nine Yang True Sutra stay in this chest until I know my godson Zhang Wuji is safe.",
  "ev.binghuo_event.reunion": "Wuji, my boy! You've grown so tall... The Dragon Sabre and Nine Yang True Sutra are yours to safeguard!",
  "ev.binghuo_event.bright_peak_clue": "Cheng Kun is stirring trouble on Bright Peak. Now that Wuji is with you, settle that first—Granny Golden Flower and the Persian envoys can wait.",
  "ev.binghuo_event.need_wuji_clue": "Find Wuji on Mount Wudang first and bring him here safely. Granny Golden Flower's affair can wait until then.",
  "ev.nanxian_talk.give_shangshan": "With five books gathered, take these Reward-Good-Punish-Evil Tokens—they open the way to Xiake Island!",
  "ev.nanxian_talk.give_hero_invite": "All fourteen books are gathered! Take this Heroes' Invitation to Mount Hua Sacred Hall!",
  "ev.sacred_hall_event.need_invite": "You have fourteen books, yet lack the Heroes' Invitation. Visit Nanxian first to claim it.",
  "ev.huang_yaoshi_trial.opt_summon_zhou": "Ask Master Huang to summon Zhou Botong to spar!",
  "ev.lingshe_persian_event.jinhua_intro": "Zhang Wuji is here, so Xie Xun's Dragon Sabre cannot be far! Hand over the sabre and Sacred Flame Tablets, or sink beneath the East Sea!",
  "ev.lingshe_persian_event.daiqisi_reveal": "Granny Golden Flower tears off her disguise—it is Daiqisi, the Purple-Robed Dragon King! 'Since you see through me, you can't leave!'",
  "ev.lingshe_persian_event.daiqisi_after": "Bright Peak is settled, and you still broke both my art and the Persian envoys... take these Sacred Flame Tablets.",
  "ev.lingshe_persian_event.need_wuji": "Nameless wanderers have no business on Spirit Snake Island. I await Zhang Wuji and Xie Xun's line—find him on Mount Wudang first.",
  "ev.lingshe_persian_event.need_wuji_bright_peak": "Nameless wanderers have no business on Spirit Snake Island. I await Zhang Wuji and Xie Xun's line—find him on Bright Peak first.",
  "ev.lingshe_persian_event.need_bright_peak": "Cheng Kun still holds Bright Peak. Settle that first, then we can recover the Sacred Flame Tablets on Spirit Snake Island.",
  "ev.nanxian_talk.line_all_books": "With all fourteen Heavenly Books gathered, the Sacred Hall atop Mount Hua awaits you. Rest and recover here if you wish before heading to the final duel!",
  "ev.nanxian_talk.route_righteous_final": "Your Morality is high, so you walk the Righteous path. At the Mount Hua Duel, villains like Dongfang Bubai will unite against you—stock up on elixirs and bring strong companions.",
  "ev.nanxian_talk.route_evil_final": "Your deeds are ruthless, so you walk the Evil path. Righteous heroes will surround you atop Mount Hua—if you have gold to spare, buy rare elixirs from Beichou before the finale.",
  "ev.nanxian_talk.route_neutral_final": "You stand between good and evil on the Neutral path (Morality ≥60 is Righteous, below 40 is Evil). Formidable masters await at the Mount Hua Duel—ready your gear and party before ascending.",
};
