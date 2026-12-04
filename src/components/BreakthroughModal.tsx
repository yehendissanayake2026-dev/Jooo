import { useState } from 'react';
import { REALM_TIERS } from '@/src/data/cultivation';
import { PlayerState } from '@/src/types/game';
import { soundEngine } from '@/src/utils/sound';

interface BreakthroughModalProps {
  player: PlayerState;
  onComplete: (result: {
    success: boolean;
    grade: PlayerState['foundationGrade'];
    beadSpent: number;
    hpLoss: number;
  }) => void;
  onCancel: () => void;
}

export function BreakthroughModal({ player, onComplete, onCancel }: BreakthroughModalProps) {
  const nextTier = REALM_TIERS[player.realmIndex + 1];
  const totalWaves = nextTier?.tribulationWaves || 3;

  const [wave, setWave] = useState(1);
  const [stability, setStability] = useState(80);
  const [resonance, setResonance] = useState(25);
  const [beadSpent, setBeadSpent] = useState(0);
  const [waveLog, setWaveLog] = useState<string[]>([
    `Dark tribulation clouds gather above your Dantian for ${nextTier?.name || 'the next realm'}.`,
  ]);
  const [finished, setFinished] = useState<'none' | 'success' | 'fail'>('none');

  if (!nextTier) return null;

  const defianceRank = player.daoInsights.dao_defiance || 0;

  const handleAction = (action: 'channel' | 'brace' | 'absorb') => {
    if (finished !== 'none') return;

    const lightningPressure = Math.max(12, 22 + wave * 5 - defianceRank * 2);
    let nextStability = stability;
    let nextResonance = resonance;
    let nextBeadSpent = beadSpent;
    let msg = '';

    if (action === 'channel') {
      soundEngine.playChime(587, 0.25);
      nextResonance = Math.min(100, resonance + 28);
      nextStability = Math.max(0, stability - lightningPressure);
      msg = `Wave ${wave}: You drive Qi through your meridians (+28 Resonance, -${lightningPressure} Stability).`;
    } else if (action === 'brace') {
      soundEngine.playStrike();
      const reduced = Math.max(4, Math.round(lightningPressure * 0.35));
      nextStability = Math.min(100, stability + 14 - reduced);
      nextResonance = Math.min(100, resonance + 12);
      msg = `Wave ${wave}: You anchor your spirit sea against the strike (+12 Resonance, Stability steadied).`;
    } else {
      if (player.beadCharge - beadSpent < 20) return;
      soundEngine.playThunder();
      nextBeadSpent += 20;
      nextResonance = Math.min(100, resonance + 38);
      nextStability = Math.min(100, stability + 8);
      msg = `Wave ${wave}: The Heaven-Defying Bead devours the lightning bolt (+38 Resonance, +8 Stability).`;
    }

    setStability(nextStability);
    setResonance(nextResonance);
    setBeadSpent(nextBeadSpent);
    setWaveLog((prev) => [msg, ...prev]);

    if (nextStability <= 0) {
      soundEngine.playThunder();
      setFinished('fail');
      return;
    }

    if (wave >= totalWaves) {
      if (nextResonance >= 65) {
        soundEngine.playBreakthrough();
        setFinished('success');
      } else {
        soundEngine.playThunder();
        setFinished('fail');
      }
      return;
    }

    setWave((w) => w + 1);
  };

  const computedGrade: PlayerState['foundationGrade'] =
    resonance >= 95 ? 'Dao' : resonance >= 80 ? 'Heaven' : resonance >= 65 ? 'Earth' : 'Mortal';

  return (
    <div className="mx-auto max-w-3xl rounded-xl border border-[#D4A853]/35 bg-[#121720] p-6 lg:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#D8D0BE]/12 pb-4">
        <div>
          <p className="text-xs text-[#D4A853]">Heavenly Tribulation · Wave {Math.min(wave, totalWaves)} of {totalWaves}</p>
          <h2
            className="mt-1 font-serif text-2xl font-semibold text-[#F3EFE6]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Ascension to {nextTier.name} ({nextTier.stage})
          </h2>
        </div>
        {finished === 'none' && (
          <button
            type="button"
            onClick={onCancel}
            className="text-xs font-medium text-[#9E978B] hover:text-[#E8E2D5]"
          >
            Withdraw Early
          </button>
        )}
      </div>

      {/* Tribulation Meters */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg bg-[#0B0E13] p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#B6B0A4]">Meridian Stability</span>
            <span className="font-mono text-[#2EB88A] tabular-nums">{stability} / 100</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#1C2330]">
            <div
              className={`h-full rounded-full transition-transform duration-200 ${
                stability < 30 ? 'bg-[#C94A4A]' : 'bg-[#2EB88A]'
              }`}
              style={{ width: `${stability}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-[#8E887C]">Must stay above 0 when the final wave settles.</p>
        </div>

        <div className="rounded-lg bg-[#0B0E13] p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#B6B0A4]">Dao Resonance</span>
            <span className="font-mono text-[#D4A853] tabular-nums">{resonance} / 100</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#1C2330]">
            <div
              className="h-full rounded-full bg-[#D4A853] transition-transform duration-200"
              style={{ width: `${resonance}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-[#8E887C]">
            Target 65+ to succeed · 80+ Heaven Grade · 95+ Dao Grade.
          </p>
        </div>
      </div>

      {/* Tribulation Log */}
      <div className="mt-5 max-h-40 space-y-2 overflow-y-auto rounded-lg bg-[#0B0E13] p-4 text-xs text-[#C7C1B5]">
        {waveLog.map((line, i) => (
          <p key={i} className={i === 0 ? 'text-[#F3EFE6]' : 'text-[#8E887C]'}>
            {line}
          </p>
        ))}
      </div>

      {/* Actions or Summary */}
      {finished === 'none' ? (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => handleAction('channel')}
            className="min-h-[44px] whitespace-nowrap rounded-lg bg-[#2EB88A] px-5 py-2.5 text-sm font-semibold text-[#08120E] transition-colors hover:bg-[#38CC9A]"
          >
            Channel Qi
          </button>
          <button
            type="button"
            onClick={() => handleAction('brace')}
            className="min-h-[44px] whitespace-nowrap rounded-lg bg-[#1C2432] px-5 py-2.5 text-sm font-medium text-[#E8E2D5] transition-colors hover:bg-[#253042]"
          >
            Brace Meridians
          </button>
          <button
            type="button"
            disabled={player.beadCharge - beadSpent < 20}
            onClick={() => handleAction('absorb')}
            className="min-h-[44px] whitespace-nowrap rounded-lg border border-[#D4A853]/50 bg-[#1B1810] px-5 py-2.5 text-sm font-medium text-[#EBD49E] transition-colors hover:bg-[#282214] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Bead Absorb (-20 Charge · {player.beadCharge - beadSpent} left)
          </button>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#D8D0BE]/12 pt-5">
          <div>
            <p className={`text-sm font-semibold ${finished === 'success' ? 'text-[#2EB88A]' : 'text-[#C94A4A]'}`}>
              {finished === 'success'
                ? `Breakthrough Succeeded · ${computedGrade} Foundation Forged`
                : 'Tribulation Overwhelmed Your Meridians'}
            </p>
            <p className="mt-1 text-xs text-[#9E978B]">
              {finished === 'success'
                ? `Lifespan increases by +${nextTier.lifespanGain} years and combat power surges.`
                : 'Your Qi scatters slightly; stabilize your Dantian and recover before trying again.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onComplete({
                success: finished === 'success',
                grade: finished === 'success' ? computedGrade : player.foundationGrade,
                beadSpent,
                hpLoss: finished === 'success' ? 0 : Math.round(player.maxHp * 0.25),
              })
            }
            className="min-h-[44px] whitespace-nowrap rounded-lg bg-[#D4A853] px-6 py-2.5 text-sm font-semibold text-[#110D06] hover:bg-[#E2B967]"
          >
            {finished === 'success' ? 'Ascend Realm' : 'Return to Chamber'}
          </button>
        </div>
      )}
    </div>
  );
}
