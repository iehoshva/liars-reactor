import type {
  BluffType,
  CardId,
  GameEvent,
  GameState,
  GrudgeEvent,
  Seat,
} from './types.ts';
import type { SeededRng } from './rng.ts';

export interface AiDecision {
  cardUid: string;
  bluff: BluffType;
  speech: string;
}

export function createAiSeats(floor: number, rng: SeededRng): Seat[] {
  const vexHp = floor >= 5 ? 2 : 1;
  const koraHp = floor >= 4 ? 2 : 1;
  const mortHp = floor >= 3 ? 2 : 1;

  const vexLines = [
    'Gas terus, siapa takut meledak duluan?',
    'Meteran masih dingin tuh, tambahin dikit lah!',
    'Gue pasang taruhan lo yang hangus lantai ini.',
  ];
  const koraLines = [
    'Probabilitas meltdown saat ini masih terkendali.',
    'Jangan panik, angka tidak pernah berbohong. Kecuali kamu.',
    'Saya mencatat setiap kartu yang kamu buang.',
  ];
  const mortLines = [
    'Gue nggak percaya satu kata pun dari mulut lo.',
    'Semua orang di meja ini punya niat busuk.',
    'Sekali lo nipu gue, gue tandain sampai lantai akhir.',
  ];

  return [
    {
      id: 'vex',
      name: 'VEX',
      title: 'Penjudi Agresif',
      isPlayer: false,
      archetype: 'vex',
      alive: true,
      hp: vexHp,
      maxHp: vexHp,
      hand: [],
      grudge: Math.min(100, (floor - 1) * 10),
      trust: Math.max(20, 65 - (floor - 1) * 8),
      tell: 'smirking',
      speech: rng.pick(vexLines),
      gaslightGuard: false,
      intelMin: 75,
      intelMax: 115,
    },
    {
      id: 'kora',
      name: 'KORA',
      title: 'Kalkulator Bayesian',
      isPlayer: false,
      archetype: 'kora',
      alive: true,
      hp: koraHp,
      maxHp: koraHp,
      hand: [],
      grudge: Math.min(100, (floor - 1) * 8),
      trust: Math.max(15, 55 - (floor - 1) * 7),
      tell: 'calm',
      speech: rng.pick(koraLines),
      gaslightGuard: false,
      intelMin: 78,
      intelMax: 112,
    },
    {
      id: 'mort',
      name: 'MORT',
      title: 'Pendendam Paranoid',
      isPlayer: false,
      archetype: 'mort',
      alive: true,
      hp: mortHp,
      maxHp: mortHp,
      hand: [],
      grudge: Math.min(100, 15 + (floor - 1) * 12),
      trust: Math.max(10, 40 - (floor - 1) * 8),
      tell: 'nervous',
      speech: rng.pick(mortLines),
      gaslightGuard: false,
      intelMin: 75,
      intelMax: 115,
    },
  ];
}

export function recordGrudgeEvent(state: GameState, event: GrudgeEvent): void {
  state.grudgeLog.push(event);
  if (state.grudgeLog.length > 40) {
    state.grudgeLog.shift();
  }
}

export function isPlayerBluffALie(
  state: GameState,
  bluff: BluffType,
  cardId: CardId
): boolean {
  if (bluff === 'none') return false;
  if (bluff === 'safe') {
    return (
      state.heat >= 62 ||
      cardId === 'boost_25' ||
      cardId === 'overload' ||
      cardId === 'overclock_x2'
    );
  }
  if (bluff === 'critical') {
    return (
      state.heat <= 50 &&
      cardId !== 'overload' &&
      cardId !== 'overclock_x2'
    );
  }
  if (bluff === 'accuse') {
    return !state.lastBluff || state.lastBluff.actorId === 'player' || !state.lastBluff.wasLie;
  }
  return false;
}

