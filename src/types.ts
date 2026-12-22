export type RoleId =
  | 'crazy_engineer'
  | 'syndicate_conman'
  | 'reactor_saboteur'
  | 'cold_auditor'
  | 'radiation_cultist';

export interface RoleDef {
  id: RoleId;
  name: string;
  tagline: string;
  archetype: string;
  passiveName: string;
  passiveDesc: string;
  startingHp: number;
  startingCredits: number;
  startingRelic: RelicId;
  /** Extra signature cards injected into the player's master deck */
  signatureCards: CardId[];
  accentColor: string;
}

export type CardId =
  // Power / Heat
  | 'boost_10'
  | 'boost_25'
  | 'vent_15'
  | 'overload'
  | 'emergency_scram'
  | 'thermal_vent_heavy'
  // Broken Math / Engineer
  | 'overclock_x2'
  | 'capacitor_charge'
  | 'fibonacci_surge'
  | 'chain_link'
  | 'mirror'
  | 'compound_rod'
  // Intel / Auditor
  | 'peek_wire'
  | 'audit_trail'
  | 'deep_scan'
  | 'wiretap'
  | 'calibrate'
  // Bluff / Conman & Sabotage
  | 'reverse'
  | 'false_gauge'
  | 'counter_gaslight'
  | 'silver_tongue'
  | 'plant_isotope'
  | 'rigged_valve'
  | 'siphon'
  | 'scramble'
  | 'bribe_console'
  // High-Heat / Cultist
  | 'blood_coolant'
  | 'meltdown_prayer'
  | 'dead_mans_switch'
  // Curses
  | 'corroded_rod'
  | 'static_leak';

export type CardCategory = 'power' | 'math' | 'intel' | 'sabotage' | 'cult' | 'curse';

export interface CardDef {
  id: CardId;
  name: string;
  shortTag: string;
  category: CardCategory;
  description: string;
  upgradedDescription: string;
  badge: string;
  upgradedBadge: string;
  /** Copies in the shared table/AI deck (0 for player-only/shop/curse cards) */
  copies: number;
  /** Shop cost in Credits (0 if curse/starter) */
  shopCost: number;
  /** Removed from floor after playing once */
  exhaust?: boolean;
  /** Negative curse card */
  isCurse?: boolean;
  /** Preferred role archetype for shop weighting */
  roleAffinity?: RoleId;
}

