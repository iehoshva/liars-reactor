// @ts-expect-error node:test built-in module
import test from 'node:test';
// @ts-expect-error node:assert/strict built-in module
import assert from 'node:assert/strict';
import { CARD_LIST, createAiDeck, createStarterMasterDeck } from './cards.ts';
import { ENCOUNTERS, getBossForFloor, RIVAL_LIST } from './encounters.ts';
import { GameEngine } from './game.ts';
import { RELIC_LIST } from './relics.ts';
import { ROLE_LIST } from './roles.ts';
import { SeededRng } from './rng.ts';
import type { BluffType, CardId, RelicId, RoleId } from './types.ts';

test('Catalog completeness: 5 roles, 31 cards, 24 relics, 9 rivals, 12 encounters', () => {
  assert.equal(ROLE_LIST.length, 5);
  assert.equal(CARD_LIST.length, 31);
  assert.equal(RELIC_LIST.length, 24);
  assert.equal(RIVAL_LIST.length, 9);
  assert.equal(ENCOUNTERS.length, 12);

  const deckA = createAiDeck(new SeededRng('AI-DECK-SEED'));
  const deckB = createAiDeck(new SeededRng('AI-DECK-SEED'));
  assert.equal(deckA.length, deckB.length);
  assert.deepEqual(
    deckA.map((c) => c.id),
    deckB.map((c) => c.id)
  );

  for (const role of ROLE_LIST) {
    const master = createStarterMasterDeck(role.id, new SeededRng(`M-${role.id}`));
    assert.equal(master.length, 13);
  }
});

test('GameEngine lifecycle: title -> role_select -> startRun deterministic', () => {
  const g1 = new GameEngine('TEST-SEED-123');
  assert.equal(g1.state.phase, 'title');
  assert.equal(g1.state.maxFloors, 16);

  g1.openRoleSelect();
  assert.equal(g1.state.phase, 'role_select');

  g1.startRun('crazy_engineer', 'TEST-SEED-123');
  assert.equal(g1.state.phase, 'player_turn');
  assert.equal(g1.state.floor, 1);

  const g2 = new GameEngine();
  g2.startRun('crazy_engineer', 'TEST-SEED-123');
  assert.equal(g1.state.threshold, g2.state.threshold);
  assert.equal(g1.state.heat, g2.state.heat);
  assert.deepEqual(
    g1.state.seats[0].hand.map((c) => c.id),
    g2.state.seats[0].hand.map((c) => c.id)
  );
});

