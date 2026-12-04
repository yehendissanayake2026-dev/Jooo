import { BAG_ITEMS } from '@/src/data/cultivation';
import { PlayerState } from '@/src/types/game';
import { getEffectiveStats } from '@/src/utils/engine';

interface InventoryViewProps {
  player: PlayerState;
  onUseItem: (itemId: string) => void;
  onRefineItem: (itemId: string) => void;
}

export function InventoryView({ player, onUseItem, onRefineItem }: InventoryViewProps) {
  const stats = getEffectiveStats(player);

  const items = Object.entries(player.inventory)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => {
      const def = BAG_ITEMS[id];
      return def ? { ...def, quantity: qty } : null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  return (
    <div className="rounded-xl border border-[#D8D0BE]/12 bg-[#121720] p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#D8D0BE]/10 pb-4">
        <div>
          <h2
            className="font-serif text-xl font-semibold text-[#F3EFE6]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Storage Pouch & Relics
          </h2>
          <p className="mt-1 text-xs text-[#9E978B]">
            Consume healing pills on the road or refine spiritual materials inside the Heaven-Defying Bead.
          </p>
        </div>
        <div className="font-mono text-xs text-[#D4A853] tabular-nums">
          Spirit Stones: {player.spiritStones}
        </div>
      </div>

      {items.length === 0 ? (
        <p className="mt-6 rounded-lg bg-[#0B0E13] p-6 text-sm text-[#8E887C]">
          Your storage pouch is empty. Complete story chapters or Trial Pagoda battles to gather pills and relics.
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-lg border border-[#D8D0BE]/12 bg-[#0B0E13] p-5"
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#F3EFE6]">{item.name}</h3>
                  <span className="font-mono text-xs text-[#2EB88A] tabular-nums">x{item.quantity}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#A39D91]">{item.description}</p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#D8D0BE]/10 pt-3">
                {(item.healHp > 0 || item.healSpirit > 0) && (
                  <button
                    type="button"
                    onClick={() => onUseItem(item.id)}
                    className="min-h-[36px] whitespace-nowrap rounded-md bg-[#1C2432] px-3 py-1.5 text-xs font-medium text-[#E8E2D5] hover:bg-[#273245]"
                  >
                    Consume (+{item.healHp} HP / +{item.healSpirit} Spirit)
                  </button>
                )}
                {item.qiValue > 0 && (
                  <button
                    type="button"
                    onClick={() => onRefineItem(item.id)}
                    className="min-h-[36px] whitespace-nowrap rounded-md bg-[#2EB88A]/15 px-3 py-1.5 text-xs font-semibold text-[#42D3A2] hover:bg-[#2EB88A]/25"
                  >
                    Refine (+{Math.round(item.qiValue * stats.qiGainMultiplier)} Qi)
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
