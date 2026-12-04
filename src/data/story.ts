import { EndingSummary, StoryNode } from '@/src/types/game';

export const STORY_NODES: Record<string, StoryNode> = {
  prologue_rain: {
    id: 'prologue_rain',
    act: 'Prologue',
    chapterTitle: 'Rain Over Stone-Creek Village',
    location: 'Eastern Zhao Mountains',
    backdrop: 'title_cliff',
    paragraphs: [
      'Cold autumn rain lashes the slate roof of your family’s timber home. At fifteen, your hands are calloused from splitting firewood, yet your eyes remain fixed on the distant clouds where immortal swords sometimes streak like falling stars.',
      'Your father coughs softly beside the hearth. Three days ago, an outer messenger from the Hengyue Sect passed through the valley, leaving a single bronze token for one youth of Stone-Creek Village to test their Spirit Root. Your uncle offered silver to have your cousin chosen instead.',
      'Before dawn, while searching the flooded gorge behind the village, your heel strikes something half-buried in black silt: a fist-sized stone bead scarred with hair-thin cracks and faint jade light.',
    ],
    choices: [
      {
        id: 'pick_bead_quietly',
        label: 'Clean the cracked bead in secret and claim your right to the Hengyue test',
        effects: {
          beadChargeDelta: 30,
          qiDelta: 25,
          ruthlessDelta: 1,
          setFlag: 'bead_found',
          addItem: { id: 'spirit_stone', qty: 2 },
        },
        nextNodeId: 'prologue_departure',
      },
      {
        id: 'comfort_parents_first',
        label: 'Leave your carved wooden charm with your parents before taking the bead',
        effects: {
          beadChargeDelta: 25,
          qiDelta: 20,
          compassionateDelta: 2,
          setFlag: 'parents_charm',
          addItem: { id: 'vitality_pill', qty: 1 },
        },
        nextNodeId: 'prologue_departure',
      },
    ],
  },

  prologue_departure: {
    id: 'prologue_departure',
    act: 'Prologue',
    chapterTitle: 'The Cliff of Ten Thousand Steps',
    location: 'Foot of Hengyue Peak',
    backdrop: 'hengyue_sect',
    paragraphs: [
      'Seven days of trudging through mud bring you beneath the towering stone archway of Hengyue Sect. Cascading waterfalls thunder beside ancient pine stairways, and elders in slate robes look down upon the mortal candidates as though gazing at autumn ants.',
      'When your palm touches the Spirit-Testing Jade Pillar, only three dim sparks flicker before dying out. Inferior Grade-Three Talent. Around the courtyard, well-born youths snicker into their sleeves.',
      'Yet inside your sleeve, the cracked obsidian bead grows suddenly warm, drinking in a stray thread of mountain mist as if mocking the jade pillar’s verdict.',
    ],
    choices: [
      {
        id: 'accept_menial_courtyard',
        label: 'Swallow the humiliation and accept work as a firewood outer disciple',
        effects: {
          qiDelta: 35,
          ageMonths: 6,
          ruthlessDelta: 1,
          setFlag: 'outer_disciple',
        },
        nextNodeId: 'act1_mist_space',
      },
      {
        id: 'persevere_at_cliff',
        label: 'Kneel through the night rain until Elder Ouyang grants you probationary entry',
        effects: {
          qiDelta: 30,
          hpDelta: -10,
          compassionateDelta: 1,
          daoInsightId: 'dao_defiance',
          ageMonths: 4,
        },
        nextNodeId: 'act1_mist_space',
      },
    ],
  },

  act1_mist_space: {
    id: 'act1_mist_space',
    act: 'Act I',
    chapterTitle: 'The Mist Inside the Bead',
    location: 'Outer Firewood Quarters',
    backdrop: 'renegade_bead',
    paragraphs: [
      'Months pass in thankless labor. While inner disciples consume spirit pills, you haul spring water up icy steps. One midnight, a drop of your blood seeps into the cracked bead after a beating from Senior Brother Zhang Kuang.',
      'Your consciousness is pulled inward into an endless expanse of swirling gray mist. At its center floats a stone basin filled with pure dew distilled from stagnant mountain herbs. One sip sends warm, impurity-free Qi surging through your blocked meridians.',
      'For the first time, the Heaven-Defying Bead has answered you. Its inner space compresses time for herbs and washes mortal filth from ambient aura.',
    ],
    choices: [
      {
        id: 'cultivate_quietly_dew',
        label: 'Refine rainwater in the bead each night and hone Bead Gravity Suppression',
        effects: {
          qiDelta: 65,
          beadChargeDelta: 40,
          ageMonths: 12,
          addArtId: 'gravity_seal',
          addItem: { id: 'bead_dew', qty: 2 },
          daoInsightId: 'dao_mist',
        },
        nextNodeId: 'act1_zhang_confrontation',
      },
      {
        id: 'steal_withered_herbs',
        label: 'Gather discarded withered spirit grass from the Pill Pavilion to accelerate growth',
        effects: {
          qiDelta: 85,
          beadChargeDelta: 30,
          ruthlessDelta: 1,
          karmaDelta: 1,
          ageMonths: 10,
          addArtId: 'gravity_seal',
          addItem: { id: 'spirit_stone', qty: 3 },
        },
        nextNodeId: 'act1_zhang_confrontation',
      },
    ],
  },

  act1_zhang_confrontation: {
    id: 'act1_zhang_confrontation',
    act: 'Act I',
    chapterTitle: 'Debt of the Outer Courtyard',
    location: 'Stone-Lantern Training Yard',
    backdrop: 'hengyue_sect',
    paragraphs: [
      'Word spreads that an outer firewood servant has reached Qi Condensation without sect rations. Senior Brother Zhang Kuang corners you beneath the stone bridge with three lackeys, demanding the secret behind your sudden progress.',
      'The wind snaps the lantern flames sideways. In this cultivation world, showing weakness invites ruin—yet killing a fellow sect disciple openly draws the Discipline Hall’s wrath.',
    ],
    choices: [
      {
        id: 'fight_zhang_kuang',
        label: 'Step forward and break Zhang Kuang’s arrogance in combat',
        startCombatId: 'zhang_kuang',
      },
      {
        id: 'bribe_and_deceive',
        label: 'Toss two low-grade spirit stones to mislead him and slip into the night',
        requirement: { minSpiritStones: 2 },
        effects: {
          spiritStonesDelta: -2,
          qiDelta: 30,
          ruthlessDelta: 1,
          ageMonths: 3,
        },
        nextNodeId: 'act1_inner_courtyard',
      },
    ],
  },

  act1_inner_courtyard: {
    id: 'act1_inner_courtyard',
    act: 'Act I',
    chapterTitle: 'The Crimson Sky Over Hengyue',
    location: 'Main Sect Summit',
    backdrop: 'hengyue_sect',
    paragraphs: [
      'Your decisive victory earns a cold nod from Elder Heng Yue and access to the Azure Gale Sword manual. Yet peace is brief: three years later, scarlet war-banners blot out the northern horizon.',
      'The Xuan Dao Sect has aligned with a blood-cultivation elder to seize Hengyue’s subterranean spirit vein. Smoke curls from the Pill Pavilion as elders scream and mountain wards crack like thin ice.',
      'Amid the chaos, an inner-court maiden in pale blue—Lin Wanqing—shields wounded novices near the collapsed bridge while a Xuan Dao Blood Envoy descends upon them.',
    ],
    choices: [
      {
        id: 'defend_and_clash_envoy',
        label: 'Strike the Blood Envoy to buy time for the survivors to flee',
        effects: {
          compassionateDelta: 2,
          addArtId: 'flying_sword',
        },
        startCombatId: 'blood_envoy',
      },
      {
        id: 'seize_sect_treasury',
        label: 'Slip through the smoke to claim abandoned spirit stones and escape alone',
        effects: {
          spiritStonesDelta: 35,
          ruthlessDelta: 2,
          karmaDelta: 2,
          addArtId: 'flying_sword',
          ageMonths: 2,
        },
        nextNodeId: 'act2_abyssal_descent',
      },
    ],
  },

  act1_wounded_exile: {
    id: 'act1_wounded_exile',
    act: 'Act I',
    chapterTitle: 'Cast Into the Gorge',
    location: 'Outer Cliffs of Zhao',
    backdrop: 'abyssal_ruins',
    paragraphs: [
      'Broken ribs and burnt meridians leave you hurled down the cliffside outside Hengyue’s wards. Only the Heaven-Defying Bead keeps your heart beating, pulling moisture from mountain fog to mend your lungs.',
      'Weeks later, smoke rises over Hengyue Mountain—the Xuan Dao Sect has overrun your former home. You survive only because you were cast out before the slaughter.',
    ],
    choices: [
      {
        id: 'vow_vengeance_ruins',
        label: 'Swear never to rely on any sect’s mercy again and enter the Falling Star Ruins',
        effects: {
          hpDelta: 60,
          qiDelta: 55,
          ruthlessDelta: 2,
          addArtId: 'flying_sword',
          ageMonths: 8,
        },
        nextNodeId: 'act2_abyssal_descent',
      },
    ],
  },

  act2_abyssal_descent: {
    id: 'act2_abyssal_descent',
    act: 'Act II',
    chapterTitle: 'Ruins of the Falling Star',
    location: 'Ancient Battlefield Valley',
    backdrop: 'abyssal_ruins',
    paragraphs: [
      'Driven south by pursuing Xuan Dao hunters, you descend into the Ruins of the Falling Star—a shattered valley where colossal rusted stone swords pierce the earth like tombstones of forgotten immortals.',
      'Strange crimson wisps drift across the ash. Inside the deepest chasm lies an ancient cavern sealed by a Core Formation remnant guardian, protecting a pool of ice-cold Underworld Flame.',
      'At the cavern entrance, you encounter a flickering Jade Soul-Banner left beside the skeleton of an ancient cultivator.',
    ],
    choices: [
      {
        id: 'challenge_abyssal_guard',
        label: 'Confront the Ancient Abyssal Guard to claim the Underworld Flame',
        startCombatId: 'corpse_sovereign',
      },
      {
        id: 'refine_banner_stealth',
        label: 'Use the Bead’s mist to cloak your presence and absorb remnant essence quietly',
        effects: {
          qiDelta: 120,
          beadChargeDelta: 35,
          ageMonths: 18,
          daoInsightId: 'dao_mist',
          addItem: { id: 'fallen_core', qty: 1 },
        },
        nextNodeId: 'act2_underworld_flame',
      },
    ],
  },

  act2_underworld_flame: {
    id: 'act2_underworld_flame',
    act: 'Act II',
    chapterTitle: 'Tempering the Soul Banner',
    location: 'Subterranean Rift Altar',
    backdrop: 'renegade_bead',
    paragraphs: [
      'White-blue Underworld Flame coils around your wrist without scorching flesh—drawn by the cold authority of the Heaven-Defying Bead. Beside the altar rests a tattered black banner stitched with ancient soul-binding runes.',
      'Outside the ruins, four hundred years of regional wars have turned the Zhao borderlands into ashes. A messenger pigeon bearing a frost-sealed talisman arrives from the Frozen Domain, signed by Lin Wanqing—warning that the Blood-Sea Patriarch has marked your Bead.',
    ],
    choices: [
      {
        id: 'forge_soul_banner',
        label: 'Bind the Underworld Flame and Soul Banner, embracing ruthless survival',
        effects: {
          addArtId: 'underworld_flame',
          qiDelta: 150,
          ruthlessDelta: 2,
          karmaDelta: 2,
          ageMonths: 24,
        },
        nextNodeId: 'act3_mortal_transformation',
      },
      {
        id: 'heed_wanqing_warning',
        label: 'Conceal your cultivation aura and travel north in mortal guise',
        effects: {
          addArtId: 'underworld_flame',
          qiDelta: 130,
          compassionateDelta: 2,
          ageMonths: 24,
          setFlag: 'sought_wanqing',
        },
        nextNodeId: 'act3_mortal_transformation',
      },
    ],
  },

  act3_mortal_transformation: {
    id: 'act3_mortal_transformation',
    act: 'Act III',
    chapterTitle: 'Carving Wood in the Mortal Snow',
    location: 'Frost-Plum Valley (Mortal Realm)',
    backdrop: 'mortal_snow',
    paragraphs: [
      'To advance past Core Formation toward the Nascent Soul, brute Qi is no longer enough—one must comprehend a true Dao Intent. Sealing your spiritual aura, you rent a quiet courtyard in a snow-bound mortal town and open a small woodcarving stall.',
      'For decades you watch spring blossoms fall, children grow silver-haired, and lanterns extinguish one by one in winter rain. Each evening you carve wooden figurines of those you lost—your parents, fallen elders, and rivals long turned to dust.',
      'One snowy dusk, a woman in a faded blue cloak pauses before your stall, gazing at a plum-wood figurine you carved in silence.',
    ],
    choices: [
      {
        id: 'comprehend_life_death',
        label: 'Observe the wheel of birth and aging without interference to awaken Life & Death Dao',
        effects: {
          qiDelta: 240,
          ageMonths: 180,
          daoInsightId: 'dao_life_death',
          addArtId: 'soul_banner',
          addItem: { id: 'snow_plum_wood', qty: 1 },
          compassionateDelta: 2,
        },
        nextNodeId: 'act3_frozen_domain',
      },
      {
        id: 'carve_defiance_into_stone',
        label: 'Carve your fallen enemies into obsidian and temper your Intent of Defiance',
        effects: {
          qiDelta: 260,
          ageMonths: 144,
          daoInsightId: 'dao_defiance',
          addArtId: 'soul_banner',
          ruthlessDelta: 2,
        },
        nextNodeId: 'act3_frozen_domain',
      },
    ],
  },

  act3_frozen_domain: {
    id: 'act3_frozen_domain',
    act: 'Act III',
    chapterTitle: 'Shattering the Frozen Domain',
    location: 'Glacial Palace of the North',
    backdrop: 'title_cliff',
    paragraphs: [
      'Your mortal serenity shatters when elders of the Frozen Domain descend upon the valley, seeking Lin Wanqing’s Jade Constitution to refine an immortality furnace. Snow swirls violently around the courtyard lantern.',
      'Elder Situ of the Frozen Domain floats amid frost clouds, his Nascent Soul pressure freezing the nearby river solid. He looks at your plain linen robes with disdain: "Stand aside, woodcarver, or turn to ice."',
    ],
    choices: [
      {
        id: 'unleash_domain_against_situ',
        label: 'Unseal your cultivation and shatter Elder Situ’s glacial domain in battle',
        effects: {
          addArtId: 'life_death_seal',
        },
        startCombatId: 'frozen_elder',
      },
      {
        id: 'trade_ancient_pill_truce',
        label: 'Release the Bead’s overwhelming aura to intimidate him into withdrawing',
        requirement: { minRealmIndex: 4 },
        effects: {
          beadChargeDelta: -30,
          qiDelta: 180,
          ageMonths: 12,
          addArtId: 'life_death_seal',
          setFlag: 'intimidated_situ',
        },
        nextNodeId: 'act4_heaven_gate',
      },
    ],
  },

  act4_heaven_gate: {
    id: 'act4_heaven_gate',
    act: 'Act IV',
    chapterTitle: 'The Messenger Beyond the Clouds',
    location: 'Peak of Nine Heavens',
    backdrop: 'title_cliff',
    paragraphs: [
      'Centuries have burned away like incense smoke. With every crack along the Heaven-Defying Bead now glowing with reclaimed starlight, the sky above the mortal continent splits open.',
      'A golden-armored Messenger of the Celestial Decree descends on thunderclouds, holding an ancient scroll bearing your true name. "The Bead belongs to the Ancient Star-Sea," his voice shakes the peaks. "Surrender it and ascend as a servant—or be erased under Heaven’s Tribulation."',
      'Behind you lie decades of blood, snow, woodcarvings, and the lives you chose to spare or sever.',
    ],
    choices: [
      {
        id: 'defy_celestial_messenger',
        label: 'Raise your hand against Heaven’s Envoy: "My Dao bows to no decree"',
        effects: {
          daoInsightId: 'dao_defiance',
        },
        startCombatId: 'heaven_messenger',
      },
    ],
  },

  act4_final_choice: {
    id: 'act4_final_choice',
    act: 'Act IV',
    chapterTitle: 'Upon the Threshold of Eternity',
    location: 'Shattered Celestial Arch',
    backdrop: 'renegade_bead',
    paragraphs: [
      'Golden chains crumble into ash beneath the Heaven-Defying Bead. The Messenger retreats into the closing rift, leaving the starry abyss silent before you.',
      'Your mortal life, your sect ruins, and the frozen winters now reflect inside the Bead like ripples across dark water. Three paths stretch ahead across the Endless Sea of Stars.',
    ],
    choices: [
      {
        id: 'ending_renegade',
        label: 'Step through the rift as the Heaven-Defying Sovereign, bending Fate to your will',
        requirement: { minRuthless: 3 },
        triggerEndingId: 'renegade_sovereign',
      },
      {
        id: 'ending_wanderer',
        label: 'Seal the celestial rift and walk the mortal snows beside those you protected',
        requirement: { minCompassionate: 3 },
        triggerEndingId: 'mortal_wanderer',
      },
      {
        id: 'ending_cycle_breaker',
        label: 'Merge the Bead’s Life-Death Domain into your soul and roam the Star-Sea unchained',
        triggerEndingId: 'cycle_breaker',
      },
    ],
  },
};

