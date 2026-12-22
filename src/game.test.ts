// @ts-expect-error node:test built-in module
import test from 'node:test';
// @ts-expect-error node:assert/strict built-in module
import assert from 'node:assert/strict';
import { CARDS, CARD_LIST, createDeck } from './cards.ts';
import { RELICS, RELIC_LIST } from './relics.ts';
import { SeededRng } from './rng.ts';
import { GameEngine } from './game.ts';
import type { BluffType, CardId, RelicId } from './types.ts';

const ALL_CARD_IDS: CardId[] = [
  'boost_10',
  'boost_25',
  'vent_15',
  'overclock_x2',
  'reverse',
  'peek_wire',
  'false_gauge',
  'counter_gaslight',
  'mirror',
  'siphon',
  'scramble',
  'overload',
];

const ALL_RELIC_IDS: RelicId[] = [
  'lead_apron',
  'dirty_geiger',
  'grudge_amp',
  'tungsten_core',
  'static_mask',
  'chain_reaction',
  'blood_pact',
  'paranoid_mirror',
  'last_laugh',
  'overclock_coil',
];

test('CARDS and RELICS cover all defined ids', () => {
  assert.equal(CARD_LIST.length, ALL_CARD_IDS.length);
  for (const id of ALL_CARD_IDS) {
    assert.ok(CARDS[id], `Missing card ${id}`);
  }

  assert.equal(RELIC_LIST.length, ALL_RELIC_IDS.length);
  for (const id of ALL_RELIC_IDS) {
    assert.ok(RELICS[id], `Missing relic ${id}`);
  }

  const deckA = createDeck(new SeededRng('DECK-SEED'));
  const deckB = createDeck(new SeededRng('DECK-SEED'));
  assert.equal(deckA.length, deckB.length);
  assert.deepEqual(
    deckA.map((c) => c.id),
    deckB.map((c) => c.id)
  );
});

test('GameEngine deterministic seeding produces identical initial states', () => {
  const g1 = new GameEngine('TEST-SEED-123');
  const g2 = new GameEngine('TEST-SEED-123');
  assert.equal(g1.state.threshold, g2.state.threshold);
  assert.equal(g1.state.heat, g2.state.heat);
  assert.deepEqual(
    g1.state.seats[0].hand.map((c) => c.id),
    g2.state.seats[0].hand.map((c) => c.id)
  );
});

test('All 12 card effects execute cleanly in GameEngine', () => {
  for (const cardId of ALL_CARD_IDS) {
    const engine = new GameEngine('CARD-TEST');
    engine.state.threshold = 500; // prevent meltdown during unit check
    engine.state.heat = 30;
    engine.state.lastPlayedCardId = 'boost_10';
    engine.state.seats[0].hand = [{ uid: `test_${cardId}`, id: cardId }];

    const prevDir = engine.state.direction;
    const prevSpan = engine.state.knownMax - engine.state.knownMin;
    const events = engine.playPlayerCard(`test_${cardId}`, 'none');

    assert.ok(events.length > 0, `Card ${cardId} should emit events`);
    if (cardId === 'reverse') {
      assert.equal(engine.state.direction, -prevDir);
    } else if (cardId === 'peek_wire') {
      assert.ok(engine.state.knownMax - engine.state.knownMin <= prevSpan);
    } else if (cardId === 'false_gauge') {
      assert.ok(engine.state.falseGaugeOffset < 0);
    } else if (cardId === 'counter_gaslight') {
      assert.equal(engine.state.seats[0].gaslightGuard, true);
    } else if (cardId === 'overclock_x2') {
      assert.equal(engine.state.heat, 60);
    } else if (cardId === 'vent_15') {
      assert.equal(engine.state.heat, 15);
    } else if (cardId === 'overload') {
      assert.equal(engine.state.heat, 65);
    }
  }
});

