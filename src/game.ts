import {
  chooseAiAction,
  createAiSeats,
  evaluatePlayerBluff,
  recordGrudgeEvent,
} from './ai.ts';
import { CARD_LIST, CARDS, createAiDeck, createStarterMasterDeck } from './cards.ts';
import { ENCOUNTERS, getBossForFloor } from './encounters.ts';
import { RELIC_LIST, RELICS } from './relics.ts';
import { ROLES } from './roles.ts';
import { getRandomSeed, getTodaySeed, SeededRng } from './rng.ts';
import type {
  BluffType,
  CardId,
  CardInstance,
  EncounterDef,
  EncounterOutcome,
  GameEvent,
  GameState,
  RelicId,
  RoleId,
  Seat,
  ShopOffer,
} from './types.ts';

const HAND_SIZE = 4;
const MAX_FLOORS = 16;

const DECON_BAY_ENCOUNTER: EncounterDef = {
  id: 'decon_bay',
  title: 'Ruang Dekontaminasi — Lantai Heal',
  sectorTag: 'DECONTAMINATION BAY // SAFE ROOM',
  body: 'Pintu timbal menutup di belakangmu. Lampu hijau tritium menyala tenang di atas kolam air berat dan meja kalibrasi. Ambil napas sebelum menghadapi Anomali Boss di lantai berikutnya.',
  choices: [
    {
      id: 'decon_heal',
      label: '[HEAL] Dekontaminasi Penuh',
      hint: 'Pulihkan +2 HP (jika HP sudah penuh, tambah +1 Max HP & +1 HP).',
    },
    {
      id: 'decon_upgrade',
      label: '[UPGRADE] Kalibrasi Inti',
      hint: 'Upgrade 1 kartu acak di master deck secara gratis & +35 Credits.',
    },
    {
      id: 'decon_purge',
      label: '[PURGE] Bersihkan Radiasi',
      hint: 'Hapus 1 kartu Kutukan (atau kartu dasar lemah) dari dek & +50 Credits.',
    },
  ],
};

export class GameEngine {
  readonly state: GameState;
  private rng: SeededRng;
  private cardsPlayedThisFloor = 0;
  private lastPlayerUsedIntel = false;
  private pendingExtraGrudgeNextFloor = 0;
  private pendingStartMultBonus = 0;
  private cardUidSeq = 1000;

  constructor(seed?: string, isDaily = false, roleId: RoleId = 'crazy_engineer') {
    const resolvedSeed = seed ?? (isDaily ? getTodaySeed() : getRandomSeed());
    this.rng = new SeededRng(resolvedSeed);
    this.state = this.buildInitialState(resolvedSeed, isDaily, roleId, 'title');
  }

  openRoleSelect(seed?: string, isDaily?: boolean): GameState {
    if (seed !== undefined || isDaily !== undefined) {
      const resolvedIsDaily = isDaily ?? this.state.isDaily;
      const resolvedSeed = seed ?? (resolvedIsDaily ? getTodaySeed() : getRandomSeed());
      this.state.seed = resolvedSeed;
      this.state.isDaily = resolvedIsDaily;
    }
    this.state.phase = 'role_select';
    return this.state;
  }

  startRun(roleId: RoleId, seed?: string, isDaily = false): GameState {
    const resolvedSeed = seed ?? (isDaily ? getTodaySeed() : getRandomSeed());
    this.rng = new SeededRng(resolvedSeed);
    this.cardsPlayedThisFloor = 0;
    this.lastPlayerUsedIntel = false;
    this.pendingExtraGrudgeNextFloor = 0;
    this.pendingStartMultBonus = 0;
    const fresh = this.buildInitialState(resolvedSeed, isDaily, roleId, 'player_turn');
    Object.assign(this.state, fresh);
    return this.state;
  }

  private makeCardInstance(id: CardId, upgraded = false): CardInstance {
    this.cardUidSeq += 1;
    return {
      uid: `v2_${id}_${this.cardUidSeq}_${this.rng.int(100, 999)}`,
      id,
      upgraded,
    };
  }

  private buildInitialState(
    seed: string,
    isDaily: boolean,
    roleId: RoleId,
    initialPhase: 'title' | 'player_turn'
  ): GameState {
    const role = ROLES[roleId];
    const startingRelic = role.startingRelic;
    const hasLeadApron = startingRelic === 'lead_apron';
    const maxHp = role.startingHp + (hasLeadApron ? 1 : 0);

    const player: Seat = {
      id: 'player',
      name: 'KAMU',
      title: role.name,
      isPlayer: true,
      alive: true,
      hp: maxHp,
      maxHp,
      hand: [],
      grudge: 0,
      trust: 100,
      tell: 'calm',
      speech: '',
      gaslightGuard: false,
      intelMin: 75,
      intelMax: 115,
      plantedIsotopes: 0,
    };

    const masterDeck = createStarterMasterDeck(roleId, this.rng);
    const bossAnomaly = getBossForFloor(1);
    const aiSeats = createAiSeats(1, this.rng, { roleId, bossAnomaly });
    const seats: Seat[] = [player, ...aiSeats];

    const state: GameState = {
      seed,
      isDaily,
      roleId,
      endlessMode: false,
      phase: initialPhase,
      floor: 1,
      maxFloors: MAX_FLOORS,
      turn: 1,
      heat: 20,
      displayedHeat: 20,
      gaugeBlackout: false,
      threshold: 95,
      knownMin: 75,
      knownMax: 115,
      falseGaugeOffset: 0,
      multiplier: 1.0,
      score: 0,
      credits: role.startingCredits,
      masterDeck,
      playerDraw: this.rng.shuffle(masterDeck.map((c) => ({ ...c }))),
      playerDiscard: [],
      deck: createAiDeck(this.rng),
      discard: [],
      direction: 1,
      activeSeatIndex: 0,
      lastPlayedCardId: null,
      lastPlayedById: null,
      lastBluff: null,
      bossAnomaly,
      activeEncounter: null,
      encounterOutcome: null,
      seenEncounters: [],
      shop: null,
      cultistSavedUsed: false,
      apronUsedThisFloor: false,
      seats,
      relics: [startingRelic],
      relicChoices: [],
      grudgeLog: [],
      eventLog: [],
      stats: {
        turnsSurvived: 0,
        bluffsPulled: 0,
        liesCaught: 0,
        aisFried: 0,
        bossesCleared: 0,
        encountersResolved: 0,
        peakHeat: 20,
        peakMultiplier: 1.0,
        causeOfDeath: '',
      },
    };

    this.setupFloorReactor(state);
    this.applyFloorStartRelics(state);
    this.drawPlayerCards(state, player, HAND_SIZE);
    for (const ai of aiSeats) {
      this.drawAiCards(state, ai, HAND_SIZE);
    }

    return state;
  }

  private setupFloorReactor(state: GameState): void {
    const floor = state.floor;
    const minThresh = Math.max(70, 92 - (floor - 1) * 2);
    const maxThresh = Math.max(86, 110 - (floor - 1) * 2);
    state.threshold = this.rng.int(minThresh, maxThresh);

    const baseHeat = this.rng.int(16 + Math.min(18, floor - 1), 22 + Math.min(18, floor - 1));
    state.heat = baseHeat;
    state.displayedHeat = baseHeat;
    state.falseGaugeOffset = 0;

    state.knownMin = Math.max(55, minThresh - 10);
    state.knownMax = Math.min(125, maxThresh + 10);

    if (state.roleId === 'cold_auditor') {
      state.knownMin = Math.max(50, state.threshold - 10);
      state.knownMax = Math.min(130, state.threshold + 10);
    }

    if (state.relics.includes('dirty_geiger')) {
      this.narrowWindow(state, 0.45);
    }
    this.updateBlackout(state);
  }

  private applyFloorStartRelics(state: GameState): void {
    if (state.relics.includes('uranium_dice')) {
      const bonus = Math.round((0.5 + this.rng.next() * 0.7) * 100) / 100;
      state.multiplier = this.roundMult(state.multiplier + bonus);
      if (state.multiplier > state.stats.peakMultiplier) {
        state.stats.peakMultiplier = state.multiplier;
      }
    }
    if (state.relics.includes('isotope_vial')) {
      const aliveAis = state.seats.filter((s) => !s.isPlayer && s.alive);
      if (aliveAis.length > 0) {
        const target = this.rng.pick(aliveAis);
        target.plantedIsotopes += 1;
      }
    }
  }

