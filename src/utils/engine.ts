import { BAG_ITEMS, CULTIVATION_ARTS, DAO_INSIGHTS_CATALOG, ENEMY_TEMPLATES, REALM_TIERS } from '@/src/data/cultivation';
import { STORY_NODES } from '@/src/data/story';
import { CombatState, LogEntry, PlayerState, StoryChoice } from '@/src/types/game';

const SAVE_STORAGE_PREFIX = 'renegade_bead_save_v1_';

export function createInitialPlayerState(name = 'Su Xuan'): PlayerState {
  const tier = REALM_TIERS[0];
  return {
    protagonistName: name.trim() || 'Su Xuan',
    ageYears: 15,
    ageMonths: 2,
    maxLifespan: 75,
    realmIndex: 0,
    qi: 10,
    hp: tier.maxHp,
    maxHp: tier.maxHp,
    spirit: tier.maxSpirit,
    maxSpirit: tier.maxSpirit,
    attack: tier.attack,
    defense: tier.defense,
    beadCharge: 20,
    beadAwakened: false,
    spiritStones: 2,
    ruthlessDao: 0,
    compassionateDao: 0,
    karma: 0,
    foundationGrade: 'Mortal',
    learnedArts: ['palm_qi', 'mist_guard'],
    inventory: {
      spirit_stone: 2,
      vitality_pill: 1,
    },
    daoInsights: {
      dao_defiance: 0,
      dao_mist: 0,
      dao_life_death: 0,
    },
    flags: {},
    currentNodeId: 'prologue_rain',
    visitedNodes: ['prologue_rain'],
    chronicleLog: [
      {
        id: 'init_1',
        ageText: 'Age 15y 2m',
        text: 'Cold rain falls upon Stone-Creek Village. Your journey toward the Dao begins.',
        tone: 'narrative',
      },
    ],
    defeatedEnemies: 0,
  };
}

export function formatAge(years: number, months: number): string {
  return `Age ${years}y ${months}m`;
}

export function advancePlayerAge(state: PlayerState, addMonths: number): { ageYears: number; ageMonths: number } {
  const total = state.ageYears * 12 + state.ageMonths + addMonths;
  return {
    ageYears: Math.floor(total / 12),
    ageMonths: total % 12,
  };
}

export function getEffectiveStats(player: PlayerState) {
  const defianceBonus = 1 + (player.daoInsights.dao_defiance || 0) * 0.08;
  const lifeBonus = 1 + (player.daoInsights.dao_life_death || 0) * 0.12;
  const mistBonus = 1 + (player.daoInsights.dao_mist || 0) * 0.15;
  const gradeMult =
    player.foundationGrade === 'Dao'
      ? 1.25
      : player.foundationGrade === 'Heaven'
        ? 1.15
        : player.foundationGrade === 'Earth'
          ? 1.07
          : 1.0;

  return {
    attack: Math.round(player.attack * defianceBonus * gradeMult),
    defense: Math.round(player.defense * gradeMult),
    maxHp: Math.round(player.maxHp * lifeBonus),
    maxSpirit: Math.round(player.maxSpirit * gradeMult),
    qiGainMultiplier: mistBonus,
  };
}

export function appendLog(
  logs: LogEntry[],
  player: PlayerState,
  text: string,
  tone: LogEntry['tone'] = 'narrative'
): LogEntry[] {
  const entry: LogEntry = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ageText: formatAge(player.ageYears, player.ageMonths),
    text,
    tone,
  };
  return [entry, ...logs].slice(0, 40);
}

export function isChoiceAvailable(choice: StoryChoice, player: PlayerState): { ok: boolean; reason?: string } {
  const req = choice.requirement;
  if (!req) return { ok: true };
  if (req.minRealmIndex !== undefined && player.realmIndex < req.minRealmIndex) {
    const reqTier = REALM_TIERS[req.minRealmIndex];
    return { ok: false, reason: `Requires ${reqTier?.name || 'Higher Realm'}` };
  }
  if (req.minRuthless !== undefined && player.ruthlessDao < req.minRuthless) {
    return { ok: false, reason: `Requires Ruthless Intent ${req.minRuthless}` };
  }
  if (req.minCompassionate !== undefined && player.compassionateDao < req.minCompassionate) {
    return { ok: false, reason: `Requires Steadfast Heart ${req.minCompassionate}` };
  }
  if (req.minSpiritStones !== undefined && player.spiritStones < req.minSpiritStones) {
    return { ok: false, reason: `Requires ${req.minSpiritStones} Spirit Stones` };
  }
  if (req.flag && !player.flags[req.flag]) {
    return { ok: false, reason: 'Unmet story condition' };
  }
  return { ok: true };
}

