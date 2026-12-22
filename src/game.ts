import {
  chooseAiAction,
  createAiSeats,
  evaluatePlayerBluff,
  recordGrudgeEvent,
} from './ai.ts';
import { CARDS, createDeck } from './cards.ts';
import { RELIC_LIST, RELICS } from './relics.ts';
import { getRandomSeed, getTodaySeed, SeededRng } from './rng.ts';
import type {
  BluffType,
  CardId,
  GameEvent,
  GameState,
  RelicId,
  Seat,
} from './types.ts';

const HAND_SIZE = 4;
const MAX_FLOORS = 5;

export class GameEngine {
  readonly state: GameState;
  private rng: SeededRng;

  constructor(seed?: string, isDaily = false) {
    const resolvedSeed = seed ?? (isDaily ? getTodaySeed() : getRandomSeed());
    this.rng = new SeededRng(resolvedSeed);
    this.state = this.buildInitialState(resolvedSeed, isDaily);
  }

  startRun(seed?: string, isDaily = false): GameState {
    const resolvedSeed = seed ?? (isDaily ? getTodaySeed() : getRandomSeed());
    this.rng = new SeededRng(resolvedSeed);
    const fresh = this.buildInitialState(resolvedSeed, isDaily);
    Object.assign(this.state, fresh);
    return this.state;
  }

  private buildInitialState(seed: string, isDaily: boolean): GameState {
    const player: Seat = {
      id: 'player',
      name: 'KAMU',
      title: 'Operator Liar',
      isPlayer: true,
      alive: true,
      hp: 2,
      maxHp: 2,
      hand: [],
      grudge: 0,
      trust: 100,
      tell: 'calm',
      speech: '',
      gaslightGuard: false,
      intelMin: 75,
      intelMax: 115,
    };

    const seats: Seat[] = [player, ...createAiSeats(1, this.rng)];
    const deck = createDeck(this.rng);

    const state: GameState = {
      seed,
      isDaily,
      phase: 'player_turn',
      floor: 1,
      maxFloors: MAX_FLOORS,
      turn: 1,
      heat: 20,
      displayedHeat: 20,
      threshold: 95,
      knownMin: 75,
      knownMax: 115,
      falseGaugeOffset: 0,
      multiplier: 1.0,
      score: 0,
      direction: 1,
      activeSeatIndex: 0,
      lastPlayedCardId: null,
      lastPlayedById: null,
      lastBluff: null,
      seats,
      deck,
      discard: [],
      relics: [],
      relicChoices: [],
      grudgeLog: [],
      eventLog: [],
      stats: {
        turnsSurvived: 0,
        bluffsPulled: 0,
        liesCaught: 0,
        aisFried: 0,
        peakHeat: 20,
        peakMultiplier: 1.0,
        causeOfDeath: '',
      },
    };

    this.setupFloorReactor(state);
    for (const seat of state.seats) {
      this.drawCards(state, seat, HAND_SIZE);
    }

    return state;
  }