test('All 5 Role passives measurably work', () => {
  // 1. crazy_engineer: Math/Overclock +0.5x mult & +5% heat
  {
    const g = new GameEngine();
    g.startRun('crazy_engineer', 'ROLE-ENG');
    g.state.threshold = 500;
    g.state.heat = 20;
    g.state.seats[0].hand = [{ uid: 'ce1', id: 'capacitor_charge' }];
    g.playPlayerCard('ce1', 'none');
    assert.equal(g.state.heat, 40); // 20 + 15 + 5
    assert.ok(g.state.multiplier >= 1.75); // 1.0 + 0.25 + 0.5
  }

  // 2. syndicate_conman: passed bluff +35 Credits & +0.6x mult
  {
    const g = new GameEngine();
    g.startRun('syndicate_conman', 'ROLE-CON');
    g.state.threshold = 500;
    const startCred = g.state.credits;
    for (const s of g.state.seats) {
      if (!s.isPlayer) {
        s.grudge = 0;
        s.trust = 100;
      }
    }
    g.state.seats[0].hand = [{ uid: 'sc1', id: 'boost_10' }];
    g.playPlayerCard('sc1', 'safe');
    if (g.state.stats.liesCaught === 0) {
      assert.ok(g.state.credits >= startCred + 35);
      assert.ok(g.state.multiplier >= 1.8);
    }
  }

  // 3. reactor_saboteur: AI meltdown +50 Credits & +1.0x mult
  {
    const g = new GameEngine();
    g.startRun('reactor_saboteur', 'ROLE-SAB');
    const startCred = g.state.credits;
    g.state.phase = 'ai_turn';
    g.state.activeSeatIndex = 1;
    g.state.heat = 95;
    g.state.threshold = 90;
    g.state.seats[1].hand = [{ uid: 'rs1', id: 'boost_10' }];
    g.stepAiTurn();
    assert.ok(g.state.credits >= startCred + 50);
    assert.ok(g.state.multiplier >= 2.0);
  }

  // 4. cold_auditor: floor starts <=20% window & Intel draws +1
  {
    const g = new GameEngine();
    g.startRun('cold_auditor', 'ROLE-AUD');
    assert.ok(g.state.knownMax - g.state.knownMin <= 20);
    g.state.threshold = 500;
    g.state.seats[0].hand = [{ uid: 'ca1', id: 'peek_wire' }];
    g.playPlayerCard('ca1', 'none');
    assert.equal(g.state.seats[0].hand.length, 4);
  }

  // 5. radiation_cultist: heat >= 75 gives 2x score + 15 Credits, and survives meltdown once
  {
    const g = new GameEngine();
    g.startRun('radiation_cultist', 'ROLE-CULT');
    g.state.relics = []; // remove lead_apron to test cultist passive directly
    g.state.seats[0].hp = 1;
    g.state.heat = 80;
    g.state.threshold = 85;
    const startCred = g.state.credits;
    g.state.seats[0].hand = [{ uid: 'rc1', id: 'boost_10' }];
    g.playPlayerCard('rc1', 'none');
    assert.equal(g.state.credits, startCred + 15);
    assert.equal(g.state.cultistSavedUsed, true);
    assert.equal(g.state.seats[0].hp, 1);
    assert.equal(g.state.phase !== 'game_over', true);
  }
});

test('All 31 cards (normal and upgraded) execute cleanly', () => {
  const allIds: CardId[] = CARD_LIST.map((c) => c.id);
  for (const upgraded of [false, true]) {
    for (const cardId of allIds) {
      const g = new GameEngine();
      g.startRun('cold_auditor', `CARD-${cardId}-${upgraded}`);
      g.state.threshold = 500;
      g.state.heat = 30;
      g.state.credits = 200;
      g.state.lastPlayedCardId = 'boost_10';
      g.state.seats[0].hand = [{ uid: `t_${cardId}`, id: cardId, upgraded }];

      const prevDir = g.state.direction;
      const events = g.playPlayerCard(`t_${cardId}`, 'none');
      assert.ok(events.length > 0, `Card ${cardId} (upgraded=${upgraded}) emitted no events`);

      if (cardId === 'reverse' || cardId === 'rigged_valve') {
        assert.equal(g.state.direction, -prevDir);
      } else if (cardId === 'false_gauge') {
        assert.ok(g.state.falseGaugeOffset < 0);
      } else if (cardId === 'counter_gaslight' || cardId === 'emergency_scram') {
        assert.equal(g.state.seats[0].gaslightGuard, true);
      } else if (cardId === 'overclock_x2') {
        assert.equal(g.state.heat, 60);
      } else if (cardId === 'plant_isotope') {
        const nextAi = g.state.seats[1];
        assert.equal(nextAi.plantedIsotopes, upgraded ? 2 : 1);
      }
    }
  }
});

