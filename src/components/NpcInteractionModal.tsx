import { WORLD_ITEMS, WORLD_QUESTS } from '@/src/data/worldData';
import { PlayerWorldProfile, QuestObjective, WorldNpcState } from '@/src/types/world';

interface NpcInteractionModalProps {
  npc: WorldNpcState;
  profile: PlayerWorldProfile;
  onCompleteQuest: (quest: QuestObjective) => void;
  onBuyItem: (itemId: string) => void;
  onSellItem: (itemId: string) => void;
  onPayBounty: () => void;
  onRobNpc: (npc: WorldNpcState) => void;
  onClose: () => void;
}

export function NpcInteractionModal({
  npc,
  profile,
  onCompleteQuest,
  onBuyItem,
  onSellItem,
  onPayBounty,
  onRobNpc,
  onClose,
}: NpcInteractionModalProps) {
  const giverQuests = WORLD_QUESTS.filter(
    (q) => q.giverNpcId === npc.id && profile.quests.activeQuestIds.includes(q.id)
  );

  const canTurnIn = (q: QuestObjective) => {
    if (q.type === 'collect_item' && q.targetId) {
      return (profile.inventory[q.targetId] || 0) >= q.requiredCount;
    }
    if (q.type === 'kill_monsters') {
      return profile.quests.killsTotal >= q.requiredCount;
    }
    if (q.type === 'rob_or_defeat_npc') {
      return profile.quests.robsCount >= 2 || profile.quests.defeatedRogueLeader;
    }
    return false;
  };

  const sellableItems = Object.entries(profile.inventory)
    .filter(([id, qty]) => qty > 0 && WORLD_ITEMS[id])
    .map(([id, qty]) => ({ ...WORLD_ITEMS[id], qty }));

  const shopItems = Object.values(WORLD_ITEMS).filter((item) => item.buyPrice !== undefined);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4"
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#D8D0BE]/18 bg-[#121720] p-6 text-[#E8E2D5]">
        <div className="flex items-start justify-between gap-4 border-b border-[#D8D0BE]/10 pb-4">
          <div>
            <p className="text-xs text-[#D4A853]">{npc.title}</p>
            <h2 className="mt-1 font-serif text-xl font-semibold text-[#F3EFE6]" style={{ fontFamily: 'var(--font-display)' }}>
              {npc.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] rounded-md px-3 text-xs font-medium text-[#9E978B] hover:bg-[#1C2432] hover:text-[#F3EFE6]"
          >
            Leave
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#CFC9BD]">“{npc.dialogue}”</p>

        {/* Sect Bounty Pardon */}
        {npc.role.startsWith('sect') && profile.sectBounty > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#C94A4A]/35 bg-[#1B1214] p-4">
            <div className="text-xs text-[#E7A6A6]">
              Your Sect Bounty is Level {profile.sectBounty}. Pay restitution to clear your name.
            </div>
            <button
              type="button"
              disabled={profile.spiritStones < profile.sectBounty * 45}
              onClick={onPayBounty}
              className="min-h-[36px] whitespace-nowrap rounded-md bg-[#D4A853] px-3.5 py-1.5 text-xs font-semibold text-[#110D06] disabled:opacity-45"
            >
              Clear Bounty ({profile.sectBounty * 45} Stones)
            </button>
          </div>
        )}

        {/* Quests from this NPC */}
        {giverQuests.length > 0 && (
          <div className="mt-5 space-y-3 border-t border-[#D8D0BE]/10 pt-4">
            <h3 className="text-xs font-semibold text-[#2EB88A]">Sect Decrees & Quests</h3>
            {giverQuests.map((q) => {
              const ready = canTurnIn(q);
              return (
                <div key={q.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#0B0E13] p-4">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-[#F3EFE6]">{q.title}</div>
                    <p className="mt-1 text-xs text-[#9E978B]">{q.description}</p>
                    <p className="mt-1.5 font-mono text-[11px] text-[#D4A853] tabular-nums">
                      Reward: +{q.rewardStones} Spirit Stones · +{q.rewardQi} Qi
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onCompleteQuest(q)}
                    className="min-h-[38px] shrink-0 whitespace-nowrap rounded-md bg-[#2EB88A] px-4 py-1.5 text-xs font-semibold text-[#08120E] disabled:cursor-not-allowed disabled:bg-[#1E2632] disabled:text-[#7E8591]"
                  >
                    {ready ? 'Claim Reward' : 'In Progress'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Trade Shop & Material Exchange */}
        {npc.canTrade && (
          <div className="mt-5 space-y-4 border-t border-[#D8D0BE]/10 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#D4A853]">Spirit Trade & Resource Exchange</h3>
              <span className="font-mono text-xs text-[#D4A853] tabular-nums">Your Stones: {profile.spiritStones}</span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {shopItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#0B0E13] p-3">
                  <div>
                    <div className="text-xs font-semibold text-[#F3EFE6]">{item.name}</div>
                    <div className="font-mono text-[11px] text-[#9E978B] tabular-nums">{item.buyPrice} Stones</div>
                  </div>
                  <button
                    type="button"
                    disabled={profile.spiritStones < (item.buyPrice || 999)}
                    onClick={() => onBuyItem(item.id)}
                    className="min-h-[34px] rounded bg-[#1C2432] px-3 text-xs font-medium text-[#E8E2D5] hover:bg-[#273245] disabled:opacity-40"
                  >
                    Buy
                  </button>
                </div>
              ))}
            </div>

            {sellableItems.length > 0 && (
              <div>
                <p className="mb-2 text-xs text-[#9E978B]">Sell Forest Herbs, Monster Cores & Loot:</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {sellableItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#0B0E13] p-2.5">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-[#E8E2D5]">
                          {item.name} (x{item.qty})
                        </div>
                        <div className="font-mono text-[11px] text-[#2EB88A] tabular-nums">+{item.sellPrice} Stones</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSellItem(item.id)}
                        className="min-h-[32px] shrink-0 rounded bg-[#2EB88A]/18 px-2.5 text-xs font-semibold text-[#42D3A2] hover:bg-[#2EB88A]/30"
                      >
                        Sell 1
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Rob / Ambush Option */}
        {npc.canRob && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#D8D0BE]/10 pt-4">
            <div className="text-xs text-[#A39D91]">
              Potential Loot: ~{npc.lootStones} Spirit Stones & {WORLD_ITEMS[npc.lootItemId]?.name}
              {npc.role.startsWith('sect') ? ' (Raises Sect Bounty!)' : ''}
            </div>
            <button
              type="button"
              onClick={() => onRobNpc(npc)}
              className="min-h-[40px] whitespace-nowrap rounded-lg bg-[#C94A4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#DA5858]"
            >
              Ambush & Rob
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
