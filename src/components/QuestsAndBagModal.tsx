import { WORLD_ITEMS, WORLD_QUESTS, WORLD_REALMS } from '@/src/data/worldData';
import { PlayerWorldProfile } from '@/src/types/world';

interface QuestsAndBagModalProps {
  mode: 'quests' | 'bag';
  profile: PlayerWorldProfile;
  onUseItem: (itemId: string) => void;
  onRefineItem: (itemId: string) => void;
  onClose: () => void;
}

export function QuestsAndBagModal({
  mode,
  profile,
  onUseItem,
  onRefineItem,
  onClose,
}: QuestsAndBagModalProps) {
  const tier = WORLD_REALMS[profile.realmIndex];
  const items = Object.entries(profile.inventory)
    .filter(([id, qty]) => qty > 0 && WORLD_ITEMS[id])
    .map(([id, qty]) => ({ ...WORLD_ITEMS[id], qty }));

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4"
    >
      <div className="max-h-[86vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#D8D0BE]/18 bg-[#121720] p-6 text-[#E8E2D5]">
        <div className="flex items-center justify-between border-b border-[#D8D0BE]/10 pb-4">
          <h2 className="font-serif text-xl font-semibold text-[#F3EFE6]" style={{ fontFamily: 'var(--font-display)' }}>
            {mode === 'quests' ? 'Sect Decrees & World Quests' : 'Storage Pouch & Bead Refinement'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] rounded-md px-3 text-xs font-medium text-[#9E978B] hover:bg-[#1C2432] hover:text-[#F3EFE6]"
          >
            Close
          </button>
        </div>

        {mode === 'quests' ? (
          <div className="mt-5 space-y-4">
            {WORLD_QUESTS.map((q) => {
              const completed = profile.quests.completedQuestIds.includes(q.id);
              const active = profile.quests.activeQuestIds.includes(q.id);
              let progressLabel = 'Pending';
              if (completed) progressLabel = 'Completed';
              else if (q.type === 'collect_item' && q.targetId) {
                const have = profile.inventory[q.targetId] || 0;
                progressLabel = `${Math.min(have, q.requiredCount)} / ${q.requiredCount}`;
              } else if (q.type === 'kill_monsters') {
                progressLabel = `${Math.min(profile.quests.killsTotal, q.requiredCount)} / ${q.requiredCount}`;
              } else if (q.type === 'rob_or_defeat_npc') {
                progressLabel = `${Math.min(profile.quests.robsCount, 2)} / 2 robbed or Leader defeated`;
              }

              return (
                <div
                  key={q.id}
                  className={`rounded-lg border p-4 ${
                    completed
                      ? 'border-[#2EB88A]/30 bg-[#0B0E13] opacity-70'
                      : active
                        ? 'border-[#D4A853]/35 bg-[#0B0E13]'
                        : 'border-[#D8D0BE]/10 bg-[#0B0E13]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#F3EFE6]">{q.title}</h3>
                    <span className="font-mono text-xs text-[#2EB88A] tabular-nums">{progressLabel}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A39D91]">{q.description}</p>
                  <p className="mt-2 font-mono text-[11px] text-[#D4A853] tabular-nums">
                    Reward: +{q.rewardStones} Spirit Stones · +{q.rewardQi} Qi
                  </p>
                </div>
              );
            })}

            <div className="border-t border-[#D8D0BE]/10 pt-4">
              <h3 className="text-xs font-semibold text-[#9E978B]">Controls Reference</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A39D91]">
                WASD / Arrows: Move · Shift: Spirit Dash · Space: Leap · Mouse Drag or Q/E: Orbit Camera · 1/2/3:
                Cast Arts · F: Gather / Speak / Rob · M: Meditate · H: Hide/Show Dock
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#0B0E13] p-4 text-xs">
              <span>
                Dantian Qi: <strong className="font-mono text-[#2EB88A] tabular-nums">{profile.qi} / {tier.maxQi}</strong>
              </span>
              <span>
                Spirit Stones: <strong className="font-mono text-[#D4A853] tabular-nums">{profile.spiritStones}</strong>
              </span>
              <span>
                Karma Standing: <strong className="font-mono text-[#E8E2D5] tabular-nums">{profile.karma}</strong>
              </span>
            </div>

            {items.length === 0 ? (
              <p className="rounded-lg bg-[#0B0E13] p-6 text-sm text-[#8E887C]">
                Your pouch is empty. Gather Spirit Herbs in the Whispering Forest, kill monsters for cores, or rob
                rivals in the Ruins!
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {items.map((item) => (
                  <div key={item.id} className="flex flex-col justify-between rounded-lg border border-[#D8D0BE]/10 bg-[#0B0E13] p-4">
                    <div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-sm font-semibold text-[#F3EFE6]">{item.name}</span>
                        <span className="font-mono text-xs text-[#2EB88A] tabular-nums">x{item.qty}</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#9E978B]">{item.description}</p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2 pt-2">
                      {(item.healHp > 0 || item.healSpirit > 0) && (
                        <button
                          type="button"
                          onClick={() => onUseItem(item.id)}
                          className="min-h-[34px] rounded bg-[#1C2432] px-3 text-xs font-medium text-[#E8E2D5] hover:bg-[#273245]"
                        >
                          Consume (+{item.healHp} HP)
                        </button>
                      )}
                      {item.qiValue > 0 && (
                        <button
                          type="button"
                          onClick={() => onRefineItem(item.id)}
                          className="min-h-[34px] rounded bg-[#2EB88A]/18 px-3 text-xs font-semibold text-[#42D3A2] hover:bg-[#2EB88A]/30"
                        >
                          Refine in Bead (+{item.qiValue} Qi)
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