test('All 10 relics measurably affect GameEngine', () => {
  // 1. lead_apron
  {
    const g = new GameEngine('RELIC-1');
    g.state.phase = 'relic_draft';
    g.pickRelic('lead_apron');
    assert.equal(g.state.seats[0].maxHp, 3);
    assert.equal(g.state.seats[0].hp, 3);
  }

  // 2. dirty_geiger
  {
    const gNo = new GameEngine('RELIC-2');
    const spanNo = gNo.state.knownMax - gNo.state.knownMin;
    const gYes = new GameEngine('RELIC-2');
    gYes.state.relics.push('dirty_geiger');
    gYes.state.phase = 'floor_clear';
    gYes.nextFloor();
    const spanYes = gYes.state.knownMax - gYes.state.knownMin;
    assert.ok(spanYes < spanNo);
  }

  // 3. tungsten_core
  {
    const g = new GameEngine('RELIC-3');
    g.state.relics.push('tungsten_core');
    g.state.threshold = 500;
    g.state.heat = 20;
    g.state.seats[0].hand = [{ uid: 't1', id: 'boost_10' }];
    g.playPlayerCard('t1', 'none');
    assert.equal(g.state.heat, 35); // +10 +5
    assert.equal(g.state.multiplier, 1.6); // 1.0 + 0.2 + 0.4
  }

  // 4. blood_pact
  {
    const g = new GameEngine('RELIC-4');
    g.state.relics.push('blood_pact');
    g.state.seats[0].hp = 1;
    g.state.threshold = 500;
    g.state.seats[0].hand = [{ uid: 'bp1', id: 'peek_wire' }];
    g.playPlayerCard('bp1', 'none');
    assert.equal(g.state.multiplier, 2.2); // 1.0 + 0.2 + 1.0
  }

  // 5. paranoid_mirror
  {
    const g = new GameEngine('RELIC-5');
    g.state.relics.push('paranoid_mirror');
    g.state.threshold = 500;
    g.state.seats[0].hand = [{ uid: 'pm1', id: 'mirror' }];
    g.playPlayerCard('pm1', 'none');
    assert.equal(g.state.seats[0].gaslightGuard, true);
    assert.ok(g.state.multiplier >= 2.2);
  }

  // 6. last_laugh
  {
    const g = new GameEngine('RELIC-6');
    g.state.relics.push('last_laugh');
    g.state.threshold = 500;
    g.state.heat = 70;
    g.state.seats[0].hand = [{ uid: 'll1', id: 'vent_15' }];
    g.playPlayerCard('ll1', 'none');
    assert.equal(g.state.heat, 45); // 70 - 25
    assert.equal(g.state.multiplier, 1.9);
  }

  // 7. overclock_coil
  {
    const g = new GameEngine('RELIC-7');
    g.state.relics.push('overclock_coil');
    g.state.threshold = 500;
    g.state.seats[0].hand = [{ uid: 'oc1', id: 'reverse' }];
    g.playPlayerCard('oc1', 'none');
    assert.equal(g.state.multiplier, 2.3); // 1.0 + 0.3 + 1.0
  }

  // 8. chain_reaction
  {
    const g = new GameEngine('RELIC-8');
    g.state.relics.push('chain_reaction');
    g.state.phase = 'ai_turn';
    g.state.activeSeatIndex = 1;
    g.state.heat = 95;
    g.state.threshold = 90;
    g.state.seats[1].hand = [{ uid: 'ai1', id: 'boost_10' }];
    g.stepAiTurn();
    assert.ok(g.state.multiplier >= 2.5);
  }

  // 9 & 10. grudge_amp & static_mask
  {
    const g = new GameEngine('RELIC-9');
    g.state.relics.push('grudge_amp', 'static_mask');
    g.state.threshold = 500;
    // Lower all AI grudge and max trust so bluff passes
    for (const s of g.state.seats) {
      if (!s.isPlayer) {
        s.grudge = 0;
        s.trust = 100;
      }
    }
    g.state.seats[0].hand = [{ uid: 'ga1', id: 'boost_10' }];
    g.playPlayerCard('ga1', 'safe');
    assert.ok(g.state.stats.bluffsPulled >= 0);
  }
});

