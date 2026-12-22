import { CARDS } from './cards.ts';
import { RIVAL_PROFILES } from './encounters.ts';
import type { SeededRng } from './rng.ts';
import type {
  AiArchetype,
  BluffType,
  BossAnomalyDef,
  CardId,
  GameEvent,
  GameState,
  GrudgeEvent,
  RoleId,
  Seat,
} from './types.ts';

export interface AiDecision {
  cardUid: string;
  bluff: BluffType;
  speech: string;
}

const TIER_1_RIVALS: AiArchetype[] = ['vex', 'kora', 'mort', 'nyx'];
const TIER_2_RIVALS: AiArchetype[] = ['rukh', 'sable', 'volt', 'hess', 'echo9'];

const OPENING_LINES: Record<AiArchetype, string[]> = {
  vex: [
    'Gas terus, siapa takut meledak duluan?',
    'Meteran masih dingin tuh, tambahin dikit lah!',
    'Gue pasang taruhan lo yang hangus lantai ini.',
  ],
  kora: [
    'Probabilitas meltdown saat ini masih terkendali.',
    'Jangan panik, angka tidak pernah berbohong. Kecuali kamu.',
    'Saya mencatat setiap kartu yang kamu buang.',
  ],
  mort: [
    'Gue nggak percaya satu kata pun dari mulut lo.',
    'Semua orang di meja ini punya niat busuk.',
    'Sekali lo nipu gue, gue tandain sampai lantai akhir.',
  ],
  nyx: [
    'Bunyi relai di bawah meja kedengaran gugup malam ini.',
    'Jangan berkedip, kartu di tanganmu bisa pindah kapan saja.',
    'Shift malam selalu milik orang yang paling tenang.',
  ],
  rukh: [
    'Batang kendalinya bengkok, tapi masih bisa bikin lo gosong.',
    'Gue nggak main cantik. Panas tinggi itu musik buat gue.',
    'Siap-siap bau daging panggang di sektor ini.',
  ],
  sable: [
    'Utangmu di lantai bawah belum lunas, operator.',
    'Kreditmu boleh tebal, tapi nyawamu cuma selembar kertas.',
    'Senyum dulu sebelum jarumnya nyentuh garis merah.',
  ],
  volt: [
    'Dengerin suara sekeringnya... hampir nyanyi tuh!',
    'Arus pendek dikit nggak bakal bunuh kita. Paling cuma nyetrum.',
    'Ayo bikin reaktor ini berkedip kayak lampu disko!',
  ],
  hess: [
    'Tiga kali meltdown, dan gue masih duduk di kursi ini.',
    'Trik murahan anak baru nggak bakal mempan di depan gue.',
    'Tunjukkan nyalimu atau keluar dari ruang kontrol.',
  ],
  echo9: [
    'UNIT PENGAWAS AKTIF. POLA DETAK JANTUNG TERDETEKSI.',
    'REKAMAN KORBAN TERAKHIR: "TOLONG DINGINKAN INTI."',
    'PROTOKOL MEJA: TIDAK ADA KEBOHONGAN YANG TIDAK TERCATAT.',
  ],
};

function selectRivalsForFloor(floor: number, rng: SeededRng): AiArchetype[] {
  if (floor <= 5) {
    return rng.shuffle([...TIER_1_RIVALS]).slice(0, 3);
  }
  if (floor <= 10) {
    const t2 = rng.shuffle([...TIER_2_RIVALS]).slice(0, 2);
    const t1 = rng.shuffle([...TIER_1_RIVALS]).slice(0, 1);
    return rng.shuffle([...t2, ...t1]);
  }
  return rng.shuffle([...TIER_2_RIVALS]).slice(0, 3);
}

