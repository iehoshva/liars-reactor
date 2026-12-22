import type { BluffType, CardId, RelicId, RoleId, TellState } from './types';
import { CARDS } from './cards';
import { RELICS } from './relics';
import { ROLES } from './roles';

export type Lang = 'id' | 'en';

const STORAGE_KEY = 'liars_reactor_lang';

export function loadLang(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'id') return saved;
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return 'id';
}

export function saveLang(lang: Lang): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

export const UI_TEXT = {
  id: {
    subtitle: 'Nuclear Bluff Roguelike • Text-RPG Encounters • 9 Rival Sindikat',
    rule1:
      '<strong>Pilih 1 dari 5 Operator Role:</strong> Insinyur Gila, Penipu Sindikat, Saboteur, Auditor Dingin, atau Kultis Radiasi — masing-masing punya dek awal, relik, &amp; pasif perusak matematika.',
    rule2:
      '<strong>Kartu (1–4) + Gertak (Q/W/E/T):</strong> Pilih sikap gertakan dulu lalu mainkan kartu. AI mengingat dendam kebohonganmu lintas lantai.',
    rule3:
      '<strong>16 Sektor, Lantai Heal &amp; Pasar Gelap:</strong> Pulihkan diri di <strong>Decontamination Bay</strong> sebelum 4 Boss Anomali, upgrade kartu <strong>+</strong> atau bakar Kutukan, lalu tembus <strong>ENDLESS OVERDRIVE</strong>.',
    playRun: '▶ MAIN RUN',
    dailySeed: '☢ DAILY SEED',
    manualBtn: '? MANUAL',
    customSeedLabel: 'CUSTOM SEED:',
    customSeedPlaceholder: 'MISAL: PRIPYAT-86',
    loadBtn: 'MUAT',
    sector: 'SEKTOR',
    endless: 'ENDLESS',
    score: 'SKOR',
    mult: 'MULT',
    deckBtn: 'DEK',
    newBtn: 'BARU',
    bluffCaption: 'GERTAK:',
    yourTurn: '▶ GILIRANMU',
    aiThinking: 'BERPIKIR...',
    heatLabel: 'PANAS REAKTOR',
    thresholdLabel: 'AMBANG',
    dirLabel: 'ARAH',
    dirCw: '↻ SEARAH',
    dirCcw: '↺ TERBALIK',
    grudgeLabel: 'DENDAM',
    eventLog: 'LOG KEJADIAN',
    guardActive: 'PERISAI AKTIF',
    closeEsc: '✕ TUTUP [ESC]',
    noCards: 'Tidak ada kartu di tangan.',
    roleSelectTitle: 'PILIH OPERATOR ROLE',
    roleSelectSub: 'Setiap role mengubah dek awal, relik awal, & gaya main yang meledakkan skor.',
    backTitle: '← TITLE',
    passiveLabel: 'PASIF',
    startRelicLabel: 'RELIK AWAL',
    startCardsLabel: 'KARTU KHAS',
    deployRole: 'PILIH ROLE',
  },
  en: {
    subtitle: 'Nuclear Bluff Roguelike • Text-RPG Encounters • 9 Syndicate Rivals',
    rule1:
      '<strong>Pick 1 of 5 Operator Roles:</strong> Crazy Engineer, Syndicate Conman, Reactor Saboteur, Cold Auditor, or Radiation Cultist — each with a unique deck, relic, &amp; rule-breaking passive.',
    rule2:
      '<strong>Cards (1–4) + Bluffs (Q/W/E/T):</strong> Pick a bluff stance first, then play a card. Syndicate AIs remember every lie and hold grudges across floors.',
    rule3:
      '<strong>16 Sectors, Heal Bays &amp; Black Market:</strong> Recover at <strong>Decontamination Bays</strong> before 4 Boss Anomalies, upgrade <strong>+</strong> cards or burn Curses, then enter <strong>ENDLESS OVERDRIVE</strong>.',
    playRun: '▶ PLAY RUN',
    dailySeed: '☢ DAILY SEED',
    manualBtn: '? MANUAL',
    customSeedLabel: 'CUSTOM SEED:',
    customSeedPlaceholder: 'E.G. PRIPYAT-86',
    loadBtn: 'LOAD',
    sector: 'SECTOR',
    endless: 'ENDLESS',
    score: 'SCORE',
    mult: 'MULT',
    deckBtn: 'DECK',
    newBtn: 'NEW',
    bluffCaption: 'BLUFF:',
    yourTurn: '▶ YOUR TURN',
    aiThinking: 'THINKING...',
    heatLabel: 'REACTOR HEAT',
    thresholdLabel: 'LIMIT',
    dirLabel: 'FLOW',
    dirCw: '↻ CW',
    dirCcw: '↺ CCW',
    grudgeLabel: 'GRUDGE',
    eventLog: 'EVENT LOG',
    guardActive: 'GUARD ACTIVE',
    closeEsc: '✕ CLOSE [ESC]',
    noCards: 'No cards in hand.',
    roleSelectTitle: 'SELECT OPERATOR ROLE',
    roleSelectSub: 'Each role transforms your starting deck, relic, & broken-math archetype.',
    backTitle: '← TITLE',
    passiveLabel: 'PASSIVE',
    startRelicLabel: 'STARTING RELIC',
    startCardsLabel: 'SIGNATURE CARDS',
    deployRole: 'DEPLOY ROLE',
  },
} as const;

