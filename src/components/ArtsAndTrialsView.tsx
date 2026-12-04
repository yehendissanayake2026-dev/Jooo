import { CULTIVATION_ARTS, ENEMY_TEMPLATES, REALM_TIERS } from '@/src/data/cultivation';
import { PlayerState } from '@/src/types/game';

interface ArtsAndTrialsViewProps {
  player: PlayerState;
  onStartTrialCombat: (enemyId: string) => void;
}

const TRIAL_IDS = ['trial_puppet', 'trial_wraith', 'trial_shadow'];

export function ArtsAndTrialsView({ player, onStartTrialCombat }: ArtsAndTrialsViewProps) {
  const allArts = Object.values(CULTIVATION_ARTS);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Comprehended & Latent Cultivation Arts */}
      <div className="rounded-xl border border-[#D8D0BE]/12 bg-[#121720] p-6 lg:col-span-7">
        <h2
          className="font-serif text-xl font-semibold text-[#F3EFE6]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Scripture & Spirit Arts
        </h2>
        <p className="mt-1 text-xs text-[#9E978B]">
          Techniques unlocked through sect trials, ancient ruins, and Dao comprehension.
        </p>

        <div className="mt-5 space-y-3">
          {allArts.map((art) => {
            const learned = player.learnedArts.includes(art.id);
            const unlockTier = REALM_TIERS[art.unlockRealmIndex];
            return (
              <div
                key={art.id}
                className={`rounded-lg border p-4 ${
                  learned
                    ? 'border-[#2EB88A]/30 bg-[#0B0E13]'
                    : 'border-[#D8D0BE]/8 bg-[#0E121A] opacity-65'
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#F3EFE6]">{art.name}</span>
                  <span className="font-mono text-xs text-[#D4A853] tabular-nums">
                    {learned ? 'Learned' : `Unlocks via story (${unlockTier?.name || 'Higher Realm'})`}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A39D91]">{art.description}</p>
                <div className="mt-2.5 font-mono text-[11px] text-[#8E887C] tabular-nums">
                  Power: {Math.round(art.powerMultiplier * 100)}% · Spirit Cost: {art.spiritCost}
                  {art.beadCost > 0 ? ` · Bead Cost: ${art.beadCost}` : ''}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Trial Pagoda & Demon Hunting */}
      <div className="rounded-xl border border-[#D8D0BE]/12 bg-[#121720] p-6 lg:col-span-5">
        <h2
          className="font-serif text-xl font-semibold text-[#F3EFE6]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Trial Pagoda & Tempering
        </h2>
        <p className="mt-1 text-xs text-[#9E978B]">
          Enter optional sparring trials to refine combat instincts and earn Spirit Stones or Remnant Essence.
        </p>

        <div className="mt-5 space-y-3">
          {TRIAL_IDS.map((id) => {
            const enemy = ENEMY_TEMPLATES[id];
            if (!enemy) return null;
            return (
              <div
                key={id}
                className="rounded-lg border border-[#D8D0BE]/12 bg-[#0B0E13] p-4"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#F3EFE6]">{enemy.name}</span>
                  <span className="text-xs text-[#D4A853]">{enemy.realmLabel}</span>
                </div>
                <div className="mt-2 font-mono text-xs text-[#9C968A] tabular-nums">
                  Vitality {enemy.maxHp} · Attack {enemy.attack} · Reward +{enemy.spiritStonesReward} Stones
                </div>
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => onStartTrialCombat(id)}
                    className="min-h-[38px] whitespace-nowrap rounded-md bg-[#1C2432] px-4 py-1.5 text-xs font-semibold text-[#E8E2D5] transition-colors hover:bg-[#283448]"
                  >
                    Enter Trial
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
