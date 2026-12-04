import { useEffect } from 'react';
import { BAG_ITEMS, CULTIVATION_ARTS } from '@/src/data/cultivation';
import { CombatState, CultivationArt, PlayerState } from '@/src/types/game';
import { getEffectiveStats } from '@/src/utils/engine';
import { soundEngine } from '@/src/utils/sound';

interface CombatArenaProps {
  player: PlayerState;
  combat: CombatState;
  onUpdateCombat: (nextCombat: CombatState, nextPlayer: PlayerState) => void;
  onFinishCombat: (victory: boolean) => void;
}

export function CombatArena({ player, combat, onUpdateCombat, onFinishCombat }: CombatArenaProps) {
  const stats = getEffectiveStats(player);
  const nextEnemyMove = combat.enemy.moves[combat.nextMoveIndex % combat.enemy.moves.length];
  const expectedEnemyDamage = Math.max(
    4,
    Math.round(combat.enemy.attack * nextEnemyMove.multiplier - stats.defense * 0.45)
  );

  useEffect(() => {
    if (combat.outcome !== 'active' || combat.isPlayerTurn) return;

    const timer = window.setTimeout(() => {
      const move = combat.enemy.moves[combat.nextMoveIndex % combat.enemy.moves.length];
      let nextEnemyShield = combat.enemyShield;
      let nextEnemyHp = combat.enemyHp;
      let nextPlayerHp = player.hp;
      let nextPlayerShield = combat.playerShield;
      let logLine = '';

      if (move.effect === 'fortify') {
        const gainedShield = Math.round(combat.enemy.defense * 1.6 + 12);
        nextEnemyShield += gainedShield;
        const chip = Math.max(4, Math.round(combat.enemy.attack * move.multiplier - stats.defense * 0.5));
        const absorbed = Math.min(nextPlayerShield, chip);
        nextPlayerShield -= absorbed;
        const hpDmg = chip - absorbed;
        nextPlayerHp = Math.max(0, nextPlayerHp - hpDmg);
        logLine = `${combat.enemy.name} uses ${move.name}, gaining ${gainedShield} Guard and dealing ${hpDmg} damage.`;
      } else {
        const raw = Math.round(combat.enemy.attack * move.multiplier - stats.defense * 0.45);
        const dmg = Math.max(5, raw);
        const absorbed = Math.min(nextPlayerShield, dmg);
        nextPlayerShield -= absorbed;
        const hpDmg = dmg - absorbed;
        nextPlayerHp = Math.max(0, nextPlayerHp - hpDmg);
        if (move.effect === 'drain') {
          const heal = Math.round(hpDmg * 0.35);
          nextEnemyHp = Math.min(combat.enemy.maxHp, nextEnemyHp + heal);
          logLine = `${combat.enemy.name} casts ${move.name} for ${hpDmg} damage and siphons ${heal} HP.`;
        } else {
          logLine = `${combat.enemy.name} strikes with ${move.name} for ${hpDmg} damage${
            absorbed > 0 ? ` (${absorbed} blocked)` : ''
          }.`;
        }
      }

      soundEngine.playStrike();

      const updatedOutcome: CombatState['outcome'] = nextPlayerHp <= 0 ? 'defeat' : 'active';
      onUpdateCombat(
        {
          ...combat,
          enemyHp: nextEnemyHp,
          enemyShield: nextEnemyShield,
          playerShield: nextPlayerShield,
          turn: combat.turn + 1,
          nextMoveIndex: (combat.nextMoveIndex + 1) % combat.enemy.moves.length,
          isPlayerTurn: true,
          outcome: updatedOutcome,
          combatLog: [logLine, ...combat.combatLog].slice(0, 14),
        },
        {
          ...player,
          hp: nextPlayerHp,
          spirit: Math.min(stats.maxSpirit, player.spirit + 8),
        }
      );
    }, 550);

    return () => window.clearTimeout(timer);
  }, [combat, onUpdateCombat, player, stats.defense, stats.maxSpirit]);

  const handleCastArt = (art: CultivationArt) => {
    if (!combat.isPlayerTurn || combat.outcome !== 'active') return;
    if (player.spirit < art.spiritCost || player.beadCharge < art.beadCost) return;

    let nextEnemyHp = combat.enemyHp;
    let nextEnemyShield = combat.enemyShield;
    let nextPlayerShield = combat.playerShield;
    let nextPlayerHp = player.hp;
    let nextSpirit = player.spirit - art.spiritCost;
    const nextBead = player.beadCharge - art.beadCost;
    let line = '';

    if (art.kind === 'guard') {
      const guardGain = Math.round(stats.defense * 1.4 + 18);
      nextPlayerShield += guardGain;
      const minorHeal = Math.round(stats.maxHp * 0.08);
      nextPlayerHp = Math.min(stats.maxHp, nextPlayerHp + minorHeal);
      soundEngine.playChime(528, 0.22);
      line = `You form ${art.name}, gaining ${guardGain} Guard and recovering ${minorHeal} Vitality.`;
    } else {
      const effectiveEnemyDef = art.kind === 'pierce' ? combat.enemy.defense * 0.35 : combat.enemy.defense * 0.7;
      const raw = Math.round(stats.attack * art.powerMultiplier - effectiveEnemyDef);
      const dmg = Math.max(10, raw);

      let remainingDmg = dmg;
      if (art.kind === 'suppression' && nextEnemyShield > 0) {
        nextEnemyShield = 0;
        line = `You unleash ${art.name}, shattering the enemy’s guard and dealing ${dmg} crushing damage.`;
      } else {
        const blocked = Math.min(nextEnemyShield, remainingDmg);
        nextEnemyShield -= blocked;
        remainingDmg -= blocked;
        line = `You unleash ${art.name} for ${remainingDmg} damage${blocked > 0 ? ` (${blocked} blocked)` : ''}.`;
      }

      nextEnemyHp = Math.max(0, nextEnemyHp - remainingDmg);
      if (art.kind === 'soul') {
        const siphon = Math.round(remainingDmg * 0.28);
        nextPlayerHp = Math.min(stats.maxHp, nextPlayerHp + siphon);
        line += ` Absorbed ${siphon} Vitality.`;
      }
      if (art.spiritCost === 0) {
        nextSpirit = Math.min(stats.maxSpirit, nextSpirit + 10);
      }
      soundEngine.playStrike();
    }

    const victory = nextEnemyHp <= 0;
    if (victory) soundEngine.playBreakthrough();

    onUpdateCombat(
      {
        ...combat,
        enemyHp: nextEnemyHp,
        enemyShield: nextEnemyShield,
        playerShield: nextPlayerShield,
        isPlayerTurn: victory ? true : false,
        outcome: victory ? 'victory' : 'active',
        combatLog: [line, ...combat.combatLog].slice(0, 14),
      },
      {
        ...player,
        hp: nextPlayerHp,
        spirit: nextSpirit,
        beadCharge: nextBead,
      }
    );
  };

  const handleUsePill = () => {
    const qty = player.inventory.vitality_pill || 0;
    if (qty <= 0 || !combat.isPlayerTurn || combat.outcome !== 'active') return;
    const pill = BAG_ITEMS.vitality_pill;
    const nextHp = Math.min(stats.maxHp, player.hp + pill.healHp);
    const nextSpirit = Math.min(stats.maxSpirit, player.spirit + pill.healSpirit);
    soundEngine.playChime(660, 0.25);

    onUpdateCombat(
      {
        ...combat,
        isPlayerTurn: false,
        combatLog: [
          `You swallow a ${pill.name}, restoring ${pill.healHp} Vitality and ${pill.healSpirit} Spirit.`,
          ...combat.combatLog,
        ].slice(0, 14),
      },
      {
        ...player,
        hp: nextHp,
        spirit: nextSpirit,
        inventory: {
          ...player.inventory,
          vitality_pill: qty - 1,
        },
      }
    );
  };

  const learnedArtObjects = player.learnedArts
    .map((id) => CULTIVATION_ARTS[id])
    .filter((a): a is CultivationArt => Boolean(a));

  const enemyHpPct = Math.max(0, Math.round((combat.enemyHp / combat.enemy.maxHp) * 100));
  const playerHpPct = Math.max(0, Math.round((player.hp / stats.maxHp) * 100));
  const pillCount = player.inventory.vitality_pill || 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Enemy & Player Combatant Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-[#C94A4A]/35 bg-[#121720] p-6">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <p className="text-xs text-[#C94A4A]">Opponent · {combat.enemy.realmLabel}</p>
              <h2
                className="mt-1 font-serif text-xl font-semibold text-[#F3EFE6]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {combat.enemy.name}
              </h2>
            </div>
            <span className="font-mono text-xs text-[#E8E2D5] tabular-nums">
              Turn {combat.turn}
            </span>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#B6B0A4]">Vitality</span>
              <span className="font-mono text-[#E8E2D5] tabular-nums">
                {combat.enemyHp} / {combat.enemy.maxHp}
                {combat.enemyShield > 0 ? ` · Guard ${combat.enemyShield}` : ''}
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#0B0E13]">
              <div
                className="h-full rounded-full bg-[#C94A4A] transition-transform duration-200"
                style={{ width: `${enemyHpPct}%` }}
              />
            </div>
          </div>

          <p className="mt-4 text-xs text-[#D4A853]">
            Next Intent: {nextEnemyMove.name} (~{expectedEnemyDamage} dmg
            {nextEnemyMove.effect === 'fortify' ? ' + Guard' : nextEnemyMove.effect === 'drain' ? ' + Drain' : ''})
          </p>
        </div>

        <div className="rounded-xl border border-[#2EB88A]/30 bg-[#121720] p-6">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <p className="text-xs text-[#2EB88A]">Your Stance</p>
              <h2
                className="mt-1 font-serif text-xl font-semibold text-[#F3EFE6]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {player.protagonistName}
              </h2>
            </div>
            <span className="font-mono text-xs text-[#D4A853] tabular-nums">
              Bead Charge: {player.beadCharge}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#B6B0A4]">Vitality</span>
                <span className="font-mono text-[#E8E2D5] tabular-nums">
                  {player.hp} / {stats.maxHp}
                  {combat.playerShield > 0 ? ` · Guard ${combat.playerShield}` : ''}
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#0B0E13]">
                <div
                  className="h-full rounded-full bg-[#2EB88A] transition-transform duration-200"
                  style={{ width: `${playerHpPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#9E978B]">
              <span>Spirit Reserve: <strong className="font-mono text-[#E8E2D5] tabular-nums">{player.spirit}/{stats.maxSpirit}</strong></span>
              <span>Turn Status: <strong className="text-[#E8E2D5]">{combat.outcome !== 'active' ? (combat.outcome === 'victory' ? 'Victory' : 'Defeated') : combat.isPlayerTurn ? 'Your Move' : 'Opponent Acting'}</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* Combat Log */}
      <div className="rounded-xl border border-[#D8D0BE]/12 bg-[#121720] p-5">
        <div className="max-h-36 space-y-1.5 overflow-y-auto text-sm">
          {combat.combatLog.map((line, idx) => (
            <p key={idx} className={idx === 0 ? 'font-medium text-[#F3EFE6]' : 'text-[#8E887C]'}>
              {line}
            </p>
          ))}
        </div>
      </div>

      {/* Tactical Arts Bar or Outcome Footer */}
      {combat.outcome === 'active' ? (
        <div className="rounded-xl border border-[#D8D0BE]/12 bg-[#121720] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <h3 className="text-sm font-semibold text-[#F3EFE6]">Cultivation Arts</h3>
            <button
              type="button"
              disabled={!combat.isPlayerTurn || pillCount <= 0}
              onClick={handleUsePill}
              className="min-h-[38px] whitespace-nowrap rounded-lg border border-[#D4A853]/40 bg-[#1B1810] px-3.5 py-1.5 text-xs font-medium text-[#EBD49E] hover:bg-[#272215] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Use Crimson Marrow Pill ({pillCount})
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {learnedArtObjects.map((art) => {
              const canAfford = player.spirit >= art.spiritCost && player.beadCharge >= art.beadCost;
              return (
                <button
                  key={art.id}
                  type="button"
                  disabled={!combat.isPlayerTurn || !canAfford}
                  onClick={() => handleCastArt(art)}
                  className="flex flex-col justify-between rounded-lg border border-[#D8D0BE]/14 bg-[#0B0E13] p-4 text-left transition-colors hover:border-[#2EB88A]/60 hover:bg-[#141C24] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F3EFE6]">{art.name}</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#9C968A]">{art.description}</p>
                  </div>
                  <div className="mt-3 font-mono text-[11px] text-[#2EB88A] tabular-nums">
                    {art.spiritCost === 0 ? '0 Spirit (+10 gained)' : `${art.spiritCost} Spirit`}
                    {art.beadCost > 0 ? ` · ${art.beadCost} Bead` : ''}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#D8D0BE]/15 bg-[#121720] p-6">
          <div>
            <p className={`text-base font-semibold ${combat.outcome === 'victory' ? 'text-[#2EB88A]' : 'text-[#C94A4A]'}`}>
              {combat.outcome === 'victory'
                ? `Victory over ${combat.enemy.name}`
                : `Overwhelmed by ${combat.enemy.name}`}
            </p>
            <p className="mt-1 text-xs text-[#A39D91]">
              {combat.outcome === 'victory'
                ? `Claimed ${combat.enemy.spiritStonesReward} Spirit Stones and ${combat.enemy.qiEssenceReward} Qi Essence.`
                : 'The Heaven-Defying Bead preserves a thread of your lifeblood so your path continues.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onFinishCombat(combat.outcome === 'victory')}
            className="min-h-[44px] whitespace-nowrap rounded-lg bg-[#2EB88A] px-6 py-2.5 text-sm font-semibold text-[#08120E] hover:bg-[#38CC9A]"
          >
            Continue Chronicle
          </button>
        </div>
      )}
    </div>
  );
}
