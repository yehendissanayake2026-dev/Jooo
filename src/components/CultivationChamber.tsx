import { useState } from 'react';
import { BAG_ITEMS, DAO_INSIGHTS_CATALOG, REALM_TIERS, SCENE_BACKDROPS } from '@/src/data/cultivation';
import { PlayerState } from '@/src/types/game';
import { formatAge, getEffectiveStats } from '@/src/utils/engine';

interface CultivationChamberProps {
  player: PlayerState;
  onMeditate: (months: number) => void;
  onRestRecover: () => void;
  onRefineItem: (itemId: string) => void;
  onAttemptBreakthrough: () => void;
}

export function CultivationChamber({
  player,
  onMeditate,
  onRestRecover,
  onRefineItem,
  onAttemptBreakthrough,
}: CultivationChamberProps) {
  const [beadImageError, setBeadImageError] = useState(false);
  const currentTier = REALM_TIERS[player.realmIndex];
  const nextTier = REALM_TIERS[player.realmIndex + 1];
  const stats = getEffectiveStats(player);

  const qiPercent = Math.min(100, Math.round((player.qi / currentTier.maxQi) * 100));
  const readyForBreakthrough = player.qi >= currentTier.maxQi && Boolean(nextTier);

  const refinableItems = Object.entries(player.inventory)
    .filter(([id, qty]) => qty > 0 && BAG_ITEMS[id] && BAG_ITEMS[id].qiValue > 0)
    .map(([id, qty]) => ({ ...BAG_ITEMS[id], quantity: qty }));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Dantian & Heaven-Defying Bead Altar */}
      <div className="rounded-xl border border-[#D8D0BE]/12 bg-[#121720] p-6 lg:col-span-7">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#D8D0BE]/10 pb-4">
          <div>
            <h2
              className="font-serif text-xl font-semibold text-[#F3EFE6]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Dantian & Mist Space Chamber
            </h2>
            <p className="mt-1 text-xs text-[#9E978B]">
              {currentTier.name} · {currentTier.stage} · Foundation Grade: {player.foundationGrade}
            </p>
          </div>
          <div className="font-mono text-xs text-[#D4A853] tabular-nums">
            {formatAge(player.ageYears, player.ageMonths)} / Lifespan {player.maxLifespan}y
          </div>
        </div>

        {/* Bead Focal Visual + Progress */}
        <div className="mt-6 grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
          <div className="relative flex items-center justify-center sm:col-span-5">
            <div className="relative h-48 w-48 overflow-hidden rounded-full border border-[#2EB88A]/30 bg-[#0B0E13]">
              {!beadImageError ? (
                <img
                  src={SCENE_BACKDROPS.renegade_bead.src}
                  alt={SCENE_BACKDROPS.renegade_bead.alt}
                  referrerPolicy="no-referrer"
                  onError={() => setBeadImageError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#162724] to-[#0B0E13]" />
              )}
              <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-[#D4A853]/25" />
            </div>
          </div>

          <div className="space-y-4 sm:col-span-7">
            <p className="text-sm leading-relaxed text-[#B6B0A4]">{currentTier.description}</p>

            {/* Spirit Qi Meter */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#D8D0BE]">Dantian Qi Condensation</span>
                <span className="font-mono text-[#2EB88A] tabular-nums">
                  {player.qi} / {currentTier.maxQi} ({qiPercent}%)
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#0B0E13]">
                <div
                  className="h-full rounded-full bg-[#2EB88A] transition-transform duration-200"
                  style={{ width: `${qiPercent}%` }}
                />
              </div>
            </div>

            {/* Bead Resonance Meter */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#D8D0BE]">Heaven-Defying Bead Charge</span>
                <span className="font-mono text-[#D4A853] tabular-nums">{player.beadCharge} / 100</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#0B0E13]">
                <div
                  className="h-full rounded-full bg-[#D4A853] transition-transform duration-200"
                  style={{ width: `${player.beadCharge}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
              <div className="rounded-lg bg-[#0B0E13] px-3 py-2">
                <span className="text-[#8E887C]">Vitality</span>
                <div className="mt-0.5 font-mono text-sm text-[#E8E2D5] tabular-nums">
                  {player.hp} / {stats.maxHp}
                </div>
              </div>
              <div className="rounded-lg bg-[#0B0E13] px-3 py-2">
                <span className="text-[#8E887C]">Spirit Reserve</span>
                <div className="mt-0.5 font-mono text-sm text-[#E8E2D5] tabular-nums">
                  {player.spirit} / {stats.maxSpirit}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#D8D0BE]/10 pt-5">
          <button
            type="button"
            onClick={() => onMeditate(3)}
            className="min-h-[42px] whitespace-nowrap rounded-lg bg-[#1C2432] px-4 py-2 text-sm font-medium text-[#E8E2D5] transition-colors hover:bg-[#253042] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2EB88A]"
          >
            Meditate (3 Months)
          </button>
          <button
            type="button"
            onClick={() => onMeditate(12)}
            className="min-h-[42px] whitespace-nowrap rounded-lg bg-[#1C2432] px-4 py-2 text-sm font-medium text-[#E8E2D5] transition-colors hover:bg-[#253042] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2EB88A]"
          >
            Secluded Retreat (1 Year)
          </button>
          <button
            type="button"
            onClick={onRestRecover}
            className="min-h-[42px] whitespace-nowrap rounded-lg border border-[#D8D0BE]/16 px-4 py-2 text-sm font-medium text-[#D2CCC0] transition-colors hover:bg-[#19202C]"
          >
            Stabilize Meridians
          </button>

          {readyForBreakthrough && nextTier && (
            <button
              type="button"
              onClick={onAttemptBreakthrough}
              className="min-h-[42px] whitespace-nowrap rounded-lg bg-[#D4A853] px-5 py-2 text-sm font-semibold text-[#110D06] transition-colors hover:bg-[#E2B967] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A853]"
            >
              Attempt Breakthrough to {nextTier.name}
            </button>
          )}
        </div>
      </div>

      {/* Right: Bead Refinement & Dao Insights */}
      <div className="space-y-6 lg:col-span-5">
        <div className="rounded-xl border border-[#D8D0BE]/12 bg-[#121720] p-6">
          <h3
            className="font-serif text-lg font-semibold text-[#F3EFE6]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Bead Mist Refinement
          </h3>
          <p className="mt-1 text-xs text-[#9E978B]">
            Purify Spirit Stones, Dew, or Fallen Essence inside the Bead for impurity-free Qi.
          </p>

          {refinableItems.length === 0 ? (
            <p className="mt-4 rounded-lg bg-[#0B0E13] p-4 text-xs text-[#8E887C]">
              No refinable stones or essences remaining. Gather resources through story choices or the Trial Pagoda.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {refinableItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#D8D0BE]/10 bg-[#0B0E13] px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-[#E8E2D5]">
                      {item.name}
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-[#9C968A] tabular-nums">
                      Owned: {item.quantity} · +{Math.round(item.qiValue * stats.qiGainMultiplier)} Qi
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRefineItem(item.id)}
                    className="min-h-[38px] shrink-0 whitespace-nowrap rounded-md bg-[#2EB88A]/15 px-3.5 py-1.5 text-xs font-semibold text-[#42D3A2] transition-colors hover:bg-[#2EB88A]/25"
                  >
                    Refine 1
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#D8D0BE]/12 bg-[#121720] p-6">
          <h3
            className="font-serif text-lg font-semibold text-[#F3EFE6]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Comprehended Dao & Temperament
          </h3>
          <div className="mt-3 flex items-center justify-between text-xs text-[#A9A295]">
            <span>Ruthless Intent: <strong className="font-mono text-[#E8E2D5] tabular-nums">{player.ruthlessDao}</strong></span>
            <span>Steadfast Heart: <strong className="font-mono text-[#E8E2D5] tabular-nums">{player.compassionateDao}</strong></span>
            <span>Karma: <strong className="font-mono text-[#E8E2D5] tabular-nums">{player.karma}</strong></span>
          </div>

          <div className="mt-4 space-y-3">
            {DAO_INSIGHTS_CATALOG.map((insight) => {
              const rank = player.daoInsights[insight.id] || 0;
              return (
                <div key={insight.id} className="border-t border-[#D8D0BE]/10 pt-3 first:border-t-0 first:pt-0">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#E8E2D5]">{insight.name}</span>
                    <span className="font-mono text-xs text-[#D4A853] tabular-nums">
                      Rank {rank} / {insight.maxLevel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#9C968A]">{insight.effectText}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