  private updateBlackout(state: GameState): void {
    const bossId = state.bossAnomaly?.id;
    if (bossId === 'blind_gauge') {
      state.gaugeBlackout = state.heat >= 60 && !this.lastPlayerUsedIntel;
    } else if (bossId === 'core_omega') {
      state.gaugeBlackout = state.heat >= 65 && !this.lastPlayerUsedIntel;
    } else {
      state.gaugeBlackout = false;
    }
  }

  private narrowWindow(state: GameState, factor = 0.45): void {
    const span = state.knownMax - state.knownMin;
    if (span <= 6) return;
    const newSpan = Math.max(6, Math.round(span * factor));
    const offset = this.rng.int(0, Math.max(0, newSpan - 2));
    state.knownMin = Math.max(50, state.threshold - offset);
    state.knownMax = Math.min(130, state.knownMin + newSpan);
    if (state.knownMax < state.threshold) state.knownMax = state.threshold;
    if (state.knownMin > state.threshold) state.knownMin = state.threshold;
  }

  private drawPlayerCards(state: GameState, player: Seat, count: number): void {
    for (let i = 0; i < count; i++) {
      if (state.playerDraw.length === 0) {
        if (state.playerDiscard.length > 0) {
          state.playerDraw = this.rng.shuffle([...state.playerDiscard]);
          state.playerDiscard = [];
        } else if (state.masterDeck.length > 0) {
          // Fallback if all cards were exhausted so player never softlocks
          state.playerDraw = this.rng.shuffle(state.masterDeck.map((c) => ({ ...c })));
        } else {
          state.playerDraw = [this.makeCardInstance('boost_10')];
        }
      }
      const card = state.playerDraw.pop();
      if (card) player.hand.push(card);
    }
  }

  private drawAiCards(state: GameState, ai: Seat, count: number): void {
    for (let i = 0; i < count; i++) {
      if (state.deck.length === 0) {
        if (state.discard.length > 0) {
          state.deck = this.rng.shuffle([...state.discard]);
          state.discard = [];
        } else {
          state.deck = createAiDeck(this.rng);
        }
      }
      const card = state.deck.pop();
      if (card) ai.hand.push(card);
    }
  }

  private drawCardsForSeat(state: GameState, seat: Seat, count: number): void {
    if (seat.isPlayer) {
      this.drawPlayerCards(state, seat, count);
    } else {
      this.drawAiCards(state, seat, count);
    }
  }

  private getNextAliveSeatIndex(fromIndex: number, dir: 1 | -1): number {
    const len = this.state.seats.length;
    for (let step = 1; step <= len; step++) {
      const idx = (((fromIndex + dir * step) % len) + len) % len;
      if (this.state.seats[idx].alive) {
        return idx;
      }
    }
    return fromIndex;
  }

  private roundMult(val: number): number {
    return Math.round(val * 100) / 100;
  }

  private addMult(delta: number): void {
    this.state.multiplier = this.roundMult(Math.max(1.0, this.state.multiplier + delta));
    if (this.state.multiplier > this.state.stats.peakMultiplier) {
      this.state.stats.peakMultiplier = this.state.multiplier;
    }
  }

  private pushEvents(events: GameEvent[]): void {
    this.state.eventLog.push(...events);
    if (this.state.eventLog.length > 100) {
      this.state.eventLog.splice(0, this.state.eventLog.length - 100);
    }
  }

  private triggerPlantedIsotopes(seat: Seat, events: GameEvent[]): boolean {
    if (seat.plantedIsotopes <= 0) return false;
    const count = seat.plantedIsotopes;
    seat.plantedIsotopes = 0;
    const isoHeat = count * 15;
    this.state.heat = Math.max(0, this.state.heat + isoHeat);
    this.state.displayedHeat = Math.max(0, this.state.heat);
    if (this.state.heat > this.state.stats.peakHeat) {
      this.state.stats.peakHeat = this.state.heat;
    }
    this.updateBlackout(this.state);

    if (!seat.isPlayer && this.state.roleId === 'reactor_saboteur') {
      this.state.credits += 50;
      this.addMult(1.0);
    }

    events.push({
      type: 'card_played',
      actorId: seat.id,
      text: `☢️ ${count} Isotop Tanam meledak di konsol ${seat.name}! (+${isoHeat}% panas)`,
      deltaHeat: isoHeat,
      dramatic: true,
    });

    return this.checkMeltdown(seat, events);
  }

  playPlayerCard(cardUid: string, bluff: BluffType = 'none'): GameEvent[] {
    if (this.state.phase !== 'player_turn') {
      return [];
    }

    const player = this.state.seats[0];
    const cardIdx = player.hand.findIndex((c) => c.uid === cardUid);
    if (cardIdx === -1) {
      return [];
    }

    const events: GameEvent[] = [];
    if (this.triggerPlantedIsotopes(player, events)) {
      this.pushEvents(events);
      return events;
    }

    const [card] = player.hand.splice(cardIdx, 1);
    const def = CARDS[card.id];
    if (!def.exhaust) {
      this.state.playerDiscard.push(card);
    }
    player.gaslightGuard = false;
    this.cardsPlayedThisFloor += 1;

    this.lastPlayerUsedIntel = def.category === 'intel';
    this.executeCard(player, card, events);

    if (def.exhaust && this.state.relics.includes('ash_collector')) {
      this.addMult(1.2);
      this.state.credits += 35;
      events.push({
        type: 'card_played',
        actorId: 'player',
        text: `Pengumpul Abu aktif! (+1.2× Mult, +35 Credits).`,
        multiplier: this.state.multiplier,
      });
    }

    // Boss Director Vane: +6% ambient heat per turn
    if (this.state.bossAnomaly?.id === 'director_vane') {
      this.state.heat = Math.max(0, this.state.heat + 6);
      this.state.displayedHeat = Math.max(0, this.state.heat);
      if (this.state.heat > this.state.stats.peakHeat) {
        this.state.stats.peakHeat = this.state.heat;
      }
      events.push({
        type: 'boss_rule',
        actorId: 'director_vane',
        text: `Anomali Director Vane: +6% panas ambient menyusup ke inti!`,
        deltaHeat: 6,
      });
    }

    this.updateBlackout(this.state);

    // Evaluate bluff after card effect
    if (bluff !== 'none') {
      const bluffRes = evaluatePlayerBluff(this.state, bluff, card.id, this.rng);
      events.push(...bluffRes.events);
    }

    this.state.lastPlayedCardId = card.id;
    this.state.lastPlayedById = player.id;
    this.state.stats.turnsSurvived += 1;

    let turnScore = Math.round(40 * this.state.multiplier);
    if (this.state.relics.includes('grudge_amp')) {
      const aliveAis = this.state.seats.filter((s) => !s.isPlayer && s.alive);
      const avgGrudge =
        aliveAis.length > 0
          ? aliveAis.reduce((sum, a) => sum + a.grudge, 0) / aliveAis.length
          : 0;
      turnScore += Math.round(avgGrudge * 0.6);
    }
    if (this.state.roleId === 'radiation_cultist' && this.state.heat >= 75) {
      turnScore *= 2;
      this.state.credits += 15;
    }
    this.state.score += turnScore;

    if (this.state.relics.includes('cherno_charm') && this.state.heat >= 70) {
      this.state.credits += 20;
    }

    this.drawPlayerCards(this.state, player, Math.max(0, HAND_SIZE - player.hand.length));

    const exploded = this.checkMeltdown(player, events);
    if (!exploded) {
      this.advanceTurn();
    }

    this.pushEvents(events);
    return events;
  }

  stepAiTurn(): GameEvent[] {
    if (this.state.phase !== 'ai_turn') {
      return [];
    }

    const ai = this.state.seats[this.state.activeSeatIndex];
    if (!ai || ai.isPlayer || !ai.alive) {
      this.advanceTurn();
      return [];
    }

    const events: GameEvent[] = [];
    if (this.triggerPlantedIsotopes(ai, events)) {
      this.pushEvents(events);
      return events;
    }

    if (ai.hand.length === 0) {
      this.drawAiCards(this.state, ai, HAND_SIZE);
    }

    ai.gaslightGuard = false;
    const decision = chooseAiAction(this.state, ai, this.rng);
    const cardIdx = ai.hand.findIndex((c) => c.uid === decision.cardUid);
    const [card] = ai.hand.splice(cardIdx >= 0 ? cardIdx : 0, 1);
    this.state.discard.push(card);

    ai.speech = decision.speech;

    this.executeCard(ai, card, events);
    this.updateBlackout(this.state);

    if (decision.bluff !== 'none') {
      const aiWasLie =
        (decision.bluff === 'safe' && this.state.heat >= 62) ||
        (decision.bluff === 'critical' && this.state.heat <= 50);
      this.state.lastBluff = {
        actorId: ai.id,
        type: decision.bluff,
        wasLie: aiWasLie,
      };
      events.push({
        type: 'bluff',
        actorId: ai.id,
        text: `${ai.name}: "${decision.speech}"`,
      });
    }

    this.state.lastPlayedCardId = card.id;
    this.state.lastPlayedById = ai.id;
    this.drawAiCards(this.state, ai, Math.max(0, HAND_SIZE - ai.hand.length));

    const exploded = this.checkMeltdown(ai, events);
    if (!exploded) {
      this.advanceTurn();
    }

    this.pushEvents(events);
    return events;
  }

