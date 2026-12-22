import type { CardDef, CardId, CardInstance } from './types.ts';
import type { SeededRng } from './rng.ts';

export const CARDS: Record<CardId, CardDef> = {
  boost_10: {
    id: 'boost_10',
    name: 'Rod +10%',
    shortTag: 'BST10',
    category: 'power',
    description: 'Naikkan panas reaktor +10% dan tambah multiplier +0.2×.',
    badge: '+10%',
    copies: 6,
  },
  boost_25: {
    id: 'boost_25',
    name: 'Surge +25%',
    shortTag: 'BST25',
    category: 'power',
    description: 'Dorong panas reaktor +25% dan tambah multiplier +0.5×.',
    badge: '+25%',
    copies: 4,
  },
  vent_15: {
    id: 'vent_15',
    name: 'Coolant Vent',
    shortTag: 'VENT',
    category: 'math',
    description: 'Buang panas reaktor -15% (minimal 0%) dan tambah multiplier +0.1×.',
    badge: '-15%',
    copies: 5,
  },
  overclock_x2: {
    id: 'overclock_x2',
    name: 'Overclock ×2',
    shortTag: 'OC×2',
    category: 'math',
    description: 'Gandakan panas reaktor saat ini (2×) dan tambah multiplier +1.0×!',
    badge: '×2 HEAT',
    copies: 2,
  },
  reverse: {
    id: 'reverse',
    name: 'Reverse Flow',
    shortTag: 'REV',
    category: 'sabotage',
    description: 'Balik arah giliran meja, +5% panas, dan tambah multiplier +0.3×.',
    badge: 'REV',
    copies: 4,
  },
  peek_wire: {
    id: 'peek_wire',
    name: 'Peek Wire',
    shortTag: 'PEEK',
    category: 'intel',
    description: 'Sempitkan tebakan ambang batas ledakan di lantai ini dan +0.2× multiplier.',
    badge: 'INTEL',
    copies: 4,
  },
  false_gauge: {
    id: 'false_gauge',
    name: 'False Gauge',
    shortTag: 'SPOOF',
    category: 'intel',
    description: 'Palsukan pembacaan meteran AI sebesar -14% hingga -22% dan +0.4× multiplier.',
    badge: 'FAKE',
    copies: 3,
  },
  counter_gaslight: {
    id: 'counter_gaslight',
    name: 'Counter-Gaslight',
    shortTag: 'SHIELD',
    category: 'intel',
    description: 'Aktifkan perisai anti-gertak 1 giliran & tangkal sabotase; +0.3× multiplier.',
    badge: 'GUARD',
    copies: 3,
  },
  mirror: {
    id: 'mirror',
    name: 'Mirror Protocol',
    shortTag: 'MIRR',
    category: 'math',
    description: 'Tiru efek kartu terakhir yang dimainkan di meja dan tambah +0.4× multiplier.',
    badge: 'COPY',
    copies: 3,
  },
  siphon: {
    id: 'siphon',
    name: 'Siphon Cell',
    shortTag: 'SIPH',
    category: 'sabotage',
    description: 'Curi 1 kartu acak dari lawan berikutnya, +8% panas, dan +0.3× multiplier.',
    badge: 'STEAL',
    copies: 3,
  },
  scramble: {
    id: 'scramble',
    name: 'Scramble Hand',
    shortTag: 'SCRM',
    category: 'sabotage',
    description: 'Paksa lawan berikutnya buang 1 kartu acak, +12% panas, dan +0.3× multiplier.',
    badge: 'DISRUPT',
    copies: 3,
  },
  overload: {
    id: 'overload',
    name: 'Core Overload',
    shortTag: 'OVRLD',
    category: 'power',
    description: 'Suntik +35% panas brutal ke reaktor dan ledakkan multiplier +1.5×!',
    badge: '+35%',
    copies: 2,
  },
};

export const CARD_LIST: CardDef[] = Object.values(CARDS);

let uidCounter = 0;

export function createDeck(rng: SeededRng): CardInstance[] {
  const deck: CardInstance[] = [];
  for (const def of CARD_LIST) {
    for (let i = 0; i < def.copies; i++) {
      uidCounter += 1;
      deck.push({
        uid: `${def.id}_${uidCounter}_${rng.int(100, 999)}`,
        id: def.id,
      });
    }
  }
  return rng.shuffle(deck);
}