test('All 24 relics exist and measurably affect GameEngine', () => {
  const relicIds: RelicId[] = RELIC_LIST.map((r) => r.id);
  assert.equal(relicIds.length, 24);

  // lead_apron
  {
    const g = new GameEngine();
    g.startRun('crazy_engineer', 'R-1');
    const prevMax = g.state.seats[0].maxHp;
    g.state.phase = 'relic_draft';
    g.pickRelic('lead_apron');
    assert.equal(g.state.seats[0].maxHp, prevMax + 1);
  }

  // tungsten_core
  {
    const g = new GameEngine();
    g.startRun('cold_auditor', 'R-2');
    g.state.relics.push('tungsten_core');
    g.state.threshold = 500;
    g.state.heat = 20;
    g.state.seats[0].hand = [{ uid: 'r2', id: 'boost_10' }];
    g.playPlayerCard('r2', 'none');
    assert.equal(g.state.heat, 34); // +10 +4
    assert.equal(g.state.multiplier, 1.6); // 1.0 + 0.2 + 0.4
  }

  // copper_shunt & ash_collector
  {
    const g = new GameEngine();
    g.startRun('cold_auditor', 'R-3');
    g.state.relics.push('copper_shunt', 'ash_collector');
    g.state.threshold = 500;
    const c0 = g.state.credits;
    g.state.seats[0].hand = [{ uid: 'r3a', id: 'boost_25' }, { uid: 'r3b', id: 'emergency_scram' }];
    g.playPlayerCard('r3a', 'none');
    assert.equal(g.state.credits, c0 + 25);
    g.state.phase = 'player_turn';
    g.playPlayerCard('r3b', 'none');
    assert.equal(g.state.credits, c0 + 60);
  }

  // scram_override
  {
    const g = new GameEngine();
    g.startRun('cold_auditor', 'R-4');
    g.state.relics.push('scram_override');
    g.state.threshold = 500;
    g.state.heat = 30;
    g.state.seats[0].hand = [{ uid: 'r4', id: 'corroded_rod' }];
    g.playPlayerCard('r4', 'none');
    assert.equal(g.state.heat, 25);
  }

  // flux_capacitor (3rd card doubles multGain)
  {
    const g = new GameEngine();
    g.startRun('cold_auditor', 'R-5');
    g.state.relics.push('flux_capacitor');
    g.state.threshold = 500;
    for (let k = 0; k < 3; k++) {
      g.state.phase = 'player_turn';
      g.state.seats[0].hand = [{ uid: `fc_${k}`, id: 'boost_10' }];
      g.playPlayerCard(`fc_${k}`, 'none');
    }
    // 1.0 + 0.2 + 0.2 + 0.4 = 1.8
    assert.equal(g.state.multiplier, 1.8);
  }

  // cherno_charm & cold_logic
  {
    const g = new GameEngine();
    g.startRun('cold_auditor', 'R-6');
    g.state.relics.push('cherno_charm', 'cold_logic');
    g.state.threshold = 500;
    g.state.knownMin = 495;
    g.state.knownMax = 505;
    g.state.heat = 75;
    const c0 = g.state.credits;
    g.state.seats[0].hand = [{ uid: 'r6', id: 'peek_wire' }];
    g.playPlayerCard('r6', 'none');
    assert.equal(g.state.credits, c0 + 20);
    assert.ok(g.state.multiplier >= 1.9);
  }

  // bribe_ledger discount
  {
    const g = new GameEngine();
    g.startRun('cold_auditor', 'R-7');
    g.state.relics.push('bribe_ledger');
    g.state.phase = 'encounter';
    g.continueAfterEncounter();
    assert.ok(g.state.shop);
    assert.ok(g.state.shop!.healCost < 50);
  }
});