  private executeCard(actor: Seat, card: CardInstance, events: GameEvent[]): void {
    const isPlayer = actor.isPlayer;
    const up = Boolean(card.upgraded);
    const bossId = this.state.bossAnomaly?.id;

    let resolvedId: CardId = card.id;
    let deltaHeat = 0;
    let multGain = 0;

    const hasTungsten = isPlayer && this.state.relics.includes('tungsten_core');
    const hasBloodPact = isPlayer && this.state.relics.includes('blood_pact') && actor.hp === 1;
    const hasOverclockCoil = isPlayer && this.state.relics.includes('overclock_coil');
    const hasParanoidMirror = isPlayer && this.state.relics.includes('paranoid_mirror');
    const hasLastLaugh = isPlayer && this.state.relics.includes('last_laugh');
    const hasColdLogic =
      isPlayer &&
      this.state.relics.includes('cold_logic') &&
      this.state.knownMax - this.state.knownMin <= 14;
    const hasFaultySiren = isPlayer && this.state.relics.includes('faulty_siren');
    const hasScramOverride = isPlayer && this.state.relics.includes('scram_override');

    if (card.id === 'mirror') {
      if (this.state.lastPlayedCardId && this.state.lastPlayedCardId !== 'mirror') {
        resolvedId = this.state.lastPlayedCardId;
      } else {
        deltaHeat = 10;
      }
      multGain += up ? 0.8 : 0.4;
      if (hasParanoidMirror) {
        multGain += 0.8;
        actor.gaslightGuard = true;
      }
    }

    const def = CARDS[resolvedId];

    if (card.id !== 'mirror' || resolvedId !== 'mirror') {
      switch (resolvedId) {
        case 'boost_10':
          deltaHeat = (up ? 12 : 10) + (hasTungsten ? 4 : 0);
          multGain += (up ? 0.5 : 0.2) + (hasTungsten ? 0.4 : 0);
          break;
        case 'boost_25':
          deltaHeat = 25 + (hasTungsten ? 4 : 0);
          multGain += (up ? 0.9 : 0.5) + (hasTungsten ? 0.4 : 0);
          break;
        case 'vent_15':
          deltaHeat = up ? -22 : -15;
          multGain += up ? 0.3 : 0.1;
          if (hasLastLaugh && this.state.heat >= 65) {
            deltaHeat -= 10;
            multGain += 0.8;
          }
          break;
        case 'overload':
          deltaHeat = (up ? 32 : 35) + (hasTungsten ? 4 : 0);
          multGain += (up ? 2.3 : 1.5) + (hasTungsten ? 0.4 : 0);
          break;
        case 'emergency_scram':
          deltaHeat = up ? -45 : -35;
          actor.gaslightGuard = true;
          if (up) multGain += 0.5;
          break;
        case 'thermal_vent_heavy': {
          const ventAmt = (up ? 38 : 28) + (hasLastLaugh && this.state.heat >= 65 ? 10 : 0);
          deltaHeat = -ventAmt;
          const actualVented = Math.min(this.state.heat, ventAmt);
          const bonusScore = Math.floor(actualVented / 10) * (up ? 85 : 60);
          if (isPlayer) this.state.score += bonusScore;
          if (up) multGain += 0.4;
          if (hasLastLaugh && this.state.heat >= 65) multGain += 0.8;
          break;
        }
        case 'overclock_x2':
          deltaHeat = this.state.heat;
          multGain += (up ? 1.6 : 1.0) + (hasOverclockCoil ? 1.0 : 0);
          if (up) this.drawCardsForSeat(this.state, actor, 1);
          if (hasOverclockCoil) this.drawCardsForSeat(this.state, actor, 1);
          break;
        case 'capacitor_charge':
          deltaHeat = up ? 12 : 15;
          multGain += this.roundMult(this.state.multiplier * (up ? 0.45 : 0.25));
          break;
        case 'fibonacci_surge':
          deltaHeat = 8;
          multGain += this.roundMult(actor.hand.length * (up ? 0.5 : 0.3));
          break;
        case 'chain_link': {
          deltaHeat = 10;
          multGain += up ? 0.6 : 0.4;
          const prevCat = this.state.lastPlayedCardId ? CARDS[this.state.lastPlayedCardId].category : null;
          if (prevCat === 'math' || prevCat === 'power') {
            multGain += up ? 1.4 : 0.9;
            if (up) this.drawCardsForSeat(this.state, actor, 1);
          }
          break;
        }
        case 'compound_rod': {
          deltaHeat = up ? 16 : 18;
          const step = up ? 20 : 25;
          const perStep = up ? 0.45 : 0.35;
          multGain += this.roundMult(Math.floor(this.state.heat / step) * perStep);
          break;
        }
        case 'peek_wire':
          multGain += up ? 0.4 : 0.2;
          if (isPlayer) {
            this.narrowWindow(this.state, up ? 0.25 : 0.45);
            events.push({
              type: 'peek',
              actorId: actor.id,
              text: `Kabel diintip! Ambang batas menyempit ke ${this.state.knownMin}%–${this.state.knownMax}%.`,
            });
          } else {
            const span = actor.intelMax - actor.intelMin;
            const half = Math.max(6, Math.round(span * 0.5));
            actor.intelMin = Math.max(55, this.state.threshold - Math.floor(half / 2));
            actor.intelMax = actor.intelMin + half;
          }
          break;
        case 'audit_trail':
          multGain += up ? 0.5 : 0.3;
          if (isPlayer) this.narrowWindow(this.state, up ? 0.3 : 0.45);
          this.drawCardsForSeat(this.state, actor, up ? 2 : 1);
          break;
        case 'deep_scan':
          multGain += up ? 0.8 : 0.5;
          if (isPlayer) {
            const half = up ? 2 : 4;
            this.state.knownMin = Math.max(50, this.state.threshold - half);
            this.state.knownMax = Math.min(130, this.state.threshold + half);
            events.push({
              type: 'peek',
              actorId: actor.id,
              text: `Pindai Dalam! Ambang terkunci di ${this.state.knownMin}%–${this.state.knownMax}%.`,
            });
          }
          if (up) this.drawCardsForSeat(this.state, actor, 1);
          break;
        case 'wiretap':
          multGain += up ? 0.5 : 0.3;
          if (isPlayer) {
            this.narrowWindow(this.state, up ? 0.35 : 0.55);
            const aliveAis = this.state.seats.filter((s) => !s.isPlayer && s.alive);
            if (up) {
              for (const ai of aliveAis) ai.grudge = Math.max(0, ai.grudge - 15);
            } else if (aliveAis.length > 0) {
              aliveAis[0].grudge = Math.max(0, aliveAis[0].grudge - 15);
            }
          }
          break;
        case 'calibrate':
          this.state.falseGaugeOffset = 0;
          deltaHeat = up ? -14 : -8;
          multGain += up ? 0.6 : 0.4;
          if (up) actor.gaslightGuard = true;
          break;
        case 'reverse':
          this.state.direction = (this.state.direction * -1) as 1 | -1;
          deltaHeat = up ? 4 : 5;
          multGain += (up ? 0.6 : 0.3) + (hasOverclockCoil ? 1.0 : 0);
          if (up) this.drawCardsForSeat(this.state, actor, 1);
          if (hasOverclockCoil) this.drawCardsForSeat(this.state, actor, 1);
          if (hasFaultySiren) {
            multGain += 0.6;
            for (const ai of this.state.seats) {
              if (!ai.isPlayer && ai.alive) ai.grudge = Math.min(100, ai.grudge + 6);
            }
          }
          events.push({
            type: 'reverse',
            actorId: actor.id,
            text: `${actor.name} membalik arah putaran meja!`,
          });
          break;
        case 'false_gauge':
          multGain += up ? 0.7 : 0.4;
          if (isPlayer) {
            this.state.falseGaugeOffset = up ? -this.rng.int(22, 30) : -this.rng.int(14, 22);
          } else {
            this.state.falseGaugeOffset = this.rng.int(8, 15);
          }
          break;
        case 'counter_gaslight':
          actor.gaslightGuard = true;
          multGain += (up ? 0.6 : 0.3) + (hasParanoidMirror ? 0.8 : 0);
          if (up) {
            deltaHeat = -6;
            this.drawCardsForSeat(this.state, actor, 1);
          }
          break;
        case 'silver_tongue':
          multGain += up ? 0.9 : 0.5;
          if (isPlayer) {
            this.state.credits += up ? 55 : 30;
            const drop = up ? 28 : 18;
            for (const ai of this.state.seats) {
              if (!ai.isPlayer && ai.alive) ai.grudge = Math.max(0, ai.grudge - drop);
            }
          }
          break;
        case 'plant_isotope': {
          multGain += up ? 0.7 : 0.4;
          const targetIdx = this.getNextAliveSeatIndex(
            this.state.seats.indexOf(actor),
            this.state.direction
          );
          const target = this.state.seats[targetIdx];
          if (target && target.id !== actor.id) {
            target.plantedIsotopes += up ? 2 : 1;
            events.push({
              type: 'card_played',
              actorId: actor.id,
              text: `${actor.name} menanam ${up ? 2 : 1} Isotop ke konsol ${target.name}!`,
            });
          }
          break;
        }
        case 'rigged_valve': {
          this.state.direction = (this.state.direction * -1) as 1 | -1;
          deltaHeat = up ? 10 : 12;
          if (up) multGain += 0.6;
          if (hasFaultySiren) {
            multGain += 0.6;
            for (const ai of this.state.seats) {
              if (!ai.isPlayer && ai.alive) ai.grudge = Math.min(100, ai.grudge + 6);
            }
          }
          if (up) {
            for (const s of this.state.seats) {
              if (s.id !== actor.id && s.alive) s.plantedIsotopes += 1;
            }
          } else {
            const targetIdx = this.getNextAliveSeatIndex(
              this.state.seats.indexOf(actor),
              this.state.direction
            );
            const target = this.state.seats[targetIdx];
            if (target && target.id !== actor.id) target.plantedIsotopes += 1;
          }
          events.push({
            type: 'reverse',
            actorId: actor.id,
            text: `${actor.name} memutar Katup Palsu & menanam Isotop!`,
          });
          break;
        }
        case 'siphon': {
          deltaHeat = up ? 5 : 8;
          multGain += up ? 0.6 : 0.3;
          if (up && isPlayer) this.state.credits += 20;
          const targetIdx = this.getNextAliveSeatIndex(
            this.state.seats.indexOf(actor),
            this.state.direction
          );
          const target = this.state.seats[targetIdx];
          if (target && target.id !== actor.id) {
            if (target.gaslightGuard) {
              target.gaslightGuard = false;
              events.push({
                type: 'countered',
                actorId: target.id,
                text: `${target.name} menangkis Siphon Cell dari ${actor.name}!`,
              });
            } else if (target.hand.length > 0) {
              const stealIdx = this.rng.int(0, target.hand.length - 1);
              const [stolen] = target.hand.splice(stealIdx, 1);
              actor.hand.push(stolen);
              if (isPlayer && !target.isPlayer) {
                target.grudge = Math.min(100, target.grudge + 12);
                recordGrudgeEvent(this.state, {
                  floor: this.state.floor,
                  turn: this.state.turn,
                  actorId: 'player',
                  targetId: target.id,
                  kind: 'sabotaged',
                  note: 'mencuri kartu',
                });
              }
            }
          }
          break;
        }
        case 'scramble': {
          deltaHeat = up ? 10 : 12;
          multGain += up ? 0.6 : 0.3;
          const targetIdx = this.getNextAliveSeatIndex(
            this.state.seats.indexOf(actor),
            this.state.direction
          );
          const target = this.state.seats[targetIdx];
          if (target && target.id !== actor.id) {
            if (target.gaslightGuard) {
              target.gaslightGuard = false;
              events.push({
                type: 'countered',
                actorId: target.id,
                text: `${target.name} menangkis Scramble Hand dari ${actor.name}!`,
              });
            } else {
              const drops = up ? 2 : 1;
              for (let d = 0; d < drops && target.hand.length > 0; d++) {
                const dropIdx = this.rng.int(0, target.hand.length - 1);
                const [dropped] = target.hand.splice(dropIdx, 1);
                this.state.discard.push(dropped);
                this.drawCardsForSeat(this.state, target, 1);
              }
              if (isPlayer && !target.isPlayer) {
                target.grudge = Math.min(100, target.grudge + 10);
                recordGrudgeEvent(this.state, {
                  floor: this.state.floor,
                  turn: this.state.turn,
                  actorId: 'player',
                  targetId: target.id,
                  kind: 'sabotaged',
                  note: 'mengacak kartu',
                });
              }
            }
          }
          break;
        }
        case 'bribe_console': {
          const cost = up ? 10 : 15;
          if (!isPlayer || this.state.credits >= cost) {
            if (isPlayer) this.state.credits -= cost;
            deltaHeat = up ? -24 : -18;
            actor.gaslightGuard = true;
            multGain += up ? 1.1 : 0.7;
          } else {
            multGain += 0.2;
          }
          break;
        }
        case 'blood_coolant':
          deltaHeat = 20;
          multGain += up ? 1.5 : 1.1;
          if (this.state.heat >= 75) {
            multGain += up ? 1.2 : 0.7;
            if (up && isPlayer) this.state.credits += 20;
          }
          break;
        case 'meltdown_prayer':
          deltaHeat = up ? 6 : 10;
          multGain += this.roundMult(this.state.heat * (up ? 0.03 : 0.02));
          if (up && isPlayer) this.state.credits += 25;
          break;
        case 'dead_mans_switch': {
          const cond = up
            ? actor.hp <= 2 || this.state.heat >= 65
            : actor.hp === 1 || this.state.heat >= 75;
          if (cond) {
            multGain += up ? 2.5 : 1.8;
            actor.gaslightGuard = true;
            if (up) this.drawCardsForSeat(this.state, actor, 1);
          } else {
            deltaHeat = 10;
          }
          break;
        }
        case 'corroded_rod':
          if (hasScramOverride) {
            deltaHeat = -5;
            multGain += 0.3;
          } else {
            deltaHeat = up ? 12 : 15;
          }
          break;
        case 'static_leak':
          if (hasScramOverride) {
            deltaHeat = -5;
            multGain += 0.3;
          } else {
            deltaHeat = up ? 4 : 6;
            const grudgeHit = up ? 8 : 10;
            for (const ai of this.state.seats) {
              if (!ai.isPlayer && ai.alive) ai.grudge = Math.min(100, ai.grudge + grudgeHit);
            }
          }
          break;
        case 'mirror':
          break;
      }
    }

    // Role passive: Crazy Engineer (+0.5x mult & +5% heat on Math & Overclock)
    if (
      isPlayer &&
      this.state.roleId === 'crazy_engineer' &&
      (def.category === 'math' || resolvedId === 'overclock_x2')
    ) {
      multGain += 0.5;
      deltaHeat += 5;
    }

    // Role passive: Cold Auditor (+1 card on Intel)
    if (isPlayer && this.state.roleId === 'cold_auditor' && def.category === 'intel') {
      this.drawPlayerCards(this.state, actor, 1);
    }

    // Boss Anomaly: Warden Kalk (cooling half effective, +0.5x mult per vent)
    if (bossId === 'warden_kalk' && deltaHeat < 0) {
      deltaHeat = Math.round(deltaHeat * 0.5);
      if (resolvedId === 'vent_15' || resolvedId === 'thermal_vent_heavy' || resolvedId === 'emergency_scram') {
        multGain += 0.5;
      }
    }

    // Boss Anomaly: Core Omega (power cards +50% heat)
    if (bossId === 'core_omega' && def.category === 'power' && deltaHeat > 0) {
      deltaHeat = Math.round(deltaHeat * 1.5);
    }

    // Relic bonuses
    if (hasBloodPact) multGain += 1.2;
    if (hasColdLogic) multGain += 0.7;
    if (isPlayer && this.state.relics.includes('flux_capacitor') && this.cardsPlayedThisFloor % 3 === 0) {
      multGain = this.roundMult(multGain * 2);
    }
    if (isPlayer && this.state.relics.includes('copper_shunt') && deltaHeat >= 20) {
      this.state.credits += 25;
    }

    this.state.heat = Math.max(0, this.state.heat + deltaHeat);
    this.state.displayedHeat = Math.max(0, this.state.heat);
    if (this.state.heat > this.state.stats.peakHeat) {
      this.state.stats.peakHeat = this.state.heat;
    }

    this.addMult(multGain);

    events.push({
      type: 'card_played',
      actorId: actor.id,
      text: `${actor.name} memainkan ${CARDS[card.id].name}${up ? '★' : ''} (${deltaHeat >= 0 ? `+${deltaHeat}` : deltaHeat}% panas).`,
      deltaHeat,
      multiplier: this.state.multiplier,
      dramatic: Math.abs(deltaHeat) >= 25,
    });
  }