export function applyChoiceEffects(player: PlayerState, choice: StoryChoice): PlayerState {
  const next = {
    ...player,
    inventory: { ...player.inventory },
    daoInsights: { ...player.daoInsights },
    flags: { ...player.flags },
    learnedArts: [...player.learnedArts],
    visitedNodes: [...player.visitedNodes],
    chronicleLog: [...player.chronicleLog],
  };

  const eff = choice.effects;
  if (eff) {
    const stats = getEffectiveStats(next);
    const tier = REALM_TIERS[next.realmIndex];
    if (eff.ageMonths) {
      const aged = advancePlayerAge(next, eff.ageMonths);
      next.ageYears = aged.ageYears;
      next.ageMonths = aged.ageMonths;
    }
    if (eff.qiDelta) {
      const gained = eff.qiDelta > 0 ? Math.round(eff.qiDelta * stats.qiGainMultiplier) : eff.qiDelta;
      next.qi = Math.min(tier.maxQi, Math.max(0, next.qi + gained));
    }
    if (eff.hpDelta) {
      next.hp = Math.min(stats.maxHp, Math.max(1, next.hp + eff.hpDelta));
    }
    if (eff.spiritStonesDelta) {
      next.spiritStones = Math.max(0, next.spiritStones + eff.spiritStonesDelta);
      next.inventory.spirit_stone = Math.max(0, (next.inventory.spirit_stone || 0) + eff.spiritStonesDelta);
    }
    if (eff.beadChargeDelta) {
      next.beadCharge = Math.min(100, Math.max(0, next.beadCharge + eff.beadChargeDelta));
      if (eff.beadChargeDelta > 0) next.beadAwakened = true;
    }
    if (eff.ruthlessDelta) next.ruthlessDao += eff.ruthlessDelta;
    if (eff.compassionateDelta) next.compassionateDao += eff.compassionateDelta;
    if (eff.karmaDelta) next.karma += eff.karmaDelta;
    if (eff.setFlag) {
      next.flags[eff.setFlag] = true;
      if (eff.setFlag === 'bead_found') next.beadAwakened = true;
    }
    if (eff.addArtId && CULTIVATION_ARTS[eff.addArtId] && !next.learnedArts.includes(eff.addArtId)) {
      next.learnedArts.push(eff.addArtId);
      next.chronicleLog = appendLog(
        next.chronicleLog,
        next,
        `Comprehended art: ${CULTIVATION_ARTS[eff.addArtId].name}.`,
        'gain'
      );
    }
    if (eff.addItem && BAG_ITEMS[eff.addItem.id]) {
      next.inventory[eff.addItem.id] = (next.inventory[eff.addItem.id] || 0) + eff.addItem.qty;
      if (eff.addItem.id === 'spirit_stone') {
        next.spiritStones += eff.addItem.qty;
      }
      next.chronicleLog = appendLog(
        next.chronicleLog,
        next,
        `Obtained ${eff.addItem.qty}x ${BAG_ITEMS[eff.addItem.id].name}.`,
        'gain'
      );
    }
    if (eff.daoInsightId) {
      const cat = DAO_INSIGHTS_CATALOG.find((d) => d.id === eff.daoInsightId);
      if (cat) {
        const cur = next.daoInsights[eff.daoInsightId] || 0;
        if (cur < cat.maxLevel) {
          next.daoInsights[eff.daoInsightId] = cur + 1;
          next.chronicleLog = appendLog(
            next.chronicleLog,
            next,
            `Dao Insight deepened: ${cat.name} (Rank ${cur + 1}).`,
            'breakthrough'
          );
        }
      }
    }
  }

  if (choice.nextNodeId && STORY_NODES[choice.nextNodeId]) {
    next.currentNodeId = choice.nextNodeId;
    if (!next.visitedNodes.includes(choice.nextNodeId)) {
      next.visitedNodes.push(choice.nextNodeId);
    }
    next.chronicleLog = appendLog(
      next.chronicleLog,
      next,
      `Entered ${STORY_NODES[choice.nextNodeId].chapterTitle}.`,
      'narrative'
    );
  }

  return next;
}

export function createCombatEncounter(enemyId: string, isTrialMatch = false): CombatState {
  const enemy = ENEMY_TEMPLATES[enemyId];
  return {
    enemy,
    enemyHp: enemy.maxHp,
    enemyShield: 0,
    playerShield: 0,
    turn: 1,
    nextMoveIndex: 0,
    isPlayerTurn: true,
    combatLog: [`${enemy.name} (${enemy.realmLabel}) blocks your path.`],
    outcome: 'active',
    isTrialMatch,
  };
}

export function saveGameToSlot(slot: number, state: PlayerState): void {
  try {
    localStorage.setItem(
      `${SAVE_STORAGE_PREFIX}${slot}`,
      JSON.stringify({
        savedAt: new Date().toISOString(),
        state,
      })
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadGameFromSlot(slot: number): { savedAt: string; state: PlayerState } | null {
  try {
    const raw = localStorage.getItem(`${SAVE_STORAGE_PREFIX}${slot}`);
    if (!raw) return null;
    return JSON.parse(raw) as { savedAt: string; state: PlayerState };
  } catch {
    return null;
  }
}