export const ENDINGS: Record<string, EndingSummary> = {
  renegade_sovereign: {
    id: 'renegade_sovereign',
    title: 'The Heaven-Defying Sovereign',
    epithet: 'He Who Walks Against Destiny',
    backdrop: 'title_cliff',
    prose: [
      'You neither kneel to ancient sects nor beg mercy from distant immortals. Stepping beyond the shattered gate with the glowing Bead orbiting your palm, you carve a solitary empire across the Star-Sea.',
      'Legends speak of a dark-robed cultivator whose mere glance stills lightning and whose Underworld Flame burns away false mandates. Whenever thunder gathers above Stone-Creek Valley, mortals still whisper that the Heavens fear his return.',
    ],
  },
  mortal_wanderer: {
    id: 'mortal_wanderer',
    title: 'Lantern in the Winter Snow',
    epithet: 'Keeper of the Quiet Dao',
    backdrop: 'mortal_snow',
    prose: [
      'After severing the celestial chains, you seal the star-rift from the inside out and descend once more through falling snow.',
      'In a quiet valley untouched by sect wars, a wooden lamp burns beside plum blossoms. Though centuries pass, the woodcarver’s courtyard never grows cold, and beside the stone table rests a flawless jade hairpin.',
    ],
  },
  cycle_breaker: {
    id: 'cycle_breaker',
    title: 'Master of the Ancient Bead',
    epithet: 'Unchained Beyond Life and Death',
    backdrop: 'renegade_bead',
    prose: [
      'Every fracture on the Heaven-Defying Bead seals in luminous jade. Neither purely ruthless nor bound to mortal sentiment, you comprehend the full turning of Life and Death.',
      'As the clouds part over the Zhao Mountains, you vanish into the outer cosmos—an anomaly written into no heavenly ledger, free to forge a new path among forgotten stars.',
    ],
  },
};