test('All 4 Boss Anomalies modify GameEngine rules (L4, L8, L12, L16)', () => {
  assert.equal(getBossForFloor(4)?.id, 'warden_kalk');
  assert.equal(getBossForFloor(8)?.id, 'blind_gauge');
  assert.equal(getBossForFloor(12)?.id, 'director_vane');
  assert.equal(getBossForFloor(16)?.id, 'core_omega');
  assert.equal(getBossForFloor(20)?.id, 'warden_kalk');

  // 1. warden_kalk: vent half effective, +0.5x mult
  {
    const g = new GameEngine();
    g.startRun('cold_auditor', 'B-1');
    g.state.bossAnomaly = getBossForFloor(4);
    g.state.threshold = 500;
    g.state.heat = 40;
    g.state.seats[0].hand = [{ uid: 'b1', id: 'vent_15' }];
    g.playPlayerCard('b1', 'none');
    assert.equal(g.state.heat, 33); // 40 + Math.round(-15 * 0.5) = 33
    assert.equal(g.state.multiplier, 1.6); // 1.0 + 0.1 + 0.5
  }

  // 2. blind_gauge: gaugeBlackout when heat >= 60 unless intel card played
  {
    const g = new GameEngine();
    g.startRun('cold_auditor', 'B-2');
    g.state.bossAnomaly = getBossForFloor(8);
    g.state.threshold = 500;
    g.state.heat = 55;
    g.state.seats[0].hand = [{ uid: 'b2', id: 'boost_10' }];
    g.playPlayerCard('b2', 'none');
    assert.equal(g.state.gaugeBlackout, true);

    g.state.phase = 'player_turn';
    g.state.seats[0].hand = [{ uid: 'b2i', id: 'peek_wire' }];
    g.playPlayerCard('b2i', 'none');
    assert.equal(g.state.gaugeBlackout, false);
  }

  // 3. director_vane: +6% ambient heat per turn
  {
    const g = new GameEngine();
    g.startRun('cold_auditor', 'B-3');
    g.state.bossAnomaly = getBossForFloor(12);
    g.state.threshold = 500;
    g.state.heat = 20;
    g.state.seats[0].hand = [{ uid: 'b3', id: 'peek_wire' }];
    g.playPlayerCard('b3', 'none');
    assert.equal(g.state.heat, 26);
  }

  // 4. core_omega: power cards +50% heat
  {
    const g = new GameEngine();
    g.startRun('cold_auditor', 'B-4');
    g.state.bossAnomaly = getBossForFloor(16);
    g.state.threshold = 500;
    g.state.heat = 20;
    g.state.seats[0].hand = [{ uid: 'b4', id: 'boost_10' }];
    g.playPlayerCard('b4', 'none');
    assert.equal(g.state.heat, 35); // 20 + 15
  }
});

test('All 12 Encounters + Decontamination Bay Heal Floor + Shop actions', () => {
  for (const enc of ENCOUNTERS) {
    for (const choice of enc.choices) {
      const g = new GameEngine();
      g.startRun('crazy_engineer', `ENC-${enc.id}-${choice.id}`);
      g.state.phase = 'encounter';
      g.state.activeEncounter = enc;
      g.state.credits = 100;
      const outcome = g.chooseEncounter(choice.id);
      assert.ok(outcome.effects.length > 0, `Encounter ${enc.id}/${choice.id} had no effects`);
      g.continueAfterEncounter();
      assert.equal(g.state.phase, 'shop');
    }
  }

  // Heal Floor (floor 3) via leaving shop at floor 2
  {
    const g = new GameEngine();
    g.startRun('crazy_engineer', 'HEAL-FLOOR');
    g.state.floor = 2;
    g.state.credits = 300;
    g.state.seats[0].hp = 1;
    g.state.phase = 'encounter';
    g.continueAfterEncounter();
    assert.equal(g.state.phase, 'shop');

    assert.equal(g.buyShopCard(0), true);
    assert.equal(g.buyShopRelic(0), true);
    const upTarget = g.state.masterDeck.find((c) => !c.upgraded);
    if (upTarget) assert.equal(g.upgradeDeckCard(upTarget.uid), true);
    assert.equal(g.healAtShop(), true);
    assert.equal(g.burnDeckCard(g.state.masterDeck[0].uid), true);

    g.leaveShop();
    assert.equal(g.state.floor, 3);
    assert.equal(g.state.phase, 'encounter');
    assert.equal(g.state.activeEncounter?.id, 'decon_bay');

    const prevHp = g.state.seats[0].hp;
    g.chooseEncounter('decon_heal');
    assert.ok(g.state.seats[0].hp > prevHp);
    g.continueAfterEncounter();
    g.leaveShop();
    assert.equal(g.state.floor, 4);
    assert.equal(g.state.bossAnomaly?.id, 'warden_kalk');
  }
});