export interface CardInstance {
  uid: string;
  id: CardId;
  upgraded?: boolean;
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
  | 'overclock_coil'
  | 'copper_shunt'
  | 'black_box'
  | 'bribe_ledger'
  | 'isotope_vial'
  | 'cold_logic'
  | 'martyr_badge'
  | 'flux_capacitor'
  | 'scram_override'
  | 'syndicate_ring'
  | 'cherno_charm'
  | 'double_ledger'
  | 'faulty_siren'
  | 'uranium_dice'
  | 'ash_collector';

export interface RelicDef {
  id: RelicId;
  name: string;
  tag: string;
  description: string;
  shopCost: number;
  roleAffinity?: RoleId;
}

export type BluffType = 'none' | 'safe' | 'critical' | 'accuse';

export type TellState = 'calm' | 'nervous' | 'bluffing' | 'furious' | 'smirking' | 'fried';

export type AiArchetype =
  | 'vex'
  | 'kora'
  | 'mort'
  | 'nyx'
  | 'rukh'
  | 'sable'
  | 'volt'
  | 'hess'
  | 'echo9';

export interface RivalProfile {
  id: AiArchetype;
  name: string;
  title: string;
  tier: 1 | 2;
  bio: string;
  aggression: number; // 0..1
  bluffRate: number; // 0..1
  grudgeSensitivity: number; // 0.5..2.0
  accentColor: string;
}

export type BossId = 'warden_kalk' | 'blind_gauge' | 'director_vane' | 'core_omega';

export interface BossAnomalyDef {
  id: BossId;
  floor: number;
  name: string;
  ruleTitle: string;
  ruleDesc: string;
  introQuote: string;
}

export interface EncounterChoice {
  id: string;
  label: string;
  hint: string;
  /** Optional: only visible/enhanced for a specific Role */
  requiredRole?: RoleId;
}

export interface EncounterDef {
  id: string;
  title: string;
  sectorTag: string;
  body: string;
  choices: EncounterChoice[];
}

export interface EncounterOutcome {
  title: string;
  resultText: string;
  effects: string[];
}

export interface ShopOffer {
  cards: { id: CardId; cost: number; sold: boolean }[];
  relics: { id: RelicId; cost: number; sold: boolean }[];
  upgradeCost: number;
  burnCost: number;
  healCost: number;
  upgradedThisShop: boolean;
  burnedThisShop: boolean;
  healedThisShop: boolean;
}

export interface GrudgeEvent {
  floor: number;
  turn: number;
  actorId: string;
  targetId: string;
  kind: 'lied_safe' | 'lied_critical' | 'sabotaged' | 'false_accuse' | 'reversed_into_boom';
  note: string;
}

export interface Seat {
  id: string;
  name: string;
  title: string;
  isPlayer: boolean;
  archetype?: AiArchetype;
  alive: boolean;
  hp: number;
  maxHp: number;
  hand: CardInstance[];
  grudge: number;
  trust: number;
  tell: TellState;
  speech: string;
  gaslightGuard: boolean;
  intelMin: number;
  intelMax: number;
  /** Number of planted isotope curses waiting to trigger on this seat */
  plantedIsotopes: number;
}

export type GamePhase =
  | 'title'
  | 'role_select'
  | 'player_turn'
  | 'ai_turn'
  | 'encounter'
  | 'shop'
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
    | 'countered'
    | 'boss_rule'
    | 'encounter'
    | 'shop';
  actorId: string;
  text: string;
  deltaHeat?: number;
  multiplier?: number;
  dramatic?: boolean;
}

export interface GameState {
  seed: string;
  isDaily: boolean;
  roleId: RoleId;
  endlessMode: boolean;
  phase: GamePhase;
  floor: number;
  maxFloors: number;
  turn: number;
  heat: number;
  displayedHeat: number;
  /** True when Boss Blind Gauge hides exact heat above 60% */
  gaugeBlackout: boolean;
  threshold: number;
  knownMin: number;
  knownMax: number;
  falseGaugeOffset: number;
  multiplier: number;
  score: number;
  credits: number;
  /** Persistent player deck carried & upgraded across floors */
  masterDeck: CardInstance[];
  /** Draw pile for the player on the current floor */
  playerDraw: CardInstance[];
  playerDiscard: CardInstance[];
  /** Shared AI deck */
  deck: CardInstance[];
  discard: CardInstance[];
  direction: 1 | -1;
  activeSeatIndex: number;
  lastPlayedCardId: CardId | null;
  lastPlayedById: string | null;
  lastBluff: { actorId: string; type: BluffType; wasLie: boolean } | null;
  bossAnomaly: BossAnomalyDef | null;
  /** Active Text-RPG encounter between floors */
  activeEncounter: EncounterDef | null;
  encounterOutcome: EncounterOutcome | null;
  seenEncounters: string[];
  /** Active Black Market Shop */
  shop: ShopOffer | null;
  /** Used once-per-run Cultist passive */
  cultistSavedUsed: boolean;
  /** Used once-per-floor Lead Apron / Scram */
  apronUsedThisFloor: boolean;
  seats: Seat[];
  relics: RelicId[];
  relicChoices: RelicId[];
  grudgeLog: GrudgeEvent[];
  eventLog: GameEvent[];
  stats: {
    turnsSurvived: number;
    bluffsPulled: number;
    liesCaught: number;
    aisFried: number;
    bossesCleared: number;
    encountersResolved: number;
    peakHeat: number;
    peakMultiplier: number;
    causeOfDeath: string;
  };
}
