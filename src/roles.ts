import type { RoleDef, RoleId } from './types.ts';

export const ROLES: Record<RoleId, RoleDef> = {
  crazy_engineer: {
    id: 'crazy_engineer',
    name: 'Insinyur Gila',
    tagline: 'Kalau sekeringnya meleleh, berarti voltasenya baru pas.',
    archetype: 'OVERCLOCK & BROKEN MATH',
    passiveName: 'Kalkulasi Liar',
    passiveDesc:
      'Semua kartu Math & Overclock memberi +0.5× multiplier ekstra dan +5% panas tambahan. Mulai run dengan Kumparan Overclock.',
    startingHp: 3,
    startingCredits: 45,
    startingRelic: 'overclock_coil',
    signatureCards: ['overclock_x2', 'capacitor_charge', 'fibonacci_surge'],
    accentColor: '#ffb000',
  },
  syndicate_conman: {
    id: 'syndicate_conman',
    name: 'Penipu Sindikat',
    tagline: 'Satu senyum datar di balik topeng timbal lebih tajam dari batang kendali.',
    archetype: 'BLUFF & GASLIGHT',
    passiveName: 'Lidah Beracun',
    passiveDesc:
      'Setiap gertakan yang lolos memberi +35 Credits & +0.6× multiplier ekstra. Grudge awal semua rival AI lebih rendah -12%. Mulai dengan Topeng Statis.',
    startingHp: 3,
    startingCredits: 75,
    startingRelic: 'static_mask',
    signatureCards: ['silver_tongue', 'false_gauge', 'bribe_console'],
    accentColor: '#d4ff00',
  },
  reactor_saboteur: {
    id: 'reactor_saboteur',
    name: 'Saboteur Reaktor',
    tagline: 'Jangan takut panas. Takutlah kalau katup tetangga masih utuh.',
    archetype: 'CURSE, TRAP & SABOTAGE',
    passiveName: 'Arsitek Kerusakan',
    passiveDesc:
      'Setiap rival AI yang meltdown atau terkena Isotop Tanam milikmu memberi +50 Credits & +1.0× multiplier. Mulai dengan Penguat Dendam.',
    startingHp: 3,
    startingCredits: 55,
    startingRelic: 'grudge_amp',
    signatureCards: ['plant_isotope', 'rigged_valve', 'scramble'],
    accentColor: '#ff5c33',
  },
  cold_auditor: {
    id: 'cold_auditor',
    name: 'Auditor Dingin',
    tagline: 'Angka tidak pernah berbohong—operatornyalah yang berkeringat.',
    archetype: 'INTEL & PRECISION',
    passiveName: 'Protokol Verifikasi',
    passiveDesc:
      'Awal tiap lantai langsung membuka jendela ambang ledakan ±10%. Memainkan kartu Intel langsung menarik +1 kartu tambahan. Mulai dengan Geiger Kotor.',
    startingHp: 3,
    startingCredits: 60,
    startingRelic: 'dirty_geiger',
    signatureCards: ['audit_trail', 'deep_scan', 'calibrate'],
    accentColor: '#39ff14',
  },
  radiation_cultist: {
    id: 'radiation_cultist',
    name: 'Kultis Radiasi',
    tagline: 'Lampu merah menyala bukan peringatan—itu lampu altar.',
    archetype: 'HIGH-HEAT RISK',
    passiveName: 'Misa Cerenkov',
    passiveDesc:
      'Saat panas reaktor ≥75%, semua kartu mencetak 2× skor & +15 Credits. Sekali per run, selamat dari meltdown dengan tersisa 1 HP. Mulai dengan Apron Timbal.',
    startingHp: 4,
    startingCredits: 35,
    startingRelic: 'lead_apron',
    signatureCards: ['blood_coolant', 'meltdown_prayer', 'dead_mans_switch'],
    accentColor: '#ff2a2a',
  },
};

export const ROLE_LIST: RoleDef[] = Object.values(ROLES);