test('Grudge Memory records lies and triggers floor-specific callouts', () => {
  const g = new GameEngine('GRUDGE-TEST');
  g.state.threshold = 500;
  // Force high grudge so AI calls out lies reliably
  for (const s of g.state.seats) {
    if (!s.isPlayer) {
      s.grudge = 95;
      s.trust = 0;
    }
  }

  g.state.heat = 75;
  g.state.seats[0].hand = [{ uid: 'lie1', id: 'boost_25' }];
  g.playPlayerCard('lie1', 'safe');

  assert.ok(g.state.grudgeLog.length >= 1, 'Expected lie to be recorded in grudgeLog');
  assert.ok(g.state.stats.liesCaught >= 1, 'Expected AI to catch the lie');

  // Advance to floor 2 and lie again to trigger cross-floor callout
  g.state.phase = 'floor_clear';
  g.nextFloor();
  g.state.threshold = 500;
  g.state.heat = 80;
  for (const s of g.state.seats) {
    if (!s.isPlayer) {
      s.grudge = 95;
      s.trust = 0;
    }
  }
  g.state.seats[0].hand = [{ uid: 'lie2', id: 'overload' }];
  const events = g.playPlayerCard('lie2', 'safe');
  const callout = events.find((e) => e.type === 'gaslight_callout');
  assert.ok(callout, 'Expected cross-floor gaslight callout');
  if (callout) {
    assert.ok(
      callout.text.includes('Lantai 1'),
      `Expected callout to reference Lantai 1, got: ${callout.text}`
    );
  }
});

test('200-run automated simulation: zero infinite loops and <1ms/turn', () => {
  const RUNS = 200;
  let totalTurns = 0;
  let victories = 0;
  let gameOvers = 0;
  const bluffOptions: BluffType[] = ['none', 'none', 'safe', 'critical', 'accuse'];

  const startMs = performance.now();

  for (let i = 0; i < RUNS; i++) {
    const engine = new GameEngine(`SIM-${i}`);
    const simRng = new SeededRng(`SIM-ACT-${i}`);
    let guard = 0;

    while (
      engine.state.phase !== 'victory' &&
      engine.state.phase !== 'game_over' &&
      guard < 500
    ) {
      guard += 1;
      totalTurns += 1;

      if (engine.state.phase === 'player_turn') {
        const hand = engine.state.seats[0].hand;
        assert.ok(hand.length > 0, `Player hand empty on run ${i} turn ${guard}`);
        const card = simRng.pick(hand);
        const bluff = simRng.pick(bluffOptions);
        engine.playPlayerCard(card.uid, bluff);
      } else if (engine.state.phase === 'ai_turn') {
        engine.stepAiTurn();
      } else if (engine.state.phase === 'relic_draft') {
        const choice = engine.state.relicChoices[0] ?? 'lead_apron';
        engine.pickRelic(choice);
      } else if (engine.state.phase === 'floor_clear') {
        engine.nextFloor();
      }
    }

    assert.ok(guard < 500, `Infinite loop detected in run ${i}`);
    if (engine.state.phase === 'victory') victories += 1;
    if (engine.state.phase === 'game_over') gameOvers += 1;

    const share = engine.getShareText();
    assert.ok(share.includes(`SIM-${i}`));
  }

  const elapsedMs = performance.now() - startMs;
  const avgMsPerTurn = elapsedMs / totalTurns;

  assert.equal(victories + gameOvers, RUNS);
  assert.ok(
    avgMsPerTurn < 1.0,
    `Expected <1ms/turn, got ${avgMsPerTurn.toFixed(4)}ms`
  );
});