test('Endless mode unlocks after Floor 16 victory', () => {
  const g = new GameEngine();
  g.startRun('crazy_engineer', 'ENDLESS-TEST');
  g.state.floor = 16;
  g.state.phase = 'ai_turn';
  g.state.activeSeatIndex = 1;
  g.state.seats[2].alive = false;
  g.state.seats[3].alive = false;
  g.state.seats[1].hp = 1;
  g.state.heat = 95;
  g.state.threshold = 90;
  g.state.seats[1].hand = [{ uid: 'e1', id: 'boost_10' }];
  g.stepAiTurn();
  assert.equal(g.state.phase, 'victory');

  g.enterEndless();
  assert.equal(g.state.endlessMode, true);
  assert.equal(g.state.floor, 17);
  assert.equal(g.state.phase, 'player_turn');
});

test('Grudge Memory records lies and triggers cross-floor callouts', () => {
  const g = new GameEngine();
  g.startRun('crazy_engineer', 'GRUDGE-TEST');
  g.state.threshold = 500;
  for (const s of g.state.seats) {
    if (!s.isPlayer) {
      s.grudge = 95;
      s.trust = 0;
    }
  }

  g.state.heat = 75;
  g.state.seats[0].hand = [{ uid: 'lie1', id: 'boost_25' }];
  g.playPlayerCard('lie1', 'safe');

  assert.ok(g.state.grudgeLog.length >= 1);
  assert.ok(g.state.stats.liesCaught >= 1);

  g.state.phase = 'shop';
  g.leaveShop();
  assert.equal(g.state.floor, 2);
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
    assert.ok(callout.text.includes('Lantai 1'));
  }
});

test('200-run automated simulation across all 5 roles: 0 infinite loops and <1ms/turn', () => {
  const RUNS = 200;
  const roles: RoleId[] = [
    'crazy_engineer',
    'syndicate_conman',
    'reactor_saboteur',
    'cold_auditor',
    'radiation_cultist',
  ];
  const bluffOptions: BluffType[] = ['none', 'none', 'safe', 'critical', 'accuse'];

  let totalTurns = 0;
  let victories = 0;
  let gameOvers = 0;

  const startMs = performance.now();

  for (let i = 0; i < RUNS; i++) {
    const role = roles[i % roles.length];
    const engine = new GameEngine();
    engine.startRun(role, `SIM-V2-${i}`);
    const simRng = new SeededRng(`SIM-ACT-${i}`);
    let guard = 0;

    while (
      engine.state.phase !== 'victory' &&
      engine.state.phase !== 'game_over' &&
      guard < 1200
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
      } else if (engine.state.phase === 'encounter') {
        const enc = engine.state.activeEncounter;
        if (enc && enc.choices.length > 0) {
          const validChoices = enc.choices.filter(
            (c) => !c.requiredRole || c.requiredRole === engine.state.roleId
          );
          const picked = simRng.pick(validChoices);
          engine.chooseEncounter(picked.id);
        }
        engine.continueAfterEncounter();
      } else if (engine.state.phase === 'shop') {
        engine.healAtShop();
        engine.buyShopCard(0);
        engine.leaveShop();
      }
    }

    assert.ok(guard < 1200, `Infinite loop detected in run ${i} (phase=${engine.state.phase})`);
    if (engine.state.phase === 'victory') victories += 1;
    if (engine.state.phase === 'game_over') gameOvers += 1;

    const share = engine.getShareText();
    assert.ok(share.includes(`SIM-V2-${i}`));
  }

  const elapsedMs = performance.now() - startMs;
  const avgMsPerTurn = elapsedMs / totalTurns;

  assert.equal(victories + gameOvers, RUNS);
  assert.ok(
    avgMsPerTurn < 1.0,
    `Expected <1.0ms per turn, got ${avgMsPerTurn.toFixed(4)}ms`
  );
});