function buildCalloutLine(
  ai: Seat,
  state: GameState,
  bluff: BluffType,
  rng: SeededRng
): string {
  const priorLie = state.grudgeLog.find(
    (g) => g.actorId === 'player' && (g.kind === 'lied_safe' || g.kind === 'lied_critical' || g.kind === 'false_accuse')
  );

  if (priorLie && priorLie.floor < state.floor) {
    if (ai.archetype === 'mort') {
      return `Jangan bacot! Di Lantai ${priorLie.floor} lo udah nipu soal "${priorLie.note}". Sekarang ngibul lagi?!`;
    }
    if (ai.archetype === 'kora') {
      return `Data Lantai ${priorLie.floor} mencatat kamu bohong (${priorLie.note}). Probabilitas kamu jujur: 4%.`;
    }
    return `Wkwk ketauan! Dari Lantai ${priorLie.floor} gaya ngibul lo masih sama aja!`;
  }

  if (bluff === 'safe') {
    const lines: Record<string, string[]> = {
      vex: [
        'Aman apaan?! Bau kabel kebakar udah nyengat gini!',
        'Ngaku aman biar gue yang narik pelatuknya ya? Nice try!',
      ],
      kora: [
        'Klaim "aman" kamu bertentangan dengan laju kenaikan panas saat ini.',
        'Kalkulasi saya bilang kamu sedang memancing saya ke zona ledak.',
      ],
      mort: [
        'Aman matamu! Lo pikir gue buta lihat jarum meteran?!',
        'Setiap kali ada yang bilang aman, pasti ada yang mau mati!',
      ],
    };
    return rng.pick(lines[ai.archetype ?? 'mort']);
  }

  if (bluff === 'critical') {
    const lines: Record<string, string[]> = {
      vex: [
        'Kritis apanya, ini masih anget kuku! Jangan lebay deh.',
        'Gertak sambal! Reaktor masih jauh dari ambang batas!',
      ],
      kora: [
        'Sensor saya belum menunjukkan anomali kritis. Kamu menggertak.',
        'Margin termal masih cukup lebar. Gertakan ditolak.',
      ],
      mort: [
        'Lo cuma nakut-nakutin biar gue buang Coolant! Nggak mempan!',
        'Berhenti nge-gaslight meja ini, gue catat nama lo!',
      ],
    };
    return rng.pick(lines[ai.archetype ?? 'mort']);
  }

  return 'Nuduh sembarangan tanpa bukti? Muka lo yang paling mencurigakan di sini!';
}