  private checkMeltdown(actor: Seat, events: GameEvent[]): boolean {
    if (this.state.heat < this.state.threshold) {
      return false;
    }

    actor.hp = Math.max(0, actor.hp - 1);
    actor.tell = actor.hp <= 0 ? 'fried' : 'furious';

    events.push({
      type: 'meltdown',
      actorId: actor.id,
      text: `MELTDOWN! Reaktor meledak di ${this.state.heat}% (ambang ${this.state.threshold}%)! ${actor.name} kena 1 damage!`,
      dramatic: true,
    });

    if (actor.isPlayer) {
      // Check Lead Apron once-per-floor save
      if (actor.hp <= 0 && this.state.relics.includes('lead_apron') && !this.state.apronUsedThisFloor) {
        this.state.apronUsedThisFloor = true;
        actor.hp = 1;
        actor.tell = 'furious';
        events.push({
          type: 'meltdown',
          actorId: 'player',
          text: `Apron Timbal menahan ledakan! Kamu selamat dengan sisa 1 HP.`,
          dramatic: true,
        });
      } else if (actor.hp <= 0 && this.state.roleId === 'radiation_cultist' && !this.state.cultistSavedUsed) {
        this.state.cultistSavedUsed = true;
        actor.hp = 1;
        actor.tell = 'furious';
        events.push({
          type: 'meltdown',
          actorId: 'player',
          text: `Misa Cerenkov menyelamatkanmu dari maut! Sisa 1 HP (1× per run).`,
          dramatic: true,
        });
      }

      if (actor.hp <= 0) {
        this.state.phase = 'game_over';
        this.state.stats.causeOfDeath = `Hangus di Lantai ${this.state.floor} pada panas ${this.state.heat}% (ambang ${this.state.threshold}%).`;
        return true;
      }

      if (this.state.relics.includes('martyr_badge')) {
        this.addMult(1.5);
        this.state.credits += 60;
        events.push({
          type: 'meltdown',
          actorId: 'player',
          text: `Lencana Martir aktif! (+1.5× Mult, +60 Credits).`,
          multiplier: this.state.multiplier,
        });
      }
    } else {
      if (this.state.roleId === 'reactor_saboteur') {
        this.state.credits += 50;
        this.addMult(1.0);
      }

      if (actor.hp <= 0) {
        actor.alive = false;
        this.state.stats.aisFried += 1;
        this.state.score += Math.round(300 * this.state.multiplier);
        if (this.state.relics.includes('chain_reaction')) {
          this.addMult(1.5);
          this.state.credits += 35;
        }
      }
    }

    const anyAiAlive = this.state.seats.some((s) => !s.isPlayer && s.alive);
    if (!anyAiAlive) {
      this.handleFloorCleared(events);
      return true;
    }

    // Reset reactor and continue on this floor
    const chainBonus = this.state.relics.includes('chain_reaction') ? 5 : 0;
    this.state.heat = Math.max(10, this.rng.int(18, 25) - chainBonus);
    this.state.displayedHeat = this.state.heat;
    this.state.falseGaugeOffset = 0;

    const minThresh = Math.max(70, 92 - (this.state.floor - 1) * 2);
    const maxThresh = Math.max(86, 110 - (this.state.floor - 1) * 2);
    this.state.threshold = this.rng.int(minThresh, maxThresh);
    this.state.knownMin = Math.max(55, minThresh - 10);
    this.state.knownMax = Math.min(125, maxThresh + 10);
    if (this.state.roleId === 'cold_auditor') {
      this.state.knownMin = Math.max(50, this.state.threshold - 10);
      this.state.knownMax = Math.min(130, this.state.threshold + 10);
    }
    if (this.state.relics.includes('dirty_geiger')) {
      this.narrowWindow(this.state, 0.45);
    }
    this.updateBlackout(this.state);

    this.advanceTurn();
    return true;
  }