export function getTellLabel(tell: TellState, lang: Lang): string {
  const map: Record<Lang, Record<TellState, string>> = {
    id: {
      calm: 'TENANG',
      nervous: 'GUGUP',
      bluffing: 'GERTAK',
      furious: 'MURKA',
      smirking: 'LICIK',
      fried: 'HANGUS',
    },
    en: {
      calm: 'CALM',
      nervous: 'NERVOUS',
      bluffing: 'BLUFFING',
      furious: 'FURIOUS',
      smirking: 'SMIRKING',
      fried: 'FRIED',
    },
  };
  return map[lang][tell];
}

export function getBluffOptions(
  lang: Lang
): Array<{ id: BluffType; label: string; key: string; hint: string }> {
  if (lang === 'en') {
    return [
      {
        id: 'none',
        label: 'SILENT',
        key: 'Q',
        hint: 'Play card silently [Q] — zero risk of getting caught lying, no bluff bonus.',
      },
      {
        id: 'safe',
        label: 'SAFE BRO',
        key: 'W',
        hint: 'Claim reactor is safe [W] — baits AIs into playing recklessly! Caught lying raises AI Grudge.',
      },
      {
        id: 'critical',
        label: 'CRITICAL!',
        key: 'E',
        hint: 'Warn meltdown is imminent [E] — scares AIs into burning defensive Vents/Reverses.',
      },
      {
        id: 'accuse',
        label: 'ACCUSE!',
        key: 'T',
        hint: 'Call out the last AI bluff [T] — punish liars (watch NERVOUS/BLUFFING tells!). Synergizes with Black Box.',
      },
    ];
  }
  return [
    {
      id: 'none',
      label: 'DIAM',
      key: 'Q',
      hint: 'Main kartu tanpa bicara [Q] — aman, nol risiko ketahuan bohong.',
    },
    {
      id: 'safe',
      label: 'AMAN BRO',
      key: 'W',
      hint: 'Klaim reaktor masih dingin [W] — pancing AI main nekat & meledak! Ketahuan bohong = Dendam AI naik.',
    },
    {
      id: 'critical',
      label: 'KRITIS!',
      key: 'E',
      hint: 'Nakut-nakutin reaktor mau meledak [E] — bikin AI panik & buang kartu Vent/Reverse.',
    },
    {
      id: 'accuse',
      label: 'TUDUH!',
      key: 'T',
      hint: 'Tangkap basah AI yang barusan bohong [T] — cek badge GUGUP/GERTAK mereka! Sinergi kuat dengan Kotak Hitam.',
    },
  ];
}

const EN_ROLES: Record<RoleId, { name: string; tagline: string; passiveName: string; passiveDesc: string }> = {
  crazy_engineer: {
    name: 'Crazy Engineer',
    tagline: 'Push the core to the redline and weaponize broken math.',
    passiveName: 'Unstable Overclock',
    passiveDesc: 'Every MATH card grants +0.5× extra multiplier and +5% bonus heat.',
  },
  syndicate_conman: {
    name: 'Syndicate Conman',
    tagline: 'Sell a lie at 90% heat and cash out before anyone blinks.',
    passiveName: 'Venomous Tongue',
    passiveDesc: 'Unchallenged bluffs grant +35 Credits & +0.6× mult. AIs start with -15 Grudge.',
  },
  reactor_saboteur: {
    name: 'Reactor Saboteur',
    tagline: 'Plant silent isotopes and profit when rivals detonate.',
    passiveName: 'Chain Detonation',
    passiveDesc: 'Whenever an AI melts down or triggers a planted isotope, gain +50 Credits & +1.0× mult.',
  },
  cold_auditor: {
    name: 'Cold Auditor',
    tagline: 'Never guess when you can calculate the exact meltdown window.',
    passiveName: 'Forensic Margin',
    passiveDesc: 'Start every sector knowing the threshold within ±10%. INTEL cards also draw +1 card.',
  },
  radiation_cultist: {
    name: 'Radiation Cultist',
    tagline: 'The reactor does not kill the faithful—it multiplies them.',
    passiveName: 'Embrace the Core',
    passiveDesc: 'At ≥75% heat, all cards score 2× & grant +15 Credits. Survive 1 lethal meltdown per run (+1 HP).',
  },
};

