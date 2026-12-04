import { useEffect, useRef, useState } from 'react';
import { MobileControls } from '@/src/components/MobileControls';
import { NpcInteractionModal } from '@/src/components/NpcInteractionModal';
import { QuestsAndBagModal } from '@/src/components/QuestsAndBagModal';
import { SceneArtwork } from '@/src/components/SceneArtwork';
import { WorldBreakthroughModal } from '@/src/components/WorldBreakthroughModal';
import { WorldHUD } from '@/src/components/WorldHUD';
import { WORLD_ITEMS, WORLD_QUESTS, WORLD_REALMS } from '@/src/data/worldData';
import { CultivationWorldEngine } from '@/src/three/CultivationWorldEngine';
import { PlayerWorldProfile, QuestObjective, ScreenMode, WorldHudSnapshot, WorldNpcState } from '@/src/types/world';
import { soundEngine } from '@/src/utils/sound';

const SAVE_KEY = 'renegade_bead_3d_world_v1';

function createInitialProfile(name = 'Su Xuan'): PlayerWorldProfile {
  const tier = WORLD_REALMS[0];
  return {
    name: name.trim() || 'Su Xuan',
    realmIndex: 0,
    qi: 15,
    hp: tier.maxHp,
    maxHp: tier.maxHp,
    spirit: tier.maxSpirit,
    maxSpirit: tier.maxSpirit,
    attack: tier.attack,
    defense: tier.defense,
    beadCharge: 35,
    spiritStones: 18,
    karma: 0,
    sectBounty: 0,
    foundationGrade: 'Mortal',
    ageYears: 16,
    maxLifespan: 90,
    learnedArts: ['Sword Slash', 'Bead Gravity Seal', 'Flying Sword Ray'],
    inventory: {
      crimson_pill: 2,
      jade_herb: 1,
    },
    quests: {
      activeQuestIds: ['q_forest_herbs', 'q_cull_beasts', 'q_ruin_veins', 'q_rogue_bounty'],
      completedQuestIds: [],
      killsTotal: 0,
      killsByKind: {},
      robsCount: 0,
      herbsGathered: 0,
      defeatedRogueLeader: false,
    },
    eventsLog: ['Arrived in Stone-Bridge Valley. Seek Elder Ouyang at Hengyue Sect or hunt in the Whispering Forest.'],
  };
}

function loadSavedProfile(): PlayerWorldProfile | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PlayerWorldProfile;
  } catch {
    return null;
  }
}