  private setupFloorReactor(state: GameState): void {
    const floor = state.floor;
    const minThresh = Math.max(76, 90 - (floor - 1) * 3);
    const maxThresh = Math.max(92, 108 - (floor - 1) * 3);
    state.threshold = this.rng.int(minThresh, maxThresh);

    const baseHeat = this.rng.int(16 + (floor - 1) * 2, 22 + (floor - 1) * 2);
    state.heat = baseHeat;
    state.displayedHeat = baseHeat;
    state.falseGaugeOffset = 0;

    state.knownMin = Math.max(60, minThresh - 10);
    state.knownMax = Math.min(125, maxThresh + 10);

    if (state.relics.includes('dirty_geiger')) {
      this.narrowWindow(state, 0.45);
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

  private drawCards(state: GameState, seat: Seat, count: number): void {
    for (let i = 0; i < count; i++) {
      if (state.deck.length === 0) {
        if (state.discard.length > 0) {
          state.deck = this.rng.shuffle([...state.discard]);
          state.discard = [];
        } else {
          state.deck = createDeck(this.rng);
        }
      }
      const card = state.deck.pop();
      if (card) seat.hand.push(card);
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
    this.state.multiplier = this.roundMult(this.state.multiplier + delta);
    if (this.state.multiplier > this.state.stats.peakMultiplier) {
      this.state.stats.peakMultiplier = this.state.multiplier;
    }
  }

  private pushEvents(events: GameEvent[]): void {
    this.state.eventLog.push(...events);
    if (this.state.eventLog.length > 80) {
      this.state.eventLog.splice(0, this.state.eventLog.length - 80);
    }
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

    const [card] = player.hand.splice(cardIdx, 1);
    this.state.discard.push(card);
    player.gaslightGuard = false;

    const events: GameEvent[] = [];
    this.executeCard(player, card.id, events);

    // Evaluate bluff after card effect
    if (bluff !== 'none') {
      const bluffRes = evaluatePlayerBluff(this.state, bluff, card.id, this.rng);
      events.push(...bluffRes.events);
    }

    this.state.lastPlayedCardId = card.id;
    this.state.lastPlayedById = player.id;
    this.state.stats.turnsSurvived += 1;
    this.state.score += Math.round(40 * this.state.multiplier);

    this.drawCards(this.state, player, Math.max(0, HAND_SIZE - player.hand.length));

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

    if (ai.hand.length === 0) {
      this.drawCards(this.state, ai, HAND_SIZE);
    }

    ai.gaslightGuard = false;
    const decision = chooseAiAction(this.state, ai, this.rng);
    const cardIdx = ai.hand.findIndex((c) => c.uid === decision.cardUid);
    const [card] = ai.hand.splice(cardIdx >= 0 ? cardIdx : 0, 1);
    this.state.discard.push(card);

    ai.speech = decision.speech;
    const events: GameEvent[] = [];

    this.executeCard(ai, card.id, events);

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
    this.drawCards(this.state, ai, Math.max(0, HAND_SIZE - ai.hand.length));

    const exploded = this.checkMeltdown(ai, events);
    if (!exploded) {
      this.advanceTurn();
    }

    this.pushEvents(events);
    return events;
  }

  private executeCard(actor: Seat, cardId: CardId, events: GameEvent[]): void {
    const def = CARDS[cardId];
    const isPlayer = actor.isPlayer;
    const hasTungsten = isPlayer && this.state.relics.includes('tungsten_core');
    const hasBloodPact = isPlayer && this.state.relics.includes('blood_pact') && actor.hp === 1;
    const hasOverclockCoil = isPlayer && this.state.relics.includes('overclock_coil');
    const hasParanoidMirror = isPlayer && this.state.relics.includes('paranoid_mirror');
    const hasLastLaugh = isPlayer && this.state.relics.includes('last_laugh');

    let deltaHeat = 0;
    let multGain = 0;
    let resolvedId: CardId = cardId;

    if (cardId === 'mirror') {
      if (this.state.lastPlayedCardId && this.state.lastPlayedCardId !== 'mirror') {
        resolvedId = this.state.lastPlayedCardId;
      } else {
        deltaHeat = 10;
      }
      multGain += 0.4;
      if (hasParanoidMirror) {
        multGain += 0.8;
        actor.gaslightGuard = true;
      }
    }

    if (cardId !== 'mirror' || resolvedId !== 'mirror') {
      switch (resolvedId) {
        case 'boost_10':
          deltaHeat = 10 + (hasTungsten ? 5 : 0);
          multGain += 0.2 + (hasTungsten ? 0.4 : 0);
          break;
        case 'boost_25':
          deltaHeat = 25 + (hasTungsten ? 5 : 0);
          multGain += 0.5 + (hasTungsten ? 0.4 : 0);
          break;
        case 'vent_15':
          if (hasLastLaugh && this.state.heat >= 65) {
            deltaHeat = -25;
            multGain += 0.9;
          } else {
            deltaHeat = -15;
            multGain += 0.1;
          }
          break;
        case 'overclock_x2':
          deltaHeat = this.state.heat;
          multGain += 1.0 + (hasOverclockCoil ? 1.0 : 0);
          if (hasOverclockCoil) {
            this.drawCards(this.state, actor, 1);
          }
          break;
        case 'reverse':
          this.state.direction = (this.state.direction * -1) as 1 | -1;
          deltaHeat = 5;
          multGain += 0.3 + (hasOverclockCoil ? 1.0 : 0);
          if (hasOverclockCoil) {
            this.drawCards(this.state, actor, 1);
          }
          events.push({
            type: 'reverse',
            actorId: actor.id,
            text: `${actor.name} membalik arah putaran meja!`,
          });
          break;
        case 'peek_wire':
          multGain += 0.2;
          if (isPlayer) {
            this.narrowWindow(this.state, 0.45);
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
            events.push({
              type: 'peek',
              actorId: actor.id,
              text: `${actor.name} mengintip kabel inti reaktor.`,
            });
          }
          break;
        case 'false_gauge':
          deltaHeat = 5;
          multGain += 0.4;
          if (isPlayer) {
            this.state.falseGaugeOffset = -this.rng.int(14, 22);
          } else {
            this.state.falseGaugeOffset = this.rng.int(8, 15);
          }
          break;
        case 'counter_gaslight':
          actor.gaslightGuard = true;
          multGain += 0.3 + (hasParanoidMirror ? 0.8 : 0);
          break;
        case 'siphon': {
          deltaHeat = 8;
          multGain += 0.3;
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
          deltaHeat = 12;
          multGain += 0.3;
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
            } else if (target.hand.length > 0) {
              const dropIdx = this.rng.int(0, target.hand.length - 1);
              const [dropped] = target.hand.splice(dropIdx, 1);
              this.state.discard.push(dropped);
              this.drawCards(this.state, target, 1);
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
        case 'overload':
          deltaHeat = 35 + (hasTungsten ? 5 : 0);
          multGain += 1.5 + (hasTungsten ? 0.4 : 0);
          break;
        case 'mirror':
          break;
      }
    }

    if (hasBloodPact) {
      multGain += 1.0;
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
      text: `${actor.name} memainkan ${def.name} (${deltaHeat >= 0 ? `+${deltaHeat}` : deltaHeat}% panas).`,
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
      if (actor.hp <= 0) {
        this.state.phase = 'game_over';
        this.state.stats.causeOfDeath = `Hangus di Lantai ${this.state.floor} pada panas ${this.state.heat}% (ambang ${this.state.threshold}%).`;
        return true;
      }
    } else if (actor.hp <= 0) {
      actor.alive = false;
      this.state.stats.aisFried += 1;
      this.state.score += Math.round(300 * this.state.multiplier);
      if (this.state.relics.includes('chain_reaction')) {
        this.addMult(1.5);
      }
    }

    const anyAiAlive = this.state.seats.some((s) => !s.isPlayer && s.alive);
    if (!anyAiAlive) {
      if (this.state.floor >= this.state.maxFloors) {
        this.state.phase = 'victory';
        this.state.score += Math.round(1000 * this.state.multiplier);
        events.push({
          type: 'floor_clear',
          actorId: 'player',
          text: `Lantai ${this.state.floor} bersih! Kamu menaklukkan seluruh Sindikat Liar's Reactor!`,
          dramatic: true,
        });
      } else {
        this.state.phase = 'relic_draft';
        this.state.relicChoices = this.rollRelicChoices();
        events.push({
          type: 'floor_clear',
          actorId: 'player',
          text: `Lantai ${this.state.floor} bersih! Pilih 1 Relic Sindikat.`,
          dramatic: true,
        });
      }
      return true;
    }

    // Reset reactor and continue on this floor
    const chainBonus = this.state.relics.includes('chain_reaction') ? 5 : 0;
    this.state.heat = Math.max(10, this.rng.int(18, 25) - chainBonus);
    this.state.displayedHeat = this.state.heat;
    this.state.falseGaugeOffset = 0;

    const minThresh = Math.max(76, 90 - (this.state.floor - 1) * 3);
    const maxThresh = Math.max(92, 108 - (this.state.floor - 1) * 3);
    this.state.threshold = this.rng.int(minThresh, maxThresh);
    this.state.knownMin = Math.max(60, minThresh - 10);
    this.state.knownMax = Math.min(125, maxThresh + 10);
    if (this.state.relics.includes('dirty_geiger')) {
      this.narrowWindow(this.state, 0.45);
    }

    this.advanceTurn();
    return true;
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
    const shuffled = this.rng.shuffle([...pool]);
    return shuffled.slice(0, 3);
  }

  pickRelic(relicId: RelicId): GameEvent[] {
    if (this.state.phase !== 'relic_draft' && this.state.phase !== 'floor_clear') {
      return [];
    }

    if (!this.state.relics.includes(relicId)) {
      this.state.relics.push(relicId);
      if (relicId === 'lead_apron') {
        const player = this.state.seats[0];
        player.maxHp += 1;
        player.hp += 1;
      }
    }

    this.state.relicChoices = [];
    this.state.phase = 'floor_clear';

    const event: GameEvent = {
      type: 'relic_picked',
      actorId: 'player',
      text: `Relic dipasang: ${RELICS[relicId].name} — ${RELICS[relicId].description}`,
      dramatic: true,
    };
    this.pushEvents([event]);
    return [event];
  }

  nextFloor(): GameEvent[] {
    if (this.state.phase !== 'floor_clear' && this.state.phase !== 'relic_draft') {
      return [];
    }

    if (this.state.floor >= this.state.maxFloors) {
      this.state.phase = 'victory';
      return [];
    }

    this.state.floor += 1;
    this.state.direction = 1;
    this.state.lastPlayedCardId = null;
    this.state.lastPlayedById = null;
    this.state.lastBluff = null;

    const player = this.state.seats[0];
    player.hand = [];
    player.gaslightGuard = false;
    player.tell = 'calm';

    const newAis = createAiSeats(this.state.floor, this.rng);
    // Preserve grudge memory across floors!
    for (const ai of newAis) {
      const prev = this.state.seats.find((s) => s.id === ai.id);
      if (prev) {
        ai.grudge = Math.max(ai.grudge, prev.grudge);
        ai.trust = Math.min(ai.trust, prev.trust);
      }
    }

    this.state.seats = [player, ...newAis];
    this.state.deck = createDeck(this.rng);
    this.state.discard = [];
    this.setupFloorReactor(this.state);

    for (const seat of this.state.seats) {
      this.drawCards(this.state, seat, HAND_SIZE);
    }

    this.state.activeSeatIndex = 0;
    this.state.phase = 'player_turn';
    this.addMult(0.5);

    const event: GameEvent = {
      type: 'floor_clear',
      actorId: 'player',
      text: `Memasuki Lantai ${this.state.floor}/${this.state.maxFloors}! Multiplier awal: ${this.state.multiplier}×.`,
      multiplier: this.state.multiplier,
      dramatic: true,
    };
    this.pushEvents([event]);
    return [event];
  }

  getShareText(): string {
    const mode = this.state.isDaily ? 'DAILY' : 'SEED';
    const status =
      this.state.phase === 'victory'
        ? 'MENANG (Lantai 5/5)'
        : `Lantai ${this.state.floor}/${this.state.maxFloors}`;
    const relicTags =
      this.state.relics.length > 0
        ? this.state.relics.map((r) => RELICS[r].name).join(', ')
        : 'Tanpa Relic';

    return [
      `☢️ LIAR'S REACTOR [${mode}: ${this.state.seed}]`,
      `Hasil: ${status} | Skor: ${this.state.score} | Peak: ${this.state.stats.peakMultiplier}×`,
      `Bluff Lolos: ${this.state.stats.bluffsPulled} | AI Hangus: ${this.state.stats.aisFried}`,
      `Relic: ${relicTags}`,
      this.state.stats.causeOfDeath
        ? `Autopsi: ${this.state.stats.causeOfDeath}`
        : 'Status: Sindikat Takluk!',
    ].join('\n');
  }
}