export function getRoleText(roleId: RoleId, lang: Lang) {
  const base = ROLES[roleId];
  if (lang === 'en') {
    const en = EN_ROLES[roleId];
    return { ...base, ...en };
  }
  return base;
}

const EN_CARDS: Partial<Record<CardId, { name: string; description: string; upgradedDescription: string }>> = {
  boost_10: {
    name: 'Control Rod +10%',
    description: 'Inject +10% reactor heat and gain +0.2× multiplier.',
    upgradedDescription: 'Inject +14% heat and gain +0.5× multiplier.',
  },
  boost_25: {
    name: 'Power Surge +25%',
    description: 'Spike reactor heat by +25% and gain +0.5× multiplier.',
    upgradedDescription: 'Spike heat by +30% and gain +0.9× multiplier.',
  },
  vent_15: {
    name: 'Coolant Vent -15%',
    description: 'Open coolant valves: -15% heat (min 0%) and +0.1× multiplier.',
    upgradedDescription: 'Open heavy valves: -22% heat and +0.3× multiplier.',
  },
  overload: {
    name: 'Core Overload',
    description: 'Brutal +35% heat surge and explode multiplier by +1.5×!',
    upgradedDescription: 'Brutal +40% heat surge and explode multiplier by +2.4×!',
  },
  emergency_scram: {
    name: 'Emergency SCRAM',
    description: 'Drop heat by -35% immediately. Exhausts for this sector.',
    upgradedDescription: 'Drop heat by -45% & gain +0.5× mult. Exhausts.',
  },
  thermal_vent_heavy: {
    name: 'Cryo Purge',
    description: 'Cool reactor by -22% and gain +10 Credits.',
    upgradedDescription: 'Cool reactor by -28% and gain +20 Credits.',
  },
  overclock_x2: {
    name: 'Overclock ×2',
    description: 'Double current reactor heat (2×) and surge multiplier by +1.0×.',
    upgradedDescription: 'Double current heat (2×) and surge multiplier by +1.8×.',
  },
  capacitor_charge: {
    name: 'Thermal Capacitor',
    description: 'Add +12% heat and multiply current multiplier by ×1.35.',
    upgradedDescription: 'Add +15% heat and multiply current multiplier by ×1.6.',
  },
  fibonacci_surge: {
    name: 'Fibonacci Surge',
    description: 'Heat increases by +8% per card played this floor (max +32%) & +0.8× mult.',
    upgradedDescription: 'Heat +10% per card played (max +40%) & +1.4× mult.',
  },
  chain_link: {
    name: 'Chain Link',
    description: 'Add +10% heat, draw 1 card, and gain +0.5× multiplier.',
    upgradedDescription: 'Add +12% heat, draw 2 cards, and gain +0.9× multiplier.',
  },
  mirror: {
    name: 'Mirror Protocol',
    description: 'Copy the last card played on the table and gain +0.4× multiplier.',
    upgradedDescription: 'Copy the last card played and gain +0.9× multiplier.',
  },
  compound_rod: {
    name: 'Compound Rod',
    description: 'Add +15% heat; if heat ≥ 60%, gain an extra +1.2× multiplier.',
    upgradedDescription: 'Add +18% heat; if heat ≥ 50%, gain an extra +2.0× multiplier.',
  },
  peek_wire: {
    name: 'Peek Wire',
    description: 'Narrow the hidden meltdown threshold window and gain +0.2× mult.',
    upgradedDescription: 'Pinpoint threshold within ±4% and gain +0.6× mult.',
  },
  audit_trail: {
    name: 'Audit Trail',
    description: 'Reveal threshold ±8%, gain +20 Credits, and cool -5% heat.',
    upgradedDescription: 'Reveal threshold ±5%, gain +35 Credits, and cool -8% heat.',
  },
  deep_scan: {
    name: 'Deep Scan',
    description: 'Expose AI bluffing states, pierce Blackout Gauge, and gain +0.4× mult.',
    upgradedDescription: 'Expose exact threshold ±3%, pierce Blackout, and +0.9× mult.',
  },
  wiretap: {
    name: 'Syndicate Wiretap',
    description: 'Lower all AI Grudge by -12% and gain +15 Credits.',
    upgradedDescription: 'Lower all AI Grudge by -22% and gain +30 Credits.',
  },
  calibrate: {
    name: 'Zero Calibrate',
    description: 'Stabilize heat by -8%, draw 1 card, and gain +0.3× multiplier.',
    upgradedDescription: 'Stabilize heat by -12%, draw 2 cards, and gain +0.6× mult.',
  },
  reverse: {
    name: 'Reverse Flow',
    description: 'Flip turn order direction, +5% heat, and +0.3× multiplier.',
    upgradedDescription: 'Flip turn order direction, +8% heat, and +0.8× multiplier.',
  },
  false_gauge: {
    name: 'False Gauge',
    description: 'Spoof AI heat readings by -14% to -22% and gain +0.4× mult.',
    upgradedDescription: 'Spoof AI readings by -20% to -30% and gain +0.8× mult.',
  },
  counter_gaslight: {
    name: 'Counter-Gaslight',
    description: 'Raise anti-bluff shield for 1 turn (blocks AI callouts) & +0.3× mult.',
    upgradedDescription: 'Raise shield, drop AI Grudge -10%, and gain +0.7× mult.',
  },
  silver_tongue: {
    name: 'Silver Tongue',
    description: 'Gain +25 Credits, drop AI Grudge -10%, and +0.4× multiplier.',
    upgradedDescription: 'Gain +45 Credits, drop AI Grudge -18%, and +0.8× multiplier.',
  },
  plant_isotope: {
    name: 'Plant Isotope',
    description: 'Plant a +15% hidden heat bomb on the next rival seat.',
    upgradedDescription: 'Plant 2 hidden heat bombs (+30%) on the next rival seat!',
  },
  rigged_valve: {
    name: 'Rigged Valve',
    description: 'Plant 1 isotope on the next rival, +10% heat, and +0.5× mult.',
    upgradedDescription: 'Plant 1 isotope on ALL alive rivals and +0.9× mult!',
  },
  siphon: {
    name: 'Siphon Cell',
    description: 'Steal 1 random card from the next rival, +8% heat, +0.3× mult.',
    upgradedDescription: 'Steal 1 card, gain +25 Credits, +8% heat, +0.7× mult.',
  },
  scramble: {
    name: 'Scramble Hand',
    description: 'Discard hand & redraw 4 fresh cards; +12% heat, +0.3× mult.',
    upgradedDescription: 'Redraw 4 fresh cards; +8% heat, +0.8× mult.',
  },
  bribe_console: {
    name: 'Bribe Console',
    description: 'Pay 20 Credits to cool -25% heat and reset AI Grudge -20%.',
    upgradedDescription: 'Pay 15 Credits to cool -32% heat and reset AI Grudge -35%.',
  },
  blood_coolant: {
    name: 'Blood Coolant',
    description: 'Sacrifice 1 HP (if HP > 1) to cool -30% & surge +1.8× mult!',
    upgradedDescription: 'Sacrifice 1 HP to cool -40% & surge +3.0× mult!',
  },
  meltdown_prayer: {
    name: 'Meltdown Prayer',
    description: 'Add +18% heat. If heat ≥ 70%, gain +1.6× mult & +30 Credits.',
    upgradedDescription: 'Add +20% heat. If heat ≥ 60%, gain +2.6× mult & +50 Credits.',
  },
  dead_mans_switch: {
    name: "Dead Man's Switch",
    description: 'Set heat to 85% of threshold? No—spike +28% heat & +2.0× mult! Exhausts.',
    upgradedDescription: 'Spike +30% heat & +3.2× mult + Guard! Exhausts.',
  },
  corroded_rod: {
    name: 'Corroded Rod (CURSE)',
    description: 'CURSE: Forces +14% unstable heat with zero multiplier gain. Burn at Shop!',
    upgradedDescription: 'CURSE: Forces +10% heat. Burn at Shop!',
  },
  static_leak: {
    name: 'Static Leak (CURSE)',
    description: 'CURSE: Clogs your hand and raises all AI Grudge by +10%. Burn at Shop!',
    upgradedDescription: 'CURSE: Raises AI Grudge by +6%. Burn at Shop!',
  },
};

