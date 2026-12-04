import { useState } from 'react';
import { WORLD_REALMS } from '@/src/data/worldData';
import { PlayerWorldProfile } from '@/src/types/world';
import { soundEngine } from '@/src/utils/sound';

interface WorldBreakthroughModalProps {
  profile: PlayerWorldProfile;
  onComplete: (result: {
    success: boolean;
    grade: PlayerWorldProfile['foundationGrade'];
    beadSpent: number;
    hpLoss: number;
  }) => void;
  onCancel: () => void;
}

export function WorldBreakthroughModal({ profile, onComplete, onCancel }: WorldBreakthroughModalProps) {
  const nextTier = WORLD_REALMS[profile.realmIndex + 1];
  const totalWaves = nextTier?.tribulationWaves || 3;

  const [wave, setWave] = useState(1);
  const [stability, setStability] = useState(82);
  const [resonance, setResonance] = useState(25);
  const [beadSpent, setBeadSpent] = useState(0);
  const [log, setLog] = useState<string[]>([
    `Dark lightning gathers above your Dantian as you attempt ${nextTier?.name || 'ascension'}.`,
  ]);
  const [finished, setFinished] = useState<'none' | 'success' | 'fail'>('none');

  if (!nextTier) return null;

  const handleAction = (action: 'channel' | 'brace' | 'absorb') => {
    if (finished !== 'none') return;

    const lightning = 18 + wave * 5;
    let nextStability = stability;
    let nextResonance = resonance;
    let nextBead = beadSpent;
    let line = '';

    if (action === 'channel') {
      soundEngine.playChime(587, 0.22);
      nextResonance = Math.min(100, resonance + 28);
      nextStability = Math.max(0, stability - lightning);
      line = `Wave ${wave}: Channeled Qi violently (+28 Resonance, -${lightning} Stability).`;
    } else if (action === 'brace') {
      soundEngine.playStrike();
      nextStability = Math.min(100, stability + 10 - Math.round(lightning * 0.35));
      nextResonance = Math.min(100, resonance + 13);
      line = `Wave ${wave}: Anchored meridians against thunder (+13 Resonance, Stability steadied).`;
    } else {
      if (profile.beadCharge - beadSpent < 20) return;
      soundEngine.playThunder();
      nextBead += 20;
      nextResonance = Math.min(100, resonance + 38);
      nextStability = Math.min(100, stability + 8);
      line = `Wave ${wave}: Heaven-Defying Bead absorbed the lightning bolt (+38 Resonance, +8 Stability).`;
    }

    setStability(nextStability);
    setResonance(nextResonance);
    setBeadSpent(nextBead);
    setLog((prev) => [line, ...prev]);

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

  const grade: PlayerWorldProfile['foundationGrade'] =
    resonance >= 95 ? 'Dao' : resonance >= 80 ? 'Heaven' : resonance >= 65 ? 'Earth' : 'Mortal';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl rounded-xl border border-[#D4A853]/40 bg-[#121720] p-6 text-[#E8E2D5] lg:p-8">
        <div className="flex items-baseline justify-between border-b border-[#D8D0BE]/12 pb-4">
          <div>
            <p className="text-xs text-[#D4A853]">
              Heavenly Tribulation · Wave {Math.min(wave, totalWaves)} of {totalWaves}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#F3EFE6]" style={{ fontFamily: 'var(--font-display)' }}>
              Breakthrough to {nextTier.name} ({nextTier.stage})
            </h2>
          </div>
          {finished === 'none' && (
            <button type="button" onClick={onCancel} className="text-xs text-[#9E978B] hover:text-[#F3EFE6]">
              Withdraw
            </button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-[#0B0E13] p-4">
            <div className="flex justify-between text-xs">
              <span className="text-[#A9A295]">Meridian Stability</span>
              <span className="font-mono text-[#2EB88A] tabular-nums">{stability} / 100</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#1C2330]">
              <div
                className={`h-full ${stability < 30 ? 'bg-[#C94A4A]' : 'bg-[#2EB88A]'}`}
                style={{ width: `${stability}%` }}
              />
            </div>
          </div>

          <div className="rounded-lg bg-[#0B0E13] p-4">
            <div className="flex justify-between text-xs">
              <span className="text-[#A9A295]">Dao Resonance</span>
              <span className="font-mono text-[#D4A853] tabular-nums">{resonance} / 100</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#1C2330]">
              <div className="h-full bg-[#D4A853]" style={{ width: `${resonance}%` }} />
            </div>
          </div>
        </div>

        <div className="mt-4 max-h-36 space-y-1.5 overflow-y-auto rounded-lg bg-[#0B0E13] p-4 text-xs">
          {log.map((l, idx) => (
            <p key={idx} className={idx === 0 ? 'text-[#F3EFE6]' : 'text-[#8E887C]'}>
              {l}
            </p>
          ))}
        </div>

        {finished === 'none' ? (
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handleAction('channel')}
              className="min-h-[42px] rounded-lg bg-[#2EB88A] px-5 text-xs font-semibold text-[#08120E] hover:bg-[#38CC9A]"
            >
              Channel Qi
            </button>
            <button
              type="button"
              onClick={() => handleAction('brace')}
              className="min-h-[42px] rounded-lg bg-[#1C2432] px-5 text-xs font-medium text-[#E8E2D5] hover:bg-[#253042]"
            >
              Brace Meridians
            </button>
            <button
              type="button"
              disabled={profile.beadCharge - beadSpent < 20}
              onClick={() => handleAction('absorb')}
              className="min-h-[42px] rounded-lg border border-[#D4A853]/45 bg-[#1B1810] px-4 text-xs font-medium text-[#EBD49E] disabled:opacity-40"
            >
              Bead Absorb (-20 Charge)
            </button>
          </div>
        ) : (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#D8D0BE]/10 pt-4">
            <p className={`text-sm font-semibold ${finished === 'success' ? 'text-[#2EB88A]' : 'text-[#C94A4A]'}`}>
              {finished === 'success'
                ? `Breakthrough Succeeded · ${grade} Foundation`
                : 'Tribulation Overwhelmed Your Meridians'}
            </p>
            <button
              type="button"
              onClick={() =>
                onComplete({
                  success: finished === 'success',
                  grade: finished === 'success' ? grade : profile.foundationGrade,
                  beadSpent,
                  hpLoss: finished === 'success' ? 0 : Math.round(profile.maxHp * 0.25),
                })
              }
              className="min-h-[42px] rounded-lg bg-[#D4A853] px-5 text-xs font-semibold text-[#110D06]"
            >
              {finished === 'success' ? 'Ascend Realm' : 'Return to World'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