  private handleFloorCleared(events: GameEvent[]): void {
    const isBoss = this.state.bossAnomaly !== null;
    if (isBoss) {
      this.state.stats.bossesCleared += 1;
    }

    let clearCredits = isBoss ? 65 : 35;
    if (this.state.relics.includes('bribe_ledger')) {
      clearCredits += 40;
    }
    this.state.credits += clearCredits;

    if (this.state.relics.includes('double_ledger') && this.state.credits >= 100) {
      this.state.score += Math.round(250 * this.state.multiplier);
    }

    if (!this.state.endlessMode && this.state.floor >= this.state.maxFloors) {
      this.state.phase = 'victory';
      this.state.score += Math.round(1000 * this.state.multiplier);
      events.push({
        type: 'floor_clear',
        actorId: 'player',
        text: `Lantai ${this.state.floor} bersih! Kamu menaklukkan seluruh Sindikat Liar's Reactor!`,
        dramatic: true,
      });
      return;
    }

    if (isBoss) {
      this.state.phase = 'relic_draft';
      this.state.relicChoices = this.rollRelicChoices();
      events.push({
        type: 'floor_clear',
        actorId: 'player',
        text: `Boss Lantai ${this.state.floor} tumbang! Pilih 1 Relic Sindikat (+${clearCredits} Credits).`,
        dramatic: true,
      });
    } else {
      this.openEncounter();
      events.push({
        type: 'floor_clear',
        actorId: 'player',
        text: `Lantai ${this.state.floor} bersih (+${clearCredits} Credits)! Memasuki lorong antar-sektor.`,
        dramatic: true,
      });
    }
  }

  private advanceTurn(): void {
    const nextIdx = this.getNextAliveSeatIndex(
      this.state.activeSeatIndex,
      this.state.direction
    );
    this.state.activeSeatIndex = nextIdx;
    this.state.turn += 1;
    const nextSeat = this.state.seats[nextIdx];
    this.state.phase = nextSeat.isPlayer ? 'player_turn' : 'ai_turn';
  }

  private rollRelicChoices(): RelicId[] {
    const unowned = RELIC_LIST.map((r) => r.id).filter(
      (id) => !this.state.relics.includes(id)
    );
    const pool = unowned.length >= 3 ? unowned : RELIC_LIST.map((r) => r.id);
    return this.rng.shuffle([...pool]).slice(0, 3);
  }

  pickRelic(relicId: RelicId): GameEvent[] {
    if (this.state.phase !== 'relic_draft') {
      return [];
    }

    this.grantRelic(relicId);
    this.state.relicChoices = [];
    this.openEncounter();

    const event: GameEvent = {
      type: 'relic_picked',
      actorId: 'player',
      text: `Relic dipasang: ${RELICS[relicId].name} — ${RELICS[relicId].description}`,
      dramatic: true,
    };
    this.pushEvents([event]);
    return [event];
  }

  private grantRelic(relicId: RelicId): void {
    if (!this.state.relics.includes(relicId)) {
      this.state.relics.push(relicId);
      if (relicId === 'lead_apron') {
        const player = this.state.seats[0];
        player.maxHp += 1;
        player.hp += 1;
      }
    }
  }

  private openEncounter(): void {
    const unseen = ENCOUNTERS.filter((e) => !this.state.seenEncounters.includes(e.id));
    const pool = unseen.length > 0 ? unseen : ENCOUNTERS;
    const picked = this.rng.pick(pool);
    if (!this.state.seenEncounters.includes(picked.id)) {
      this.state.seenEncounters.push(picked.id);
    }
    this.state.activeEncounter = picked;
    this.state.encounterOutcome = null;
    this.state.phase = 'encounter';
  }

