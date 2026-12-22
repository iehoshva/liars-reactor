import type { RelicDef, RelicId } from './types.ts';

export const RELICS: Record<RelicId, RelicDef> = {
  lead_apron: {
    id: 'lead_apron',
    name: 'Apron Timbal',
    tag: '+1 HP',
    description: 'Tambah +1 Max HP dan pulihkan 1 HP saat diambil.',
  },
  dirty_geiger: {
    id: 'dirty_geiger',
    name: 'Geiger Kotor',
    tag: 'INTEL',
    description: 'Setiap awal lantai atau reset reaktor, jendela ambang batas langsung menyempit ±8%.',
  },
  grudge_amp: {
    id: 'grudge_amp',
    name: 'Penguat Dendam',
    tag: '×MULT',
    description: 'Setiap bluff yang berhasil lolos memberi +0.5× multiplier tambahan.',
  },
  tungsten_core: {
    id: 'tungsten_core',
    name: 'Inti Tungsten',
    tag: 'POWER',
    description: 'Semua kartu Boost & Overload memberi +5% panas ekstra dan +0.4× multiplier.',
  },
  static_mask: {
    id: 'static_mask',
    name: 'Topeng Statis',
    tag: 'BLUFF',
    description: 'AI 35% lebih mudah percaya pada bluff kamu dan lebih jarang menuduh.',
  },
  chain_reaction: {
    id: 'chain_reaction',
    name: 'Reaksi Berantai',
    tag: 'BOOM',
    description: 'Setiap AI hangus meledak, multiplier naik +1.5× dan panas reset berkurang -5%.',
  },
  blood_pact: {
    id: 'blood_pact',
    name: 'Pakta Darah',
    tag: 'RISK',
    description: 'Jika HP kamu tinggal 1, semua kartu memberi +1.0× multiplier ekstra.',
  },
  paranoid_mirror: {
    id: 'paranoid_mirror',
    name: 'Cermin Paranoid',
    tag: 'GUARD',
    description: 'Memainkan Mirror atau Counter-Gaslight memberi +0.8× multiplier dan perisai aktif.',
  },
  last_laugh: {
    id: 'last_laugh',
    name: 'Tawa Terakhir',
    tag: 'COOL',
    description: 'Memainkan Coolant Vent saat panas >= 65% membuang -10% ekstra dan +0.8× multiplier.',
  },
  overclock_coil: {
    id: 'overclock_coil',
    name: 'Kumparan Overclock',
    tag: 'DRAW',
    description: 'Kartu Overclock ×2 dan Reverse memberi +1.0× multiplier ekstra dan tarik 1 kartu.',
  },
};

export const RELIC_LIST: RelicDef[] = Object.values(RELICS);