export default function App() {
  const [screen, setScreen] = useState<ScreenMode>('TITLE');
  const [playerNameInput, setPlayerNameInput] = useState('Su Xuan');
  const [profile, setProfile] = useState<PlayerWorldProfile>(() => createInitialProfile('Su Xuan'));
  const [hud, setHud] = useState<WorldHudSnapshot>({
    playerX: -8,
    playerZ: 4,
    zone: 'central_valley',
    zoneLabel: 'Stone-Bridge Valley',
    isMeditating: false,
    nearbyPrompt: null,
    targetMonster: null,
    monsters: [],
    npcs: [],
    resources: [],
    artCooldowns: [0, 0, 0],
  });
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [mobileControls, setMobileControls] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 900 || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  });
  const [muted, setMuted] = useState(false);
  const [activeNpc, setActiveNpc] = useState<WorldNpcState | null>(null);
  const [drawerMode, setDrawerMode] = useState<'quests' | 'bag' | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CultivationWorldEngine | null>(null);
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const savedProfile = loadSavedProfile();

  const pushToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3400);
  };

  useEffect(() => {
    if (screen !== 'TITLE') {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(profile));
      } catch {
        // Ignore quota errors
      }
    }
  }, [profile, screen]);

  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key.toLowerCase() === 'h' && screen === 'WORLD') {
        setHudCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [screen]);

  // Mount Three.js engine once when entering WORLD
  useEffect(() => {
    if (screen !== 'WORLD' || !canvasMountRef.current) return;

    const engine = new CultivationWorldEngine(canvasMountRef.current, {
      getStats: () => {
        const p = profileRef.current;
        const tier = WORLD_REALMS[p.realmIndex];
        return {
          moveSpeed: tier.moveSpeed,
          attack: p.attack,
          defense: p.defense,
          hp: p.hp,
          maxHp: p.maxHp,
          spirit: p.spirit,
          maxSpirit: p.maxSpirit,
          beadCharge: p.beadCharge,
          sectBounty: p.sectBounty,
        };
      },
      onHudTick: (snapshot) => {
        setHud(snapshot);
      },
      onPlayerDamaged: (amount, sourceName) => {
        setProfile((prev) => {
          const nextHp = prev.hp - amount;
          if (nextHp <= 0) {
            soundEngine.playThunder();
            engine.teleportTo(-8, 4);
            pushToast(`Overwhelmed by ${sourceName}. The Heaven-Defying Bead pulled you back to Stone-Bridge Valley.`);
            return {
              ...prev,
              hp: Math.round(prev.maxHp * 0.55),
              spirit: Math.round(prev.maxSpirit * 0.5),
              qi: Math.max(0, prev.qi - 15),
            };
          }
          return { ...prev, hp: nextHp };
        });
      },
      onSpendResource: (spiritCost, beadCost) => {
        const cur = profileRef.current;
        if (cur.spirit < spiritCost || cur.beadCharge < beadCost) return false;
        setProfile((prev) => ({
          ...prev,
          spirit: prev.spirit - spiritCost,
          beadCharge: prev.beadCharge - beadCost,
        }));
        return true;
      },
      onMeditationTick: (dt) => {
        setProfile((prev) => {
          const tier = WORLD_REALMS[prev.realmIndex];
          const qiGain = dt * (4.5 + prev.realmIndex * 2.5);
          const nextQi = Math.min(tier.maxQi, prev.qi + qiGain);
          return {
            ...prev,
            qi: Math.round(nextQi * 10) / 10,
            hp: Math.min(prev.maxHp, prev.hp + dt * (5 + prev.realmIndex * 3)),
            spirit: Math.min(prev.maxSpirit, prev.spirit + dt * (8 + prev.realmIndex * 3)),
            beadCharge: Math.min(100, prev.beadCharge + dt * 3.5),
          };
        });
      },
      onMonsterKilled: (monster) => {
        setProfile((prev) => {
          const tier = WORLD_REALMS[prev.realmIndex];
          const nextInv = { ...prev.inventory };
          nextInv[monster.dropItemId] = (nextInv[monster.dropItemId] || 0) + 1;
          const dropName = WORLD_ITEMS[monster.dropItemId]?.name || monster.dropItemId;
          pushToast(
            `Slain ${monster.name}! +${monster.rewardStones} Stones, +${monster.rewardQi} Qi, 1x ${dropName}.`
          );
          return {
            ...prev,
            spiritStones: prev.spiritStones + monster.rewardStones,
            qi: Math.min(tier.maxQi, Math.round(prev.qi + monster.rewardQi)),
            beadCharge: Math.min(100, prev.beadCharge + 8),
            inventory: nextInv,
            quests: {
              ...prev.quests,
              killsTotal: prev.quests.killsTotal + 1,
              killsByKind: {
                ...prev.quests.killsByKind,
                [monster.kind]: (prev.quests.killsByKind[monster.kind] || 0) + 1,
              },
            },
          };
        });
      },
      onNpcRobbedOrDefeated: (npc) => {
        setProfile((prev) => {
          const tier = WORLD_REALMS[prev.realmIndex];
          const nextInv = { ...prev.inventory };
          nextInv[npc.lootItemId] = (nextInv[npc.lootItemId] || 0) + 1;
          const isSectMember = npc.role.startsWith('sect');
          const dropName = WORLD_ITEMS[npc.lootItemId]?.name || npc.lootItemId;
          pushToast(`Robbed ${npc.name}! Looted ${npc.lootStones} Spirit Stones & 1x ${dropName}.`);
          return {
            ...prev,
            spiritStones: prev.spiritStones + npc.lootStones,
            qi: Math.min(tier.maxQi, Math.round(prev.qi + 45)),
            karma: prev.karma - (isSectMember ? 25 : 10),
            sectBounty: isSectMember ? prev.sectBounty + 1 : prev.sectBounty,
            inventory: nextInv,
            quests: {
              ...prev.quests,
              robsCount: prev.quests.robsCount + 1,
              defeatedRogueLeader: prev.quests.defeatedRogueLeader || npc.id === 'rogue_leader',
            },
          };
        });
      },
      onResourceGathered: (node) => {
        setProfile((prev) => {
          const nextInv = { ...prev.inventory };
          nextInv[node.itemId] = (nextInv[node.itemId] || 0) + node.qty;
          const itemName = WORLD_ITEMS[node.itemId]?.name || node.label;
          pushToast(`Collected ${node.qty}x ${itemName}${node.stones > 0 ? ` (+${node.stones} Stones)` : ''}.`);
          return {
            ...prev,
            spiritStones: prev.spiritStones + node.stones,
            inventory: nextInv,
            quests: {
              ...prev.quests,
              herbsGathered: prev.quests.herbsGathered + 1,
            },
          };
        });
      },
      onInteractNpc: (npc) => {
        setActiveNpc(npc);
      },
      onSystemMessage: (msg) => {
        pushToast(msg);
      },
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [screen]);

  const handleCompleteQuest = (quest: QuestObjective) => {
    setProfile((prev) => {
      const nextInv = { ...prev.inventory };
      if (quest.type === 'collect_item' && quest.targetId) {
        nextInv[quest.targetId] = Math.max(0, (nextInv[quest.targetId] || 0) - quest.requiredCount);
      }
      if (quest.rewardItemId) {
        nextInv[quest.rewardItemId] = (nextInv[quest.rewardItemId] || 0) + 1;
      }
      const tier = WORLD_REALMS[prev.realmIndex];
      return {
        ...prev,
        spiritStones: prev.spiritStones + quest.rewardStones,
        qi: Math.min(tier.maxQi, Math.round(prev.qi + quest.rewardQi)),
        karma: prev.karma + 15,
        inventory: nextInv,
        quests: {
          ...prev.quests,
          activeQuestIds: prev.quests.activeQuestIds.filter((id) => id !== quest.id),
          completedQuestIds: [...prev.quests.completedQuestIds, quest.id],
        },
      };
    });
    soundEngine.playBreakthrough();
    pushToast(`Completed Quest: ${quest.title}!`);
  };

  const handleBuyItem = (itemId: string) => {
    const def = WORLD_ITEMS[itemId];
    if (!def || def.buyPrice === undefined) return;
    if (profile.spiritStones < def.buyPrice) return;
    soundEngine.playChime(587, 0.2);
    setProfile((prev) => ({
      ...prev,
      spiritStones: prev.spiritStones - (def.buyPrice || 0),
      inventory: {
        ...prev.inventory,
        [itemId]: (prev.inventory[itemId] || 0) + 1,
      },
    }));
  };

  const handleSellItem = (itemId: string) => {
    const def = WORLD_ITEMS[itemId];
    const qty = profile.inventory[itemId] || 0;
    if (!def || qty <= 0) return;
    soundEngine.playChime(659, 0.18);
    setProfile((prev) => ({
      ...prev,
      spiritStones: prev.spiritStones + def.sellPrice,
      inventory: {
        ...prev.inventory,
        [itemId]: qty - 1,
      },
    }));
  };

  const handleUseItem = (itemId: string) => {
    const def = WORLD_ITEMS[itemId];
    const qty = profile.inventory[itemId] || 0;
    if (!def || qty <= 0) return;
    soundEngine.playChime(587, 0.2);
    setProfile((prev) => ({
      ...prev,
      hp: Math.min(prev.maxHp, prev.hp + def.healHp),
      spirit: Math.min(prev.maxSpirit, prev.spirit + def.healSpirit),
      inventory: { ...prev.inventory, [itemId]: qty - 1 },
    }));
    pushToast(`Consumed ${def.name}.`);
  };

  const handleRefineItem = (itemId: string) => {
    const def = WORLD_ITEMS[itemId];
    const qty = profile.inventory[itemId] || 0;
    if (!def || qty <= 0 || def.qiValue <= 0) return;
    const tier = WORLD_REALMS[profile.realmIndex];
    soundEngine.playChime(698, 0.24);
    setProfile((prev) => ({
      ...prev,
      qi: Math.min(tier.maxQi, Math.round(prev.qi + def.qiValue)),
      beadCharge: Math.min(100, prev.beadCharge + 10),
      inventory: { ...prev.inventory, [itemId]: qty - 1 },
    }));
    pushToast(`Refined ${def.name} inside the Heaven-Defying Bead (+${def.qiValue} Qi).`);
  };

  const handleBreakthroughComplete = (result: {
    success: boolean;
    grade: PlayerWorldProfile['foundationGrade'];
    beadSpent: number;
    hpLoss: number;
  }) => {
    if (result.success) {
      const nextTier = WORLD_REALMS[profile.realmIndex + 1];
      if (nextTier) {
        setProfile((prev) => ({
          ...prev,
          realmIndex: nextTier.index,
          qi: 0,
          maxHp: nextTier.maxHp,
          hp: nextTier.maxHp,
          maxSpirit: nextTier.maxSpirit,
          spirit: nextTier.maxSpirit,
          attack: nextTier.attack,
          defense: nextTier.defense,
          maxLifespan: prev.maxLifespan + nextTier.lifespanGain,
          beadCharge: Math.max(0, prev.beadCharge - result.beadSpent),
          foundationGrade: result.grade,
        }));
        pushToast(`Ascended to ${nextTier.name} (${nextTier.stage})!`);
      }
    } else {
      setProfile((prev) => ({
        ...prev,
        qi: Math.round(prev.qi * 0.72),
        hp: Math.max(20, prev.hp - result.hpLoss),
        beadCharge: Math.max(0, prev.beadCharge - result.beadSpent),
      }));
      pushToast('Tribulation shook your meridians. Recover before attempting again.');
    }
    setScreen('WORLD');
  };

  if (screen === 'TITLE') {
    return (
      <div className="min-h-screen bg-[#0B0E13] text-[#E8E2D5]">
        <main className="mx-auto max-w-[1280px] px-6 py-8 lg:px-10 lg:py-12">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
            <div className="flex flex-col justify-between rounded-xl border border-[#D8D0BE]/12 bg-[#121720] p-8 lg:col-span-5 lg:p-10">
              <div>
                <p className="text-xs tracking-wide text-[#2EB88A]">
                  3D Open-World Xianxia RPG · Cultivation & Sect Survival
                </p>
                <h1
                  className="mt-4 text-balance font-serif text-4xl font-semibold leading-tight text-[#F3EFE6] lg:text-5xl"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Ashes of the Heaven-Defying Bead
                </h1>
                <p className="mt-5 text-[15px] leading-relaxed text-[#B6B0A4]">
                  Roam a seamless 3D cultivation valley. Take decrees at Hengyue Mountain Sect, hunt beasts and harvest
                  spirit herbs in the Whispering Forest, mine spirit veins in the Falling Star Ruins—or ambush rival
                  cultivators to seize their wealth.
                </p>

                <div className="mt-8 space-y-4">
                  <div>
                    <label htmlFor="world-name" className="block text-xs font-medium text-[#A9A295]">
                      Cultivator Name
                    </label>
                    <input
                      id="world-name"
                      type="text"
                      maxLength={24}
                      value={playerNameInput}
                      onChange={(e) => setPlayerNameInput(e.target.value)}
                      className="mt-2 w-full rounded-lg border border-[#D8D0BE]/18 bg-[#0B0E13] px-4 py-3 text-sm text-[#F3EFE6] focus:border-[#2EB88A] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playChime(528, 0.25);
                        setProfile(createInitialProfile(playerNameInput));
                        setScreen('WORLD');
                      }}
                      className="min-h-[44px] whitespace-nowrap rounded-lg bg-[#2EB88A] px-6 py-2.5 text-sm font-semibold text-[#08120E] hover:bg-[#38CC9A]"
                    >
                      Enter 3D World
                    </button>

                    {savedProfile && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playChime(528, 0.25);
                          setProfile(savedProfile);
                          setScreen('WORLD');
                        }}
                        className="min-h-[44px] whitespace-nowrap rounded-lg border border-[#D4A853]/45 bg-[#191F2B] px-5 py-2.5 text-sm font-medium text-[#EBD49E] hover:border-[#D4A853]"
                      >
                        Continue ({savedProfile.name})
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-10 border-t border-[#D8D0BE]/10 pt-5 text-xs text-[#8C867A]">
                WASD Move · Mouse Drag Orbit · 1/2/3 Spirit Arts · F Interact or Rob · M Meditate
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#D8D0BE]/12 lg:col-span-7">
              <SceneArtwork backdrop="title_cliff" className="h-[340px] lg:h-full lg:min-h-[540px]">
                <div className="absolute inset-x-0 bottom-0 p-6 lg:p-8">
                  <p className="text-xs text-[#D4A853]">Three Open-World Paths to Resources</p>
                  <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#E2DDD2]">
                    Earn Spirit Stones through Hengyue Sect quests, slay monsters in the Whispering Forest for Beast
                    Cores, or ambush rogue marauders and stewards to rob their satchels.
                  </p>
                </div>
              </SceneArtwork>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0B0E13]">
      {/* Dedicated WebGL Mount Container */}
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full" />

      {/* Live 3D World HUD */}
      {screen === 'WORLD' && (
        <WorldHUD
          profile={profile}
          hud={hud}
          hudCollapsed={hudCollapsed}
          mobileControls={mobileControls}
          muted={muted}
          onToggleCollapse={() => setHudCollapsed((c) => !c)}
          onToggleMobileControls={() => {
            setMobileControls((prev) => {
              if (prev) engineRef.current?.setVirtualMove(0, 0, false);
              return !prev;
            });
          }}
          onCastArt={(idx) => engineRef.current?.triggerArt(idx)}
          onToggleMeditation={() => engineRef.current?.toggleMeditation()}
          onInteract={() => engineRef.current?.triggerInteract()}
          onOpenBreakthrough={() => setScreen('BREAKTHROUGH')}
          onOpenQuests={() => setDrawerMode('quests')}
          onOpenBag={() => setDrawerMode('bag')}
          onFastTravel={(x, z, label) => {
            engineRef.current?.teleportTo(x, z);
            pushToast(`Flew on sword light to ${label}.`);
          }}
          onToggleMute={() => {
            const next = !muted;
            soundEngine.muted = next;
            setMuted(next);
          }}
        />
      )}

      {/* Mobile Touch Virtual Joystick & Action Pad */}
      {screen === 'WORLD' && mobileControls && !activeNpc && !drawerMode && (
        <MobileControls
          artCooldowns={hud.artCooldowns}
          isMeditating={hud.isMeditating}
          nearbyPrompt={hud.nearbyPrompt}
          onMoveVector={(x, z, sprint) => engineRef.current?.setVirtualMove(x, z, sprint)}
          onCastArt={(idx) => engineRef.current?.triggerArt(idx)}
          onJump={() => engineRef.current?.triggerJump()}
          onInteract={() => engineRef.current?.triggerInteract()}
          onToggleMeditation={() => engineRef.current?.toggleMeditation()}
        />
      )}

      {/* Toast Feed */}
      {toast && screen === 'WORLD' && (
        <div
          className={`pointer-events-none fixed left-1/2 z-30 max-w-xs -translate-x-1/2 rounded-lg border border-[#2EB88A]/40 bg-[#0D121A]/94 px-4 py-2 text-center text-xs font-medium text-[#BEEBD9] ${
            mobileControls ? 'bottom-44' : 'bottom-24 sm:left-4 sm:translate-x-0 sm:text-left'
          }`}
        >
          {toast}
        </div>
      )}

      {/* NPC Speak / Quest / Trade / Rob Modal */}
      {activeNpc && (
        <NpcInteractionModal
          npc={activeNpc}
          profile={profile}
          onCompleteQuest={handleCompleteQuest}
          onBuyItem={handleBuyItem}
          onSellItem={handleSellItem}
          onPayBounty={() => {
            const cost = profile.sectBounty * 45;
            if (profile.spiritStones < cost) return;
            setProfile((prev) => ({
              ...prev,
              spiritStones: prev.spiritStones - cost,
              sectBounty: 0,
            }));
            engineRef.current?.setNpcHostile(activeNpc.id, false);
            pushToast(`Paid ${cost} Spirit Stones. Hengyue Sect bounty cleared.`);
          }}
          onRobNpc={(npc) => {
            setActiveNpc(null);
            engineRef.current?.setNpcHostile(npc.id, true);
            pushToast(`You ambushed ${npc.name}! Defeat them in combat to seize their pouch.`);
          }}
          onClose={() => setActiveNpc(null)}
        />
      )}

      {/* Quests & Bag Modal */}
      {drawerMode && (
        <QuestsAndBagModal
          mode={drawerMode}
          profile={profile}
          onUseItem={handleUseItem}
          onRefineItem={handleRefineItem}
          onClose={() => setDrawerMode(null)}
        />
      )}

      {/* Heavenly Tribulation Breakthrough */}
      {screen === 'BREAKTHROUGH' && (
        <WorldBreakthroughModal
          profile={profile}
          onComplete={handleBreakthroughComplete}
          onCancel={() => setScreen('WORLD')}
        />
      )}
    </div>
  );
}