  chooseEncounter(choiceId: string): EncounterOutcome {
    const enc = this.state.activeEncounter;
    if (this.state.phase !== 'encounter' || !enc) {
      return {
        title: 'Tidak Ada Kejadian',
        resultText: 'Tidak ada encounter aktif saat ini.',
        effects: [],
      };
    }

    const player = this.state.seats[0];
    const effects: string[] = [];
    let title = enc.title;
    let resultText = '';

    const upgradeRandomCard = (): string | null => {
      const candidates = this.state.masterDeck.filter((c) => !c.upgraded && !CARDS[c.id].isCurse);
      if (candidates.length === 0) return null;
      const target = this.rng.pick(candidates);
      target.upgraded = true;
      return CARDS[target.id].name;
    };

    const removeOneCurse = (): string | null => {
      const idx = this.state.masterDeck.findIndex((c) => CARDS[c.id].isCurse);
      if (idx === -1) return null;
      const [removed] = this.state.masterDeck.splice(idx, 1);
      return CARDS[removed.id].name;
    };

    const grantRandomRelic = (): string => {
      const unowned = RELIC_LIST.map((r) => r.id).filter((id) => !this.state.relics.includes(id));
      const picked = unowned.length > 0 ? this.rng.pick(unowned) : this.rng.pick(RELIC_LIST).id;
      this.grantRelic(picked);
      return RELICS[picked].name;
    };

    switch (choiceId) {
      // ── Decontamination Bay (Heal Floor) ──
      case 'decon_heal':
        if (player.hp < player.maxHp) {
          const prev = player.hp;
          player.hp = Math.min(player.maxHp, player.hp + 2);
          effects.push(`+${player.hp - prev} HP`);
          resultText = 'Air berat membilas radiasi dari tubuhmu. Luka bakar mereda.';
        } else {
          player.maxHp += 1;
          player.hp += 1;
          effects.push('+1 Max HP', '+1 HP');
          resultText = 'Kondisi tubuhmu sudah prima; dekontaminasi memperkuat ketahanan inti (+1 Max HP).';
        }
        break;
      case 'decon_upgrade': {
        const upName = upgradeRandomCard();
        this.state.credits += 35;
        effects.push(upName ? `Upgrade: ${upName}★` : 'Semua kartu sudah upgrade', '+35 Credits');
        resultText = 'Kamu mengkalibrasi ulang komponen dek di meja steril.';
        break;
      }
      case 'decon_purge': {
        const purged = removeOneCurse();
        if (purged) {
          effects.push(`Hapus Kutukan: ${purged}`);
        } else if (this.state.masterDeck.length > 5) {
          const basicIdx = this.state.masterDeck.findIndex((c) => c.id === 'boost_10' || c.id === 'vent_15');
          const rmIdx = basicIdx >= 0 ? basicIdx : 0;
          const [rm] = this.state.masterDeck.splice(rmIdx, 1);
          effects.push(`Hapus Kartu: ${CARDS[rm.id].name}`);
        }
        this.state.credits += 50;
        effects.push('+50 Credits');
        resultText = 'Limbah radioaktif dibuang ke bak penampungan.';
        break;
      }

      // ── 1. Leaking Locker ──
      case 'pry_box':
        this.state.credits += 65;
        effects.push('+65 Credits');
        {
          const pool = CARD_LIST.filter((c) => !c.isCurse && c.shopCost > 0);
          const picked = this.rng.pick(pool);
          this.state.masterDeck.push(this.makeCardInstance(picked.id));
          effects.push(`+Kartu: ${picked.name}`);
          if (this.rng.next() < 0.45) {
            this.state.masterDeck.push(this.makeCardInstance('corroded_rod'));
            effects.push('+Kutukan: Batang Berkarat');
          }
        }
        resultText = 'Kotak timbal terbuka paksa dengan bunyi retak keras.';
        break;
      case 'take_manual': {
        const up = upgradeRandomCard();
        effects.push(up ? `Upgrade: ${up}★` : '+25 Credits');
        if (!up) this.state.credits += 25;
        resultText = 'Skema ilegal di buku catatan langsung kamu terapkan ke dek.';
        break;
      }
      case 'engineer_bypass':
        if (this.rng.next() < 0.5) {
          const rName = grantRandomRelic();
          effects.push(`+Relik: ${rName}`);
        } else {
          this.state.credits += 90;
          effects.push('+90 Credits');
        }
        resultText = 'Dengan keahlian Insinyur, kamu melucuti sekering tanpa memicu radiasi.';
        break;

      // ── 2. Dying Technician ──
      case 'give_meds':
        if (this.state.credits >= 35) {
          this.state.credits -= 35;
          player.hp = Math.min(player.maxHp, player.hp + 1);
          const cured = removeOneCurse();
          effects.push('-35 Credits', '+1 HP');
          if (cured) effects.push(`Hapus Kutukan: ${cured}`);
          resultText = 'Teknisi itu mengangguk lemah dan menyuntikkan penawar radiasi kepadamu.';
        } else {
          player.hp = Math.min(player.maxHp, player.hp + 1);
          effects.push('+1 HP (bantuan darurat)');
          resultText = 'Kreditmu kurang, tapi kamu tetap membantunya menutup katup.';
        }
        break;
      case 'loot_key':
        this.state.credits += 80;
        this.pendingExtraGrudgeNextFloor += 12;
        effects.push('+80 Credits', 'Grudge AI Lantai Berikut +12%');
        resultText = 'Kamu merebut kunci gudang. Kabar pengkhianatanmu cepat menyebar.';
        break;
      case 'cultist_blessing':
        if (this.rng.next() < 0.5) {
          player.maxHp += 1;
          player.hp += 1;
          effects.push('+1 Max HP', '+1 HP');
        } else {
          this.state.masterDeck.push(this.makeCardInstance('meltdown_prayer'));
          effects.push('+Kartu: Doa Meltdown');
        }
        resultText = 'Abu Cerenkov membakar telapak tanganmu dengan kekuatan baru.';
        break;

      // ── 3. Bribed Guard ──
      case 'pay_toll':
        if (this.state.credits >= 40) {
          this.state.credits -= 40;
          effects.push('-40 Credits');
        }
        {
          const cured = removeOneCurse();
          if (cured) {
            effects.push(`Hapus Kutukan: ${cured}`);
          } else if (this.state.masterDeck.length > 5) {
            const [rm] = this.state.masterDeck.splice(0, 1);
            effects.push(`Hapus Kartu: ${CARDS[rm.id].name}`);
          }
        }
        resultText = 'Penjaga menyingkirkan palang besi tanpa banyak tanya.';
        break;
      case 'bluff_badge':
        if (this.rng.next() < 0.65) {
          this.state.credits += 55;
          effects.push('+55 Credits');
          resultText = 'Penjaga menelan mentah-mentah gertakanmu dan memberi uang tutup mulut.';
        } else {
          player.hp = Math.max(1, player.hp - 1);
          effects.push('-1 HP');
          resultText = 'Lencana palsumu ketahuan! Pukulan linggis mendarat di bahumu.';
        }
        break;
      case 'conman_flip':
        this.state.credits += 105;
        this.state.masterDeck.push(this.makeCardInstance('silver_tongue'));
        effects.push('+105 Credits', '+Kartu: Lidah Perak');
        resultText = 'Dalam lima menit, penjaga itu malah membeli lencanamu sendiri.';
        break;

      // ── 4. Black Terminal ──
      case 'force_dump':
        this.state.masterDeck.push(this.makeCardInstance('deep_scan'));
        this.state.masterDeck.push(this.makeCardInstance('static_leak'));
        effects.push('+Kartu: Pindai Dalam', '+Kutukan: Kebocoran Statis');
        resultText = 'Data mentah terunduh, tapi lonjakan statis merusak konsol dekmu.';
        break;
      case 'sell_coords':
        this.state.credits += 70;
        effects.push('+70 Credits');
        resultText = 'Modul memori dicabut rapi untuk dijual di Pasar Gelap.';
        break;
      case 'auditor_decrypt': {
        this.state.masterDeck.push(this.makeCardInstance('audit_trail'));
        const up = upgradeRandomCard();
        effects.push('+Kartu: Jejak Audit');
        if (up) effects.push(`Upgrade: ${up}★`);
        resultText = 'Enkripsi Direksi jebol dalam hitungan detik di tangan Auditor.';
        break;
      }

      // ── 5. Isotope Smuggler ──
      case 'buy_vial':
        if (this.state.credits >= 50) {
          this.state.credits -= 50;
          const rName = grantRandomRelic();
          effects.push('-50 Credits', `+Relik: ${rName}`);
          resultText = 'Penyelundup menyerahkan relik terbungkus kain timbal.';
        } else {
          this.state.credits += 25;
          effects.push('+25 Credits (komisi info)');
          resultText = 'Kreditmu tidak cukup, tapi dia memberimu komisi kecil.';
        }
        break;
      case 'steal_crate':
        this.state.masterDeck.push(this.makeCardInstance('plant_isotope'));
        effects.push('+Kartu: Tanam Isotop');
        if (player.hp > 1) {
          player.hp -= 1;
          effects.push('-1 HP');
        }
        resultText = 'Kamu menyambar peti kecil sambil menahan sengatan radiasi.';
        break;
      case 'saboteur_trade':
        this.state.masterDeck.push(this.makeCardInstance('plant_isotope'));
        this.state.credits += 55;
        effects.push('+Kartu: Tanam Isotop', '+55 Credits');
        resultText = 'Jadwal patroli ditukar dengan amunisi sabotase segar.';
        break;

      // ── 6. Cooling Bath ──
      case 'soak_wound':
        player.hp = Math.min(player.maxHp, player.hp + 1);
        effects.push('+1 HP');
        resultText = 'Air berat dingin meredakan demam radiasi di nadimu.';
        break;
      case 'quench_card': {
        const up = upgradeRandomCard();
        const cured = removeOneCurse();
        if (up) effects.push(`Upgrade: ${up}★`);
        if (cured) effects.push(`Hapus Kutukan: ${cured}`);
        if (!up && !cured) {
          this.state.credits += 40;
          effects.push('+40 Credits');
        }
        resultText = 'Komponen dekmu dicelup dan ditempa ulang di kolam dingin.';
        break;
      }

      // ── 7. Vending Shrine ──
      case 'kick_machine':
        if (this.rng.next() < 0.5) {
          this.state.credits += 50;
          effects.push('+50 Credits');
        } else {
          const pPool = CARD_LIST.filter((c) => c.category === 'power' && !c.isCurse);
          const picked = this.rng.pick(pPool);
          this.state.masterDeck.push(this.makeCardInstance(picked.id));
          effects.push(`+Kartu: ${picked.name}`);
        }
        resultText = 'Kaca samping pecah, menjatuhkan barang selundupan dari rak atas.';
        break;
      case 'insert_coin':
        if (this.state.credits >= 25) {
          this.state.credits -= 25;
          effects.push('-25 Credits');
        }
        if (this.rng.next() < 0.5) {
          const rarePool = CARD_LIST.filter((c) => c.shopCost >= 65 && !c.isCurse);
          const picked = this.rng.pick(rarePool);
          this.state.masterDeck.push(this.makeCardInstance(picked.id));
          effects.push(`+Kartu Langka: ${picked.name}`);
        } else {
          const up = upgradeRandomCard();
          effects.push(up ? `Upgrade: ${up}★` : '+45 Credits');
          if (!up) this.state.credits += 45;
        }
        resultText = 'Bungkusan kertas timah berisi suku cadang kelas atas.';
        break;

      // ── 8. Broken Intercom ──
      case 'listen_long': {
        this.state.credits += 40;
        this.pendingStartMultBonus += 0.5;
        const intelPool = CARD_LIST.filter((c) => c.category === 'intel');
        const picked = this.rng.pick(intelPool);
        this.state.masterDeck.push(this.makeCardInstance(picked.id));
        effects.push('+40 Credits', '+0.5× Mult Lantai Berikut', `+Kartu: ${picked.name}`);
        resultText = 'Bisikan di interkom membocorkan kelemahan konsol meja berikutnya.';
        break;
      }
      case 'cut_wire':
        this.state.credits += 60;
        effects.push('+60 Credits');
        resultText = 'Kabel tembaga tebal langsung masuk tas rampasanmu.';
        break;

      // ── 9. Ash Altar ──
      case 'offer_blood':
        if (player.hp > 1) {
          player.hp -= 1;
          effects.push('-1 HP');
        }
        {
          const rName = grantRandomRelic();
          this.state.credits += 75;
          effects.push(`+Relik: ${rName}`, '+75 Credits');
        }
        resultText = 'Tetesan darah di atas abu Cerenkov dibayar kontan oleh altar.';
        break;
      case 'sweep_ash':
        this.state.credits += 35;
        effects.push('+35 Credits');
        resultText = 'Kamu menyapu sisa abu dan mengambil keping kredit di bawahnya.';
        break;

      // ── 10. Calibration Bench ──
      case 'tune_deck': {
        const up = upgradeRandomCard();
        effects.push(up ? `Upgrade: ${up}★` : '+35 Credits');
        if (!up) this.state.credits += 35;
        resultText = 'Osiloskop menyelaraskan ulang sirkuit dekmu.';
        break;
      }
      case 'scrap_parts': {
        this.state.credits += 65;
        effects.push('+65 Credits');
        const cured = removeOneCurse();
        if (cured) effects.push(`Hapus Kutukan: ${cured}`);
        resultText = 'Komponen langka berhasil dipreteli sebelum patroli tiba.';
        break;
      }

      // ── 11. Syndicate Courier ──
      case 'deliver_sealed':
        this.state.credits += 90;
        this.state.masterDeck.push(this.makeCardInstance('static_leak'));
        effects.push('+90 Credits', '+Kutukan: Kebocoran Statis');
        resultText = 'Amplop cokelat itu bergetar statis di saku jaketmu.';
        break;
      case 'open_envelope': {
        const pool = CARD_LIST.filter((c) => c.category === 'sabotage' || c.category === 'intel');
        const picked = this.rng.pick(pool);
        this.state.masterDeck.push(this.makeCardInstance(picked.id));
        effects.push(`+Kartu: ${picked.name}`);
        resultText = 'Di dalam amplop terselip kartu akses konsol Sindikat.';
        break;
      }

      // ── 12. Dead Shift Log ──
      case 'use_keycard':
        player.hp = Math.min(player.maxHp, player.hp + 1);
        this.state.credits += 30;
        effects.push('+1 HP', '+30 Credits');
        resultText = 'Lemari darurat berisi perban steril dan koin kantin.';
        break;
      case 'study_notes': {
        this.state.masterDeck.push(this.makeCardInstance('calibrate'));
        const up = upgradeRandomCard();
        effects.push('+Kartu: Kalibrasi Ulang');
        if (up) effects.push(`Upgrade: ${up}★`);
        resultText = 'Catatan insiden memberimu trik kalibrasi anti-anomali.';
        break;
      }

      default:
        this.state.credits += 30;
        effects.push('+30 Credits');
        resultText = 'Kamu melanjutkan perjalanan menyusuri koridor.';
        break;
    }

    const outcome: EncounterOutcome = { title, resultText, effects };
    this.state.encounterOutcome = outcome;
    this.state.stats.encountersResolved += 1;

    this.pushEvents([
      {
        type: 'encounter',
        actorId: 'player',
        text: `${title}: ${effects.join(', ')}`,
      },
    ]);
    return outcome;
  }