export function getCardText(cardId: CardId, upgraded: boolean, lang: Lang): { name: string; desc: string } {
  const base = CARDS[cardId];
  if (lang === 'en' && EN_CARDS[cardId]) {
    const en = EN_CARDS[cardId]!;
    return {
      name: upgraded ? `${en.name}+` : en.name,
      desc: upgraded ? en.upgradedDescription : en.description,
    };
  }
  return {
    name: upgraded ? `${base.name}+` : base.name,
    desc: upgraded ? base.upgradedDescription : base.description,
  };
}

export function getRelicText(relicId: RelicId, _lang: Lang): { name: string; desc: string } {
  const base = RELICS[relicId];
  // Relics already have crisp technical names; provide concise EN fallback via base
  return { name: base.name, desc: base.description };
}

export function renderManualHtml(lang: Lang): string {
  if (lang === 'en') {
    return `
      <div class="manual-grid">
        <section class="manual-card">
          <h3>01 // CORE OBJECTIVE</h3>
          <p>Survive <strong>16 escalating sectors</strong> (plus <strong>Endless Overdrive</strong>) against 3 Syndicate AI rivals around a nuclear reactor with a <strong>hidden meltdown threshold</strong> (70%–118%).</p>
          <p>Whoever pushes reactor heat past the hidden threshold on their turn suffers a <strong>MELTDOWN (-1 HP)</strong>. Fry all rivals in the sector to advance!</p>
        </section>

        <section class="manual-card">
          <h3>02 // CARDS (1–4) VS BLUFFS (Q / W / E / T)</h3>
          <p><strong>Step 1 (Optional):</strong> Choose a <strong>BLUFF stance</strong> (<code>Q/W/E/T</code>) to manipulate AI psychology.<br/>
          <strong>Step 2:</strong> Play a <strong>CARD</strong> (<code>1–4</code>) to alter heat, flow, intel, or plant bombs.</p>
          <ul class="manual-list">
            <li><strong>SILENT [Q]:</strong> Play safely with zero risk of being called out.</li>
            <li><strong>SAFE BRO [W]:</strong> Bait AIs into playing aggressively and blowing themselves up. Caught lying = huge Grudge spike!</li>
            <li><strong>CRITICAL! [E]:</strong> Scare AIs into wasting defensive Vents/Reverses.</li>
            <li><strong>ACCUSE! [T]:</strong> Catch a rival who just bluffed (watch for <code>NERVOUS</code> / <code>BLUFFING</code> tells!).</li>
          </ul>
        </section>

        <section class="manual-card">
          <h3>03 // GRUDGE MEMORY &amp; VISUAL TELLS</h3>
          <p>Every Syndicate AI tracks your lies in a persistent <strong>Grudge Ledger</strong> across floors. High Grudge makes rivals call you out, quote your past lies, and save <code>Reverse</code> traps specifically for you.</p>
          <p>Watch their <strong>SVG portraits &amp; Tell badges</strong> (<code>CALM</code>, <code>NERVOUS</code>, <code>BLUFFING</code>, <code>FURIOUS</code>) to read when they are lying!</p>
        </section>

        <section class="manual-card">
          <h3>04 // SECTORS, HEAL BAYS, BOSSES &amp; SHOP</h3>
          <ul class="manual-list">
            <li><strong>Decontamination Bays (Floors 3, 7, 11, 15):</strong> Free Safe Rooms before every Boss — Heal +2 HP (or +1 Max HP), Upgrade a card, or Purge a Curse!</li>
            <li><strong>Boss Anomalies (Floors 4, 8, 12, 16+):</strong> Rule-breaking hazards (Inverted Vents, Blackout Gauge, Ambient Heat, Double Overclock).</li>
            <li><strong>Text-RPG Encounters &amp; Black Market Shop:</strong> Spend Credits (<code>₵</code>) to buy cards/relics, Upgrade (<code>+</code>), or Incinerate Curses.</li>
          </ul>
        </section>

        <section class="manual-card manual-wide">
          <h3>05 // KEYBOARD SHORTCUTS</h3>
          <div class="shortcut-row">
            <span><kbd>1</kbd>–<kbd>5</kbd> Play Card / Pick Role</span>
            <span><kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd><kbd>T</kbd> Select Bluff</span>
            <span><kbd>D</kbd> Master Deck</span>
            <span><kbd>H</kbd> Field Manual</span>
            <span><kbd>M</kbd> Mute SFX</span>
            <span><kbd>R</kbd> Quick Restart (End)</span>
            <span><kbd>ESC</kbd> Close Modal</span>
          </div>
        </section>
      </div>
    `;
  }

  return `
    <div class="manual-grid">
      <section class="manual-card">
        <h3>01 // TUJUAN UTAMA</h3>
        <p>Bertahan hidup melewati <strong>16 Sektor</strong> (plus <strong>Endless Overdrive</strong>) melawan 3 Rival Sindikat di sekitar reaktor nuklir dengan <strong>ambang ledak rahasia</strong> (70%–118%).</p>
        <p>Siapa pun yang mendorong panas melewati ambang rahasia tepat di gilirannya akan terkena <strong>MELTDOWN (-1 HP)</strong>. Hanguskan semua AI di sektor itu untuk lanjut!</p>
      </section>

      <section class="manual-card">
        <h3>02 // KARTU (1–4) VS GERTAK (Q / W / E / T)</h3>
        <p><strong>Langkah 1 (Opsional):</strong> Pilih <strong>GERTAK</strong> (<code>Q/W/E/T</code>) untuk memanipulasi psikologi AI.<br/>
        <strong>Langkah 2:</strong> Mainkan <strong>KARTU</strong> (<code>1–4</code>) untuk ubah panas, arah meja, intip ambang, atau tanam bom isotop.</p>
        <ul class="manual-list">
          <li><strong>DIAM [Q]:</strong> Main aman tanpa bicara, nol risiko ketahuan bohong.</li>
          <li><strong>AMAN BRO [W]:</strong> Kompori AI biar nekat manasin reaktor &amp; meledak sendiri! Ketahuan bohong = Dendam AI melonjak.</li>
          <li><strong>KRITIS! [E]:</strong> Nakut-nakutin AI biar panik &amp; buang kartu defensif (Vent/Reverse).</li>
          <li><strong>TUDUH! [T]:</strong> Tangkap basah AI yang barusan bohong (pantau badge <code>GUGUP</code> / <code>GERTAK</code> mereka!).</li>
        </ul>
      </section>

      <section class="manual-card">
        <h3>03 // MEMORI DENDAM &amp; VISUAL TELLS</h3>
        <p>Tiap AI Sindikat mencatat kebohonganmu lintas lantai. Makin tinggi <strong>DENDAM</strong> mereka, makin sering mereka membongkar gertakanmu, menyindir insiden lantai sebelumnya, dan menyimpan <code>Reverse</code> khusus untuk menjebakmu.</p>
        <p>Baca <strong>topeng SVG &amp; badge Tell</strong> mereka (<code>TENANG</code>, <code>GUGUP</code>, <code>GERTAK</code>, <code>MURKA</code>) untuk menebak kapan mereka sedang panik atau menipu!</p>
      </section>

      <section class="manual-card">
        <h3>04 // LANTAI HEAL, BOSS &amp; PASAR GELAP</h3>
        <ul class="manual-list">
          <li><strong>Decontamination Bay (Lantai 3, 7, 11, 15):</strong> Lantai Heal gratis sebelum tiap Boss — Pulihkan +2 HP (+1 Max HP jika penuh), Upgrade kartu, atau bersihkan Kutukan!</li>
          <li><strong>Boss Anomali (Lantai 4, 8, 12, 16+):</strong> Aturan global gila (Vent Terbalik, Meteran Blackout, Panas Ambient, Double Overclock).</li>
          <li><strong>Text-RPG Encounter &amp; Pasar Gelap:</strong> Belanjakan Kredit (<code>₵</code>) untuk beli kartu/relik, Upgrade (<code>+</code>), atau bakar kartu Kutukan.</li>
        </ul>
      </section>

      <section class="manual-card manual-wide">
        <h3>05 // SHORTCUT KEYBOARD</h3>
        <div class="shortcut-row">
          <span><kbd>1</kbd>–<kbd>5</kbd> Main Kartu / Pilih Role</span>
          <span><kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd><kbd>T</kbd> Pilih Gertak</span>
          <span><kbd>D</kbd> Master Deck</span>
          <span><kbd>H</kbd> Buka Manual</span>
          <span><kbd>M</kbd> Mute Audio</span>
          <span><kbd>R</kbd> Main Lagi (End)</span>
          <span><kbd>ESC</kbd> Tutup Modal</span>
        </div>
      </section>
    </div>
  `;
}
