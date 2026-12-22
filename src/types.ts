export type CardId =
  | 'boost_10'
  | 'boost_25'
  | 'vent_15'
  | 'overclock_x2'
  | 'reverse'
  | 'peek_wire'
  | 'false_gauge'
  | 'counter_gaslight'
  | 'mirror'
  | 'siphon'
  | 'scramble'
  | 'overload';

export type CardCategory = 'power' | 'math' | 'intel' | 'sabotage';

export interface CardDef {
  id: CardId;
  name: string;
  shortTag: string;
  category: CardCategory;
  description: string;
  /** Rough heat impact hint for UI badge, e.g. "+25%", "×2", "REV" */
  badge: string;
  /** Copies in standard deck */
  copies: number;
}

export interface CardInstance {
  uid: string;
  id: CardId;
}

export type RelicId =
  | 'lead_apron'
  | 'dirty_geiger'
  | 'grudge_amp'
  | 'tungsten_core'
  | 'static_mask'
  | 'chain_reaction'
  | 'blood_pact'
  | 'paranoid_mirror'
  | 'last_laugh'
  | 'overclock_coil';

export interface RelicDef {
  id: RelicId;
  name: string;
  tag: string;
  description: string;
}

export type BluffType = 'none' | 'safe' | 'critical' | 'accuse';

export type TellState = 'calm' | 'nervous' | 'bluffing' | 'furious' | 'smirking' | 'fried';

export type AiArchetype = 'vex' | 'kora' | 'mort';

export interface GrudgeEvent {
  floor: number;
  turn: number;
  actorId: string;
  targetId: string;
  kind: 'lied_safe' | 'lied_critical' | 'sabotaged' | 'false_accuse' | 'reversed_into_boom';
  note: string;
}

export interface Seat {
  id: string; // 'player' | 'vex' | 'kora' | 'mort'
  name: string;
  title: string;
  isPlayer: boolean;
  archetype?: AiArchetype;
  alive: boolean;
  hp: number;
  maxHp: number;
  hand: CardInstance[];
  /** 0..100 how much this AI hates/distrusts the player */
  grudge: number;
  /** 0..100 how much this AI trusts the player's bluffs */
  trust: number;
  /** Visual tell shown in portrait */
  tell: TellState;
  /** Latest spoken line in speech bubble */
  speech: string;
  /** Counter-gaslight shield active for 1 turn */
  gaslightGuard: boolean;
  /** Whether this AI knows a narrowed threshold window */
  intelMin: number;
  intelMax: number;
}

export type GamePhase =
  | 'title'
  | 'player_turn'
  | 'ai_turn'
  | 'floor_clear'
  | 'relic_draft'
  | 'game_over'
  | 'victory';

export interface GameEvent {
  type:
    | 'card_played'
    | 'bluff'
    | 'gaslight_callout'
    | 'peek'
    | 'reverse'
    | 'meltdown'
    | 'floor_clear'
    | 'relic_picked'
    | 'countered';
  actorId: string;
  text: string;
  deltaHeat?: number;
  multiplier?: number;
  dramatic?: boolean;
}

export interface GameState {
  seed: string;
  isDaily: boolean;
  phase: GamePhase;
  floor: number;
  maxFloors: number;
  turn: number;
  /** Current actual reactor heat (starts around 15..25) */
  heat: number;
  /** Displayed heat (can be spoofed by FALSE GAUGE for AI or UI flicker) */
  displayedHeat: number;
  /** Hidden meltdown threshold for this floor (e.g. 85..118) */
  threshold: number;
  /** Player's known narrowed threshold interval from PEEK WIRE / relics */
  knownMin: number;
  knownMax: number;
  /** False gauge offset currently fooling AIs */
  falseGaugeOffset: number;
  /** Score multiplier (Balatro-style escalation!) */
  multiplier: number;
  /** Total run score */
  score: number;
  /** Turn order direction: 1 clockwise, -1 counter-clockwise */
  direction: 1 | -1;
  /** Index in seats[] */
  activeSeatIndex: number;
  /** Last played card id (for MIRROR) */
  lastPlayedCardId: CardId | null;
  lastPlayedById: string | null;
  /** Last bluff made on the table */
  lastBluff: { actorId: string; type: BluffType; wasLie: boolean } | null;
  seats: Seat[];
  deck: CardInstance[];
  discard: CardInstance[];
  relics: RelicId[];
  relicChoices: RelicId[];
  grudgeLog: GrudgeEvent[];
  eventLog: GameEvent[];
  /** Stats for end-of-run autopsy */
  stats: {
    turnsSurvived: number;
    bluffsPulled: number;
    liesCaught: number;
    aisFried: number;
    peakHeat: number;
    peakMultiplier: number;
    causeOfDeath: string;
  };
}