  continueAfterEncounter(): GameState {
    if (this.state.phase !== 'encounter') {
      return this.state;
    }
    this.state.activeEncounter = null;
    this.state.encounterOutcome = null;
    this.openShop();
    return this.state;
  }

  private openShop(): void {
    const discount = this.state.relics.includes('bribe_ledger') ? 0.75 : 1.0;
    const roleId = this.state.roleId;

    const buyableCards = CARD_LIST.filter((c) => !c.isCurse && c.shopCost > 0);
    const weightedCards = [
      ...buyableCards,
      ...buyableCards.filter((c) => c.roleAffinity === roleId),
    ];
    const pickedCardIds: CardId[] = [];
    for (const c of this.rng.shuffle([...weightedCards])) {
      if (!pickedCardIds.includes(c.id)) {
        pickedCardIds.push(c.id);
      }
      if (pickedCardIds.length >= 3) break;
    }

    const unownedRelics = RELIC_LIST.filter((r) => !this.state.relics.includes(r.id));
    const relicPool = unownedRelics.length >= 2 ? unownedRelics : RELIC_LIST;
    const pickedRelics = this.rng.shuffle([...relicPool]).slice(0, 2);

    const shop: ShopOffer = {
      cards: pickedCardIds.map((id) => ({
        id,
        cost: Math.max(10, Math.round(CARDS[id].shopCost * discount)),
        sold: false,
      })),
      relics: pickedRelics.map((r) => ({
        id: r.id,
        cost: Math.max(20, Math.round(r.shopCost * discount)),
        sold: false,
      })),
      upgradeCost: Math.max(15, Math.round(45 * discount)),
      burnCost: Math.max(15, Math.round(40 * discount)),
      healCost: Math.max(15, Math.round(50 * discount)),
      upgradedThisShop: false,
      burnedThisShop: false,
      healedThisShop: false,
    };

    this.state.shop = shop;
    this.state.phase = 'shop';
  }