export function evaluatePlayerBluff(
  state: GameState,
  bluff: BluffType,
  cardId: CardId,
  rng: SeededRng
): { events: GameEvent[]; wasLie: boolean } {
  const events: GameEvent[] = [];
  if (bluff === 'none') {
    return { events, wasLie: false };
  }

  const wasLie = isPlayerBluffALie(state, bluff, cardId);
  const hasStaticMask = state.relics.includes('static_mask');
  const hasGrudgeAmp = state.relics.includes('grudge_amp');
  const player = state.seats.find((s) => s.isPlayer);

  const bluffLabel =
    bluff === 'safe'
      ? '"Reaktor masih aman kok!"'
      : bluff === 'critical'
      ? '"Awas, dikit lagi meledak!"'
      : '"Sindikat pasti lagi nipu nih!"';

  events.push({
    type: 'bluff',
    actorId: 'player',
    text: `Kamu melempar gertakan: ${bluffLabel}`,
  });

  const aliveAis = state.seats.filter((s) => !s.isPlayer && s.alive);
  let anyoneCalledOut = false;

  for (const ai of aliveAis) {
    // Base suspicion
    let calloutChance = 0.16 + ai.grudge * 0.0045 - ai.trust * 0.003;
    if (ai.archetype === 'mort') calloutChance += 0.16;
    if (ai.archetype === 'kora' && wasLie) calloutChance += 0.14;
    if (ai.archetype === 'vex') calloutChance -= 0.05;
    if (state.heat >= 70 && bluff === 'safe') calloutChance += 0.18;
    if (hasStaticMask) calloutChance *= 0.65;

    calloutChance = Math.max(0.05, Math.min(0.88, calloutChance));

    if (!anyoneCalledOut && rng.next() < calloutChance) {
      anyoneCalledOut = true;

      if (wasLie) {
        if (player && player.gaslightGuard) {
          player.gaslightGuard = false;
          events.push({
            type: 'countered',
            actorId: 'player',
            text: `Counter-Gaslight memblokir tuduhan ${ai.name}!`,
            dramatic: true,
          });
          ai.tell = 'nervous';
          ai.speech = 'Ck, perisai anti-gertak?! Nyebelin banget!';
          state.stats.bluffsPulled += 1;
        } else {
          state.stats.liesCaught += 1;
          ai.grudge = Math.min(100, ai.grudge + 22);
          ai.trust = Math.max(0, ai.trust - 24);
          ai.tell = 'furious';
          const line = buildCalloutLine(ai, state, bluff, rng);
          ai.speech = line;

          const kind =
            bluff === 'safe'
              ? 'lied_safe'
              : bluff === 'critical'
              ? 'lied_critical'
              : 'false_accuse';

          recordGrudgeEvent(state, {
            floor: state.floor,
            turn: state.turn,
            actorId: 'player',
            targetId: ai.id,
            kind,
            note: bluff === 'safe' ? 'bilang aman padahal panas' : bluff === 'critical' ? 'nakut-nakutin palsu' : 'nuduh ngasal',
          });

          events.push({
            type: 'gaslight_callout',
            actorId: ai.id,
            text: `${ai.name} membongkar kebohonganmu: "${line}"`,
            dramatic: true,
          });
        }
      } else {
        // AI falsely accused an honest statement!
        ai.trust = Math.min(100, ai.trust + 10);
        ai.grudge = Math.max(0, ai.grudge - 6);
        ai.tell = 'nervous';
        ai.speech = 'Eh... beneran ternyata? Sori, gue terlalu parno.';
        state.stats.bluffsPulled += 1;
        events.push({
          type: 'gaslight_callout',
          actorId: ai.id,
          text: `${ai.name} salah tuduh! Kredibilitasnya turun.`,
        });
      }
    }
  }

  if (!anyoneCalledOut) {
    state.stats.bluffsPulled += 1;
    if (hasGrudgeAmp) {
      state.multiplier = Math.round((state.multiplier + 0.5) * 100) / 100;
      events.push({
        type: 'bluff',
        actorId: 'player',
        text: `Penguat Dendam aktif! Bluff lolos (+0.5× Mult → ${state.multiplier}×).`,
        multiplier: state.multiplier,
      });
    }
    if (wasLie && aliveAis.length > 0) {
      const target = rng.pick(aliveAis);
      target.tell = 'calm';
      target.speech =
        bluff === 'safe'
          ? 'Oke deh, kalau lo bilang aman, gue ikut.'
          : 'Serius nih? Oke, gue main aman dulu.';
    }
  }

  state.lastBluff = { actorId: 'player', type: bluff, wasLie };
  return { events, wasLie };
}

function estimateCardDelta(cardId: CardId, perceivedHeat: number, lastCardId: CardId | null): number {
  switch (cardId) {
    case 'boost_10':
      return 10;
    case 'boost_25':
      return 25;
    case 'vent_15':
      return -15;
    case 'overclock_x2':
      return perceivedHeat;
    case 'reverse':
      return 5;
    case 'peek_wire':
      return 0;
    case 'false_gauge':
      return 5;
    case 'counter_gaslight':
      return 0;
    case 'mirror':
      return lastCardId && lastCardId !== 'mirror'
        ? estimateCardDelta(lastCardId, perceivedHeat, null)
        : 10;
    case 'siphon':
      return 8;
    case 'scramble':
      return 12;
    case 'overload':
      return 35;
  }
}

