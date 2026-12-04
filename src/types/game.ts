export type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'COMBAT' | 'BREAKTHROUGH' | 'ENDING';

export type WorkspaceTab = 'chronicle' | 'cultivation' | 'arts' | 'bag';

export type SceneBackdropKey =
  | 'title_cliff'
  | 'hengyue_sect'
  | 'abyssal_ruins'
  | 'mortal_snow'
  | 'renegade_bead';

export interface RealmTier {
  index: number;
  name: string;
  stage: string;
  maxQi: number;
  maxHp: number;
  maxSpirit: number;
  attack: number;
  defense: number;
  lifespanGain: number;
  tribulationWaves: number;
  description: string;
}

export interface CultivationArt {
  id: string;
  name: string;
  kind: 'strike' | 'pierce' | 'suppression' | 'soul' | 'guard';
  spiritCost: number;
  beadCost: number;
  powerMultiplier: number;
  description: string;
  unlockRealmIndex: number;
}

export interface BagItem {
  id: string;
  name: string;
  category: 'pill' | 'stone' | 'relic' | 'material';
  quantity: number;
  qiValue: number;
  healHp: number;
  healSpirit: number;
  description: string;
}

export interface DaoInsight {
  id: string;
  name: string;
  domain: string;
  level: number;
  maxLevel: number;
  effectText: string;
}

export interface EnemyTemplate {
  id: string;
  name: string;
  realmLabel: string;
  maxHp: number;
  attack: number;
  defense: number;
  spiritStonesReward: number;
  qiEssenceReward: number;
  lootItemId?: string;
  moves: {
    name: string;
    multiplier: number;
    effect: 'damage' | 'heavy' | 'drain' | 'fortify';
  }[];
  victoryNextNodeId?: string;
  defeatNextNodeId?: string;
}

export interface StoryChoice {
  id: string;
  label: string;
  requirement?: {
    minRealmIndex?: number;
    minRuthless?: number;
    minCompassionate?: number;
    minSpiritStones?: number;
    flag?: string;
  };
  effects?: {
    qiDelta?: number;
    hpDelta?: number;
    spiritStonesDelta?: number;
    beadChargeDelta?: number;
    ruthlessDelta?: number;
    compassionateDelta?: number;
    karmaDelta?: number;
    ageMonths?: number;
    addArtId?: string;
    addItem?: { id: string; qty: number };
    daoInsightId?: string;
    setFlag?: string;
  };
  nextNodeId?: string;
  startCombatId?: string;
  triggerEndingId?: string;
}

export interface StoryNode {
  id: string;
  act: string;
  chapterTitle: string;
  location: string;
  backdrop: SceneBackdropKey;
  paragraphs: string[];
  choices: StoryChoice[];
}

export interface EndingSummary {
  id: string;
  title: string;
  epithet: string;
  backdrop: SceneBackdropKey;
  prose: string[];
}

export interface LogEntry {
  id: string;
  ageText: string;
  text: string;
  tone: 'narrative' | 'gain' | 'warning' | 'breakthrough';
}

export interface PlayerState {
  protagonistName: string;
  ageYears: number;
  ageMonths: number;
  maxLifespan: number;
  realmIndex: number;
  qi: number;
  hp: number;
  maxHp: number;
  spirit: number;
  maxSpirit: number;
  attack: number;
  defense: number;
  beadCharge: number; // 0-100
  beadAwakened: boolean;
  spiritStones: number;
  ruthlessDao: number;
  compassionateDao: number;
  karma: number;
  foundationGrade: 'Mortal' | 'Earth' | 'Heaven' | 'Dao';
  learnedArts: string[];
  inventory: Record<string, number>;
  daoInsights: Record<string, number>;
  flags: Record<string, boolean>;
  currentNodeId: string;
  visitedNodes: string[];
  chronicleLog: LogEntry[];
  defeatedEnemies: number;
}

export interface CombatState {
  enemy: EnemyTemplate;
  enemyHp: number;
  enemyShield: number;
  playerShield: number;
  turn: number;
  nextMoveIndex: number;
  isPlayerTurn: boolean;
  combatLog: string[];
  outcome: 'active' | 'victory' | 'defeat';
  isTrialMatch: boolean;
}