  buyShopCard(index: number): boolean {
    const shop = this.state.shop;
    if (this.state.phase !== 'shop' || !shop) return false;
    const offer = shop.cards[index];
    if (!offer || offer.sold || this.state.credits < offer.cost) return false;

    this.state.credits -= offer.cost;
    offer.sold = true;
    this.state.masterDeck.push(this.makeCardInstance(offer.id));
    this.pushEvents([
      {
        type: 'shop',
        actorId: 'player',
        text: `Membeli kartu ${CARDS[offer.id].name} (-${offer.cost} Credits).`,
      },
    ]);
    return true;
  }

  buyShopRelic(index: number): boolean {
    const shop = this.state.shop;
    if (this.state.phase !== 'shop' || !shop) return false;
    const offer = shop.relics[index];
    if (!offer || offer.sold || this.state.credits < offer.cost) return false;

    this.state.credits -= offer.cost;
    offer.sold = true;
    this.grantRelic(offer.id);
    this.pushEvents([
      {
        type: 'shop',
        actorId: 'player',
        text: `Membeli relik ${RELICS[offer.id].name} (-${offer.cost} Credits).`,
      },
    ]);
    return true;
  }

  upgradeDeckCard(cardUid: string): boolean {
    const shop = this.state.shop;
    if (this.state.phase !== 'shop' || !shop || shop.upgradedThisShop) return false;
    if (this.state.credits < shop.upgradeCost) return false;

    const card = this.state.masterDeck.find((c) => c.uid === cardUid && !c.upgraded);
    if (!card) return false;

    this.state.credits -= shop.upgradeCost;
    card.upgraded = true;
    shop.upgradedThisShop = true;
    this.pushEvents([
      {
        type: 'shop',
        actorId: 'player',
        text: `Upgrade ${CARDS[card.id].name}★ (-${shop.upgradeCost} Credits).`,
      },
    ]);
    return true;
  }

  burnDeckCard(cardUid: string): boolean {
    const shop = this.state.shop;
    if (this.state.phase !== 'shop' || !shop || shop.burnedThisShop) return false;
    if (this.state.credits < shop.burnCost || this.state.masterDeck.length <= 5) return false;

    const idx = this.state.masterDeck.findIndex((c) => c.uid === cardUid);
    if (idx === -1) return false;

    this.state.credits -= shop.burnCost;
    const [removed] = this.state.masterDeck.splice(idx, 1);
    shop.burnedThisShop = true;
    this.pushEvents([
      {
        type: 'shop',
        actorId: 'player',
        text: `Membakar kartu ${CARDS[removed.id].name} (-${shop.burnCost} Credits).`,
      },
    ]);
    return true;
  }

  healAtShop(): boolean {
    const shop = this.state.shop;
    if (this.state.phase !== 'shop' || !shop || shop.healedThisShop) return false;
    const player = this.state.seats[0];
    if (this.state.credits < shop.healCost || player.hp >= player.maxHp) return false;

    this.state.credits -= shop.healCost;
    player.hp = Math.min(player.maxHp, player.hp + 1);
    shop.healedThisShop = true;
    this.pushEvents([
      {
        type: 'shop',
        actorId: 'player',
        text: `Pulih +1 HP di Pasar Gelap (-${shop.healCost} Credits).`,
      },
    ]);
    return true;
  }

  leaveShop(): GameEvent[] {
    if (this.state.phase !== 'shop') {
      return [];
    }
    this.state.shop = null;
    const events: GameEvent[] = [];
    this.startNextFloor(events);
    this.pushEvents(events);
    return events;
  }

  enterEndless(): GameEvent[] {
    if (this.state.phase !== 'victory') {
      return [];
    }
    this.state.endlessMode = true;
    const events: GameEvent[] = [];
    this.startNextFloor(events);
    this.pushEvents(events);
    return events;
  }

  private startNextFloor(events: GameEvent[]): void {
    this.state.floor += 1;
    this.state.direction = 1;
    this.state.lastPlayedCardId = null;
    this.state.lastPlayedById = null;
    this.state.lastBluff = null;
    this.state.apronUsedThisFloor = false;
    this.cardsPlayedThisFloor = 0;
    this.lastPlayerUsedIntel = false;

    const player = this.state.seats[0];
    player.hand = [];
    player.gaslightGuard = false;
    player.tell = 'calm';
    player.plantedIsotopes = 0;

    // Heal / Decontamination Bay floor at 3, 7, 11, 15 (and every floor % 4 === 3 in Endless)
    if (this.state.floor % 4 === 3) {
      this.state.bossAnomaly = null;
      this.state.activeEncounter = DECON_BAY_ENCOUNTER;
      this.state.encounterOutcome = null;
      this.state.phase = 'encounter';
      events.push({
        type: 'encounter',
        actorId: 'player',
        text: `Memasuki Lantai ${this.state.floor}: DECONTAMINATION BAY (Lantai Heal)!`,
        dramatic: true,
      });
      return;
    }

    const bossAnomaly = getBossForFloor(this.state.floor);
    this.state.bossAnomaly = bossAnomaly;

    const extraGrudge = this.pendingExtraGrudgeNextFloor;
    this.pendingExtraGrudgeNextFloor = 0;

    const newAis = createAiSeats(this.state.floor, this.rng, {
      roleId: this.state.roleId,
      bossAnomaly,
      extraGrudge,
    });
    for (const ai of newAis) {
      const prev = this.state.seats.find((s) => s.id === ai.id);
      if (prev) {
        ai.grudge = Math.max(ai.grudge, prev.grudge);
        ai.trust = Math.min(ai.trust, prev.trust);
      }
    }

    this.state.seats = [player, ...newAis];
    this.state.playerDraw = this.rng.shuffle(this.state.masterDeck.map((c) => ({ ...c })));
    this.state.playerDiscard = [];
    this.state.deck = createAiDeck(this.rng);
    this.state.discard = [];

    this.setupFloorReactor(this.state);
    this.addMult(0.5 + this.pendingStartMultBonus);
    this.pendingStartMultBonus = 0;
    this.applyFloorStartRelics(this.state);

    this.drawPlayerCards(this.state, player, HAND_SIZE);
    for (const ai of newAis) {
      this.drawAiCards(this.state, ai, HAND_SIZE);
    }

    this.state.activeSeatIndex = 0;
    this.state.phase = 'player_turn';

    events.push({
      type: bossAnomaly ? 'boss_rule' : 'floor_clear',
      actorId: 'player',
      text: bossAnomaly
        ? `Lantai ${this.state.floor} BOSS ANOMALI: ${bossAnomaly.name} — ${bossAnomaly.ruleTitle}!`
        : `Memasuki Lantai ${this.state.floor}/${this.state.maxFloors}! Multiplier awal: ${this.state.multiplier}×.`,
      multiplier: this.state.multiplier,
      dramatic: true,
    });
  }

  getShareText(): string {
    const mode = this.state.isDaily ? 'DAILY' : 'SEED';
    const role = ROLES[this.state.roleId];
    const floorText = this.state.endlessMode
      ? `ENDLESS Lantai ${this.state.floor}`
      : this.state.phase === 'victory'
      ? `MENANG (Lantai ${this.state.maxFloors}/${this.state.maxFloors})`
      : `Lantai ${this.state.floor}/${this.state.maxFloors}`;
    const relicTags =
      this.state.relics.length > 0
        ? this.state.relics.map((r) => RELICS[r].name).join(', ')
        : 'Tanpa Relic';

    return [
      `☢️ LIAR'S REACTOR v2.0 [${mode}: ${this.state.seed}]`,
      `Operator: ${role.name} | Hasil: ${floorText} | Skor: ${this.state.score} | Peak: ${this.state.stats.peakMultiplier}×`,
      `Bluff Lolos: ${this.state.stats.bluffsPulled} | AI Hangus: ${this.state.stats.aisFried} | Boss: ${this.state.stats.bossesCleared}`,
      `Relic: ${relicTags}`,
      this.state.stats.causeOfDeath
        ? `Autopsi: ${this.state.stats.causeOfDeath}`
        : 'Status: Sindikat Takluk!',
    ].join('\n');
  }
}