function buildAiSpeech(
  ai: Seat,
  cardId: CardId,
  bluff: BluffType,
  state: GameState,
  rng: SeededRng
): string {
  // Reference grudgeLog if AI has high grudge
  if (ai.grudge >= 35 && state.grudgeLog.length > 0 && rng.next() < 0.45) {
    const lastGrudge = state.grudgeLog[state.grudgeLog.length - 1];
    if (lastGrudge.actorId === 'player') {
      if (ai.archetype === 'mort') {
        return `Gue masih inget kelakuan lo di Lantai ${lastGrudge.floor} (${lastGrudge.note}). Rasain nih!`;
      }
      if (ai.archetype === 'kora') {
        return `Menyesuaikan strategi berdasarkan insiden Lantai ${lastGrudge.floor}.`;
      }
      return `Masih inget Lantai ${lastGrudge.floor}? Sekarang giliran lo yang keringetan!`;
    }
  }

  if (bluff === 'safe') {
    return ai.archetype === 'vex'
      ? 'Santai aja bos, jarumnya masih jauh!'
      : 'Menurut hitunganku, reaktor masih sangat stabil.';
  }
  if (bluff === 'critical') {
    return ai.archetype === 'mort'
      ? 'Awas! Ini udah di ujung tanduk, jangan nekat!'
      : 'Hati-hati, suhu inti mulai tidak wajar!';
  }
  if (bluff === 'accuse') {
    return 'Lo dari tadi nyimpen kartu sabotase ya? Ngaku!';
  }

  switch (cardId) {
    case 'overload':
    case 'overclock_x2':
      return ai.archetype === 'vex'
        ? 'GASPOL! Biar sekalian terang benderang ini reaktor!'
        : 'Meningkatkan tekanan secara agresif.';
    case 'vent_15':
      return 'Buang uap dulu, belum saatnya gue hangus.';
    case 'reverse':
      return 'Putar balik arahnya! Biar orang sebelah yang pusing.';
    case 'peek_wire':
      return 'Cek kabel inti sebentar... hmm, menarik.';
    case 'siphon':
    case 'scramble':
      return 'Pinjam tangan lo sebentar, jangan pelit!';
    default:
      return rng.pick([
        'Lanjut, giliran lo habis ini.',
        'Jangan kedip, suhu naik lagi tuh.',
        'Semua sesuai rencana.',
      ]);
  }
}

export function chooseAiAction(
  state: GameState,
  ai: Seat,
  rng: SeededRng
): AiDecision {
  const perceivedHeat = Math.max(0, state.heat + state.falseGaugeOffset);
  const estThreshold = (ai.intelMin + ai.intelMax) / 2;
  const margin = estThreshold - perceivedHeat;

  let bestUid = ai.hand[0].uid;
  let bestScore = -9999;

  for (const card of ai.hand) {
    const delta = estimateCardDelta(card.id, perceivedHeat, state.lastPlayedCardId);
    const projected = perceivedHeat + delta;
    let score = 0;

    // Avoid blowing self up unless forced
    if (projected >= ai.intelMin) {
      score -= 120 + (projected - ai.intelMin) * 3;
    } else if (projected >= estThreshold - 10) {
      score -= 25;
    }

    if (ai.archetype === 'vex') {
      if (card.id === 'boost_25' || card.id === 'overload' || card.id === 'overclock_x2') {
        score += margin > 22 ? 40 : -20;
      }
      if (card.id === 'vent_15') score += margin < 20 ? 35 : -10;
      if (card.id === 'reverse') score += margin < 18 ? 30 : 5;
    } else if (ai.archetype === 'kora') {
      if (card.id === 'peek_wire') score += 32;
      if (card.id === 'vent_15') score += margin < 28 ? 45 : 5;
      if (card.id === 'mirror') score += 18;
      if (card.id === 'boost_10') score += margin > 15 ? 20 : -15;
    } else {
      // mort
      if (card.id === 'counter_gaslight') score += 30;
      if (card.id === 'scramble' || card.id === 'siphon') score += ai.grudge >= 30 ? 38 : 22;
      if (card.id === 'reverse') score += margin < 24 ? 36 : 15;
      if (card.id === 'vent_15') score += margin < 26 ? 40 : 8;
    }

    // Slight randomness so AI isn't 100% robotic
    score += rng.next() * 12;

    if (score > bestScore) {
      bestScore = score;
      bestUid = card.uid;
    }
  }

  const chosenCard = ai.hand.find((c) => c.uid === bestUid) ?? ai.hand[0];

  // Pick bluff
  let bluff: BluffType = 'none';
  const bluffRoll = rng.next();
  const bluffChance = 0.28 + state.floor * 0.05;
  if (bluffRoll < bluffChance) {
    if (ai.archetype === 'vex') {
      bluff = perceivedHeat > 55 ? 'safe' : 'critical';
    } else if (ai.archetype === 'mort') {
      bluff = ai.grudge >= 35 ? 'accuse' : 'critical';
    } else {
      bluff = perceivedHeat < 45 ? 'critical' : 'safe';
    }
  }

  const speech = buildAiSpeech(ai, chosenCard.id, bluff, state, rng);
  return { cardUid: chosenCard.uid, bluff, speech };
}
