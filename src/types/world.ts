export type ZoneId = 'central_valley' | 'hengyue_sect' | 'whispering_forest' | 'falling_ruins';

export type ScreenMode = 'TITLE' | 'WORLD' | 'BREAKTHROUGH';

export interface RealmTier {
  index: number;
  name: string;
  stage: string;
  maxQi: number;
  maxHp: number;
  maxSpirit: number;
  attack: number;
  defense: number;
  moveSpeed: number;
  lifespanGain: number;
  tribulationWaves: number;
}

export interface WorldItemDef {
  id: string;
  name: string;
  category: 'herb' | 'core' | 'stone' | 'pill' | 'relic';
  qiValue: number;
  healHp: number;
  healSpirit: number;
  sellPrice: number;
  buyPrice?: number;
  description: string;
}

export type MonsterKind = 'shadow_wolf' | 'azure_boar' | 'treant_guardian';
export type NpcRole = 'sect_elder' | 'sect_steward' | 'sect_rival' | 'merchant' | 'rogue_bandit' | 'rogue_leader';

export interface WorldMonsterState {
  uid: string;
  kind: MonsterKind;
  name: string;
  realmLabel: string;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  attack: number;
  rewardStones: number;
  rewardQi: number;
  dropItemId: string;
  respawnTimer: number; // 0 = alive
  aggro: boolean;
}

export interface WorldNpcState {
  id: string;
  name: string;
  title: string;
  role: NpcRole;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  attack: number;
  hostile: boolean;
  defeatedTimer: number; // >0 if knocked out/robbed recently
  lootStones: number;
  lootItemId: string;
  dialogue: string;
  canTrade?: boolean;
  canRob: boolean;
}

export interface WorldResourceNode {
  uid: string;
  kind: 'herb_jade' | 'herb_lotus' | 'spirit_vein' | 'ancient_chest';
  label: string;
  x: number;
  z: number;
  itemId: string;
  qty: number;
  stones: number;
  cooldown: number; // 0 = ready
}

export interface QuestObjective {
  id: string;
  title: string;
  description: string;
  giverNpcId: string;
  type: 'collect_item' | 'kill_monsters' | 'reach_realm' | 'rob_or_defeat_npc';
  targetId?: string;
  requiredCount: number;
  rewardStones: number;
  rewardQi: number;
  rewardItemId?: string;
  rewardArtId?: string;
}

export interface QuestProgress {
  activeQuestIds: string[];
  completedQuestIds: string[];
  killsTotal: number;
  killsByKind: Record<string, number>;
  robsCount: number;
  herbsGathered: number;
  defeatedRogueLeader: boolean;
}

export interface NearbyPrompt {
  kind: 'npc' | 'resource' | 'monster' | 'sect_altar';
  id: string;
  label: string;
  sublabel: string;
}

export interface WorldHudSnapshot {
  playerX: number;
  playerZ: number;
  zone: ZoneId;
  zoneLabel: string;
  isMeditating: boolean;
  nearbyPrompt: NearbyPrompt | null;
  targetMonster: {
    name: string;
    realmLabel: string;
    hp: number;
    maxHp: number;
  } | null;
  monsters: { uid: string; x: number; z: number; alive: boolean; kind: MonsterKind }[];
  npcs: { id: string; name: string; x: number; z: number; hostile: boolean; defeated: boolean }[];
  resources: { uid: string; x: number; z: number; ready: boolean; kind: string }[];
  artCooldowns: [number, number, number];
}

export interface PlayerWorldProfile {
  name: string;
  realmIndex: number;
  qi: number;
  hp: number;
  maxHp: number;
  spirit: number;
  maxSpirit: number;
  attack: number;
  defense: number;
  beadCharge: number;
  spiritStones: number;
  karma: number; // positive = righteous/sect standing, negative = notorious robber
  sectBounty: number;
  foundationGrade: 'Mortal' | 'Earth' | 'Heaven' | 'Dao';
  ageYears: number;
  maxLifespan: number;
  learnedArts: string[];
  inventory: Record<string, number>;
  quests: QuestProgress;
  eventsLog: string[];
}