export function createAiSeats(
  floor: number,
  rng: SeededRng,
  options?: {
    roleId?: RoleId;
    bossAnomaly?: BossAnomalyDef | null;
    extraGrudge?: number;
  }
): Seat[] {
  const picked = selectRivalsForFloor(floor, rng);
  const bossId = options?.bossAnomaly?.id;
  const conmanDiscount = options?.roleId === 'syndicate_conman' ? 12 : 0;
  const extraGrudge = options?.extraGrudge ?? 0;

  return picked.map((archetype) => {
    const profile = RIVAL_PROFILES[archetype];
    let hp = 1;
    if (floor >= 11 || (floor >= 6 && profile.tier === 2)) {
      hp = 2;
    } else if (floor >= 8 && archetype !== 'vex') {
      hp = 2;
    }
    if (bossId === 'core_omega') {
      hp = 2;
    }

    let baseGrudge = Math.round((floor - 1) * 7 * profile.grudgeSensitivity) + extraGrudge - conmanDiscount;
    if (bossId === 'director_vane') baseGrudge += 20;
    if (bossId === 'core_omega') baseGrudge = Math.max(50, baseGrudge + 25);
    baseGrudge = Math.max(0, Math.min(100, baseGrudge));

    const baseTrust = Math.max(10, 62 - (floor - 1) * 6 - (profile.tier === 2 ? 10 : 0));
    const tell =
      profile.aggression >= 0.75
        ? 'smirking'
        : profile.grudgeSensitivity >= 1.5
        ? 'nervous'
        : 'calm';

    return {
      id: archetype,
      name: profile.name,
      title: profile.title,
      isPlayer: false,
      archetype,
      alive: true,
      hp,
      maxHp: hp,
      hand: [],
      grudge: baseGrudge,
      trust: baseTrust,
      tell,
      speech: rng.pick(OPENING_LINES[archetype]),
      gaslightGuard: false,
      intelMin: Math.max(68, 78 - floor),
      intelMax: Math.max(98, 115 - floor * 2),
      plantedIsotopes: 0,
    };
  });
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
      cardId === 'overclock_x2' ||
      cardId === 'blood_coolant' ||
      cardId === 'compound_rod' ||
      cardId === 'corroded_rod'
    );
  }
  if (bluff === 'critical') {
    return (
      state.heat <= 50 &&
      cardId !== 'overload' &&
      cardId !== 'overclock_x2' &&
      cardId !== 'blood_coolant'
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
  const arch: AiArchetype = ai.archetype ?? 'mort';
  const priorLie = state.grudgeLog.find(
    (g) =>
      g.actorId === 'player' &&
      (g.kind === 'lied_safe' || g.kind === 'lied_critical' || g.kind === 'false_accuse')
  );

  if (priorLie && priorLie.floor < state.floor) {
    const priorLines: Record<AiArchetype, string> = {
      vex: `Wkwk ketauan! Dari Lantai ${priorLie.floor} (${priorLie.note}) gaya ngibul lo masih sama aja!`,
      kora: `Data Lantai ${priorLie.floor} mencatat kamu bohong (${priorLie.note}). Probabilitas kamu jujur: 4%.`,
      mort: `Jangan bacot! Di Lantai ${priorLie.floor} lo udah nipu soal "${priorLie.note}". Sekarang ngibul lagi?!`,
      nyx: `Rekaman switchboard Lantai ${priorLie.floor} nyimpen suara lo (${priorLie.note}). Ketangkep lagi.`,
      rukh: `Di Lantai ${priorLie.floor} lo main kotor (${priorLie.note}). Kali ini kupatahkan jarimu!`,
      sable: `Catatan utang Lantai ${priorLie.floor}: "${priorLie.note}". Bunganya kubayar sekarang!`,
      volt: `Bzzzt! Sensor masih inget bohongmu di Lantai ${priorLie.floor} (${priorLie.note})!`,
      hess: `Trik Lantai ${priorLie.floor} (${priorLie.note}) nggak bakal lolos dua kali di depan mata gue.`,
      echo9: `ARSIP LANTAI ${priorLie.floor}: ANOMALI KEBOHONGAN [${priorLie.note.toUpperCase()}]. SANKSI DIJALANKAN.`,
    };
    return priorLines[arch];
  }

  if (bluff === 'safe') {
    const safeLines: Record<AiArchetype, string[]> = {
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
      nyx: [
        'Relai bawah meja udah berderak. Jangan bilang aman di depan gue.',
        'Suaramu terlalu tenang buat suhu setinggi ini.',
      ],
      rukh: [
        'Besi konsol aja udah panas gini, masih berani bilang aman?!',
        'Jangan bohongin tukang las soal suhu tungku!',
      ],
      sable: [
        'Klaim amanmu nggak laku di pasar gelap, operator.',
        'Kamu mau jual mimpi ke siapa? Jarumnya udah merangkak naik.',
      ],
      volt: [
        'Sekering udah menjerit! Aman dari mananya?!',
        'Kalau ini aman, kenapa rambutku berdiri semua?!',
      ],
      hess: [
        'Puluhan tahun di reaktor, gue tahu persis bau kebohongan sebelum ledakan.',
        'Jangan anggap gue bodoh dengan trik "aman" murahan itu.',
      ],
      echo9: [
        'DETEKSI SUHU TIDAK COCOK DENGAN KLAIM "AMAN". KEBOHONGAN TERKONFIRMASI.',
        'ANALISIS NADA SUARA: PANIK TERSEMBUNYI. KLAIM DITOLAK.',
      ],
    };
    return rng.pick(safeLines[arch]);
  }

  if (bluff === 'critical') {
    const critLines: Record<AiArchetype, string[]> = {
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
      nyx: [
        'Lampu merahmu palsu. Aku hafal ritme turbin lantai ini.',
        'Gertakan bagus, tapi salah target.',
      ],
      rukh: [
        'Segitu doang dibilang kritis? Lemah banget!',
        'Gue biasa kerja di suhu dua kali lipat dari ini!',
      ],
      sable: [
        'Kamu menaikkan harga panik tanpa barang bukti. Ditolak.',
        'Jangan coba manipulasi pasar meja ini pakai kepanikan palsu.',
      ],
      volt: [
        'Belum ada percikan api kok udah teriak kritis?!',
        'Ah, ini belum seru! Jangan sok panik deh!',
      ],
      hess: [
        'Kalau ini kritis, gue udah pensiun dari dulu. Berhenti menggertak.',
        'Tanganmu nggak gemetar. Berarti kamu bohong.',
      ],
      echo9: [
        'PARAMETER INTI NORMAL. PERNYATAAN "KRITIS" DIKLASIFIKASIKAN SEBAGAI GERTAKAN.',
        'ERROR LOGIKA: INTI STABIL. OPERATOR SEDANG MEMANIPULASI.',
      ],
    };
    return rng.pick(critLines[arch]);
  }

  const accuseLines: Record<AiArchetype, string> = {
    vex: 'Nuduh sembarangan tanpa bukti? Muka lo yang paling mencurigakan di sini!',
    kora: 'Tuduhan tanpa korelasi data. Kredibilitasmu turun.',
    mort: 'Lo yang pengkhianatnya! Jangan balik nuduh meja ini!',
    nyx: 'Tunjuk jari ke orang lain? Trik lama di ruang gelap.',
    rukh: 'Berani nuduh tanpa bukti, siap tanggung akibatnya!',
    sable: 'Fitnah tanpa modal itu investasi paling bodoh.',
    volt: 'Salah alamat! Yang konslet itu otakmu, bukan kabel gue!',
    hess: 'Jaga mulutmu. Menuduh tanpa dasar cuma bikin kamu jadi target.',
    echo9: 'TUDUHAN TIDAK VALID. PENALTY KREDIBILITAS DITERAPKAN.',
  };
  return accuseLines[arch];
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
  const hasBlackBox = state.relics.includes('black_box');
  const hasSyndicateRing = state.relics.includes('syndicate_ring');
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
    const profile = RIVAL_PROFILES[ai.archetype ?? 'vex'];
    let calloutChance = 0.14 + ai.grudge * 0.0045 - ai.trust * 0.003;
    calloutChance += (profile.grudgeSensitivity - 1.0) * 0.12;
    if ((ai.archetype === 'kora' || ai.archetype === 'hess' || ai.archetype === 'echo9') && wasLie) {
      calloutChance += 0.14;
    }
    if (ai.archetype === 'vex' || ai.archetype === 'volt') {
      calloutChance -= 0.04;
    }
    if (state.heat >= 70 && bluff === 'safe') calloutChance += 0.18;
    if (state.bossAnomaly?.id === 'director_vane') calloutChance += 0.1;
    if (hasStaticMask) calloutChance *= 0.65;

    calloutChance = Math.max(0.05, Math.min(0.9, calloutChance));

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
          const grudgeMult = state.bossAnomaly?.id === 'director_vane' ? 2 : 1;
          const grudgeGain = Math.round(22 * profile.grudgeSensitivity * grudgeMult);
          ai.grudge = Math.min(100, ai.grudge + grudgeGain);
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
            note:
              bluff === 'safe'
                ? 'bilang aman padahal panas'
                : bluff === 'critical'
                ? 'nakut-nakutin palsu'
                : 'nuduh ngasal',
          });

          events.push({
            type: 'gaslight_callout',
            actorId: ai.id,
            text: `${ai.name} membongkar kebohonganmu: "${line}"`,
            dramatic: true,
          });
        }
      } else {
        // AI falsely accused an honest statement (or player caught AI's lie with 'accuse')!
        ai.trust = Math.min(100, ai.trust + 10);
        ai.grudge = Math.max(0, ai.grudge - 6);
        ai.tell = 'nervous';
        ai.speech = 'Eh... beneran ternyata? Sori, gue terlalu parno.';
        state.stats.bluffsPulled += 1;

        if (bluff === 'accuse' && hasBlackBox) {
          const span = state.knownMax - state.knownMin;
          if (span > 6) {
            state.knownMin = Math.max(50, state.threshold - 3);
            state.knownMax = Math.min(130, state.threshold + 3);
          }
          state.multiplier = Math.round((state.multiplier + 0.9) * 100) / 100;
          events.push({
            type: 'peek',
            actorId: 'player',
            text: `Kotak Hitam aktif! Menangkap kebohongan AI membuka ambang ±6% & +0.9× mult.`,
            multiplier: state.multiplier,
          });
        }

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

    if (state.roleId === 'syndicate_conman') {
      state.credits += 35;
      state.multiplier = Math.round((state.multiplier + 0.6) * 100) / 100;
      events.push({
        type: 'bluff',
        actorId: 'player',
        text: `Lidah Beracun! Gertakan lolos (+35 Credits, +0.6× Mult → ${state.multiplier}×).`,
        multiplier: state.multiplier,
      });
    }

    if (hasGrudgeAmp) {
      state.multiplier = Math.round((state.multiplier + 0.5) * 100) / 100;
      events.push({
        type: 'bluff',
        actorId: 'player',
        text: `Penguat Dendam aktif! Bluff lolos (+0.5× Mult → ${state.multiplier}×).`,
        multiplier: state.multiplier,
      });
    }

    if (wasLie && hasSyndicateRing && (bluff === 'safe' || bluff === 'critical')) {
      for (const ai of aliveAis) {
        ai.grudge = Math.max(0, ai.grudge - 8);
      }
      events.push({
        type: 'bluff',
        actorId: 'player',
        text: `Cincin Sindikat meredam kecurigaan: Grudge semua AI turun -8%.`,
      });
    }

    if (bluff === 'accuse' && !wasLie && hasBlackBox) {
      state.knownMin = Math.max(50, state.threshold - 3);
      state.knownMax = Math.min(130, state.threshold + 3);
      state.multiplier = Math.round((state.multiplier + 0.9) * 100) / 100;
      events.push({
        type: 'peek',
        actorId: 'player',
        text: `Kotak Hitam aktif! Tuduhan tepat membuka ambang ±6% & +0.9× mult.`,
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

function estimateCardDelta(
  cardId: CardId,
  perceivedHeat: number,
  lastCardId: CardId | null,
  bossId?: string
): number {
  let delta = 0;
  switch (cardId) {
    case 'boost_10':
      delta = 10;
      break;
    case 'boost_25':
      delta = 25;
      break;
    case 'vent_15':
      delta = -15;
      break;
    case 'thermal_vent_heavy':
      delta = -28;
      break;
    case 'emergency_scram':
      delta = -35;
      break;
    case 'overload':
      delta = 35;
      break;
    case 'overclock_x2':
      delta = perceivedHeat;
      break;
    case 'capacitor_charge':
      delta = 15;
      break;
    case 'fibonacci_surge':
      delta = 8;
      break;
    case 'chain_link':
      delta = 10;
      break;
    case 'compound_rod':
      delta = 18;
      break;
    case 'reverse':
      delta = 5;
      break;
    case 'false_gauge':
      delta = 5;
      break;
    case 'calibrate':
      delta = -8;
      break;
    case 'rigged_valve':
      delta = 12;
      break;
    case 'siphon':
      delta = 8;
      break;
    case 'scramble':
      delta = 12;
      break;
    case 'bribe_console':
      delta = -18;
      break;
    case 'blood_coolant':
      delta = 20;
      break;
    case 'meltdown_prayer':
      delta = 10;
      break;
    case 'dead_mans_switch':
      delta = 10;
      break;
    case 'corroded_rod':
      delta = 15;
      break;
    case 'static_leak':
      delta = 6;
      break;
    case 'mirror':
      return lastCardId && lastCardId !== 'mirror'
        ? estimateCardDelta(lastCardId, perceivedHeat, null, bossId)
        : 10;
    case 'peek_wire':
    case 'audit_trail':
    case 'deep_scan':
    case 'wiretap':
    case 'counter_gaslight':
    case 'silver_tongue':
    case 'plant_isotope':
      delta = 0;
      break;
  }

  if (bossId === 'warden_kalk' && delta < 0) {
    delta = Math.round(delta * 0.5);
  }
  if (bossId === 'core_omega' && CARDS[cardId].category === 'power' && delta > 0) {
    delta = Math.round(delta * 1.5);
  }
  return delta;
}

function buildAiSpeech(
  ai: Seat,
  cardId: CardId,
  bluff: BluffType,
  state: GameState,
  rng: SeededRng
): string {
  const arch: AiArchetype = ai.archetype ?? 'vex';

  if (ai.plantedIsotopes > 0 && rng.next() < 0.7) {
    return arch === 'echo9'
      ? `PERINGATAN: ${ai.plantedIsotopes} ISOTOP ASING TERDETEKSI DI KONSOL.`
      : `Sialan, konsol gue berdetak (${ai.plantedIsotopes} Isotop)! Siapa yang nanam ini?!`;
  }

  if (ai.grudge >= 35 && state.grudgeLog.length > 0 && rng.next() < 0.45) {
    const lastGrudge = state.grudgeLog[state.grudgeLog.length - 1];
    if (lastGrudge.actorId === 'player') {
      if (arch === 'mort' || arch === 'hess') {
        return `Gue masih inget kelakuan lo di Lantai ${lastGrudge.floor} (${lastGrudge.note}). Rasain nih!`;
      }
      if (arch === 'kora' || arch === 'echo9') {
        return `Menyesuaikan strategi berdasarkan insiden Lantai ${lastGrudge.floor}.`;
      }
      return `Masih inget Lantai ${lastGrudge.floor}? Sekarang giliran lo yang keringetan!`;
    }
  }

  if (state.bossAnomaly && rng.next() < 0.25) {
    if (state.bossAnomaly.id === 'blind_gauge' && state.gaugeBlackout) {
      return 'Meteran mati gelap, tapi telinga gue masih denger suara turbin!';
    }
    if (state.bossAnomaly.id === 'warden_kalk') {
      return 'Katup pendingin disunat setengah, jangan buang napas sia-sia!';
    }
  }

  if (bluff === 'safe') {
    return arch === 'vex' || arch === 'volt'
      ? 'Santai aja bos, jarumnya masih jauh!'
      : 'Menurut hitunganku, reaktor masih sangat stabil.';
  }
  if (bluff === 'critical') {
    return arch === 'mort' || arch === 'hess'
      ? 'Awas! Ini udah di ujung tanduk, jangan nekat!'
      : 'Hati-hati, suhu inti mulai tidak wajar!';
  }
  if (bluff === 'accuse') {
    return 'Lo dari tadi nyimpen kartu sabotase ya? Ngaku!';
  }

  switch (cardId) {
    case 'overload':
    case 'overclock_x2':
      return arch === 'vex' || arch === 'rukh' || arch === 'volt'
        ? 'GASPOL! Biar sekalian terang benderang ini reaktor!'
        : 'Meningkatkan tekanan secara agresif.';
    case 'vent_15':
    case 'thermal_vent_heavy':
    case 'emergency_scram':
      return 'Buang uap dulu, belum saatnya gue hangus.';
    case 'reverse':
      return 'Putar balik arahnya! Biar orang sebelah yang pusing.';
    case 'peek_wire':
      return 'Cek kabel inti sebentar... hmm, menarik.';
    case 'siphon':
    case 'scramble':
      return 'Pinjam tangan lo sebentar, jangan pelit!';
    default:
      return rng.pick(OPENING_LINES[arch]);
  }
}

export function chooseAiAction(
  state: GameState,
  ai: Seat,
  rng: SeededRng
): AiDecision {
  const profile = RIVAL_PROFILES[ai.archetype ?? 'vex'];
  const bossId = state.bossAnomaly?.id;
  const isotopeHeat = ai.plantedIsotopes * 15;
  const blackoutNoise = state.gaugeBlackout ? rng.int(-8, 8) : 0;
  const perceivedHeat = Math.max(0, state.heat + state.falseGaugeOffset + isotopeHeat + blackoutNoise);
  const estThreshold = (ai.intelMin + ai.intelMax) / 2;
  const margin = estThreshold - perceivedHeat;

  let bestUid = ai.hand[0].uid;
  let bestScore = -9999;

  for (const card of ai.hand) {
    const delta = estimateCardDelta(card.id, perceivedHeat, state.lastPlayedCardId, bossId);
    const projected = perceivedHeat + delta;
    let score = 0;

    // Avoid blowing self up unless forced
    if (projected >= ai.intelMin) {
      score -= 120 + (projected - ai.intelMin) * 3;
    } else if (projected >= estThreshold - 10) {
      score -= 25;
    }

    // Cooling priority when hot or isotope planted
    if (delta < 0) {
      if (margin < 24 || ai.plantedIsotopes > 0) {
        score += 42 + (ai.plantedIsotopes > 0 ? 25 : 0);
      } else {
        score -= 8;
      }
    }

    // Aggression-driven heat pushing
    if (delta >= 20) {
      score += margin > 22 ? 25 + profile.aggression * 25 : -20;
    } else if (delta > 0 && delta < 20) {
      score += margin > 14 ? 12 + profile.aggression * 10 : -10;
    }

    // Archetype nuances
    if ((ai.archetype === 'kora' || ai.archetype === 'hess' || ai.archetype === 'echo9') && card.id === 'peek_wire') {
      score += 32;
    }
    if ((ai.archetype === 'mort' || ai.archetype === 'hess') && card.id === 'counter_gaslight') {
      score += 30;
    }
    if ((ai.archetype === 'nyx' || ai.archetype === 'sable') && (card.id === 'false_gauge' || card.id === 'mirror')) {
      score += 26;
    }
    if ((card.id === 'scramble' || card.id === 'siphon') && ai.grudge >= 30) {
      score += 35;
    }
    if (card.id === 'reverse' && margin < 22) {
      score += 32;
    }

    score += rng.next() * 12;

    if (score > bestScore) {
      bestScore = score;
      bestUid = card.uid;
    }
  }

  const chosenCard = ai.hand.find((c) => c.uid === bestUid) ?? ai.hand[0];

  let bluff: BluffType = 'none';
  const bluffChance = Math.min(0.85, profile.bluffRate * 0.55 + state.floor * 0.03);
  if (rng.next() < bluffChance) {
    if (ai.grudge >= 40 && rng.next() < 0.35) {
      bluff = 'accuse';
    } else if (perceivedHeat > 55) {
      bluff = profile.aggression > 0.65 ? 'safe' : 'critical';
    } else {
      bluff = rng.next() < 0.5 ? 'critical' : 'safe';
    }
  }

  const speech = buildAiSpeech(ai, chosenCard.id, bluff, state, rng);
  return { cardUid: chosenCard.uid, bluff, speech };
}
