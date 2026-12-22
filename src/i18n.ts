import type { AiArchetype, BluffType, BossId, CardId, EncounterDef, RelicId, RoleId, TellState } from './types';
import { CARDS } from './cards';
import { BOSS_ANOMALIES, RIVAL_PROFILES } from './encounters';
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
    // Telemetry & Bluff
    drawLabel: 'DRAW',
    discLabel: 'DISC',
    aiGaugeLabel: 'AI GAUGE',
    bluffSafe: 'AMAN',
    bluffCritical: 'KRITIS',
    bluffAccuse: 'TUDUH',
    bluffSilent: 'DIAM',
    // Relic Draft Modal
    relicDraftTitle: 'PILIH 1 RELIK BARU',
    relicDraftSub: 'Sektor berhasil dibersihkan. Pasang satu relik sindikat sebelum turun lebih dalam.',
    pickRelicBtn: 'AMBIL RELIK',
    skipRelicBtn: 'LEWATI',
    // Shop Modal
    shopTitle: 'PASAR GELAP SEKTOR',
    shopSub: 'Semua transaksi ilegal, tanpa garansi keselamatan.',
    shopCardsHeading: 'KARTU SELUNDUPAN',
    shopRelicsHeading: 'RELIK GELAP',
    shopServicesHeading: 'LAYANAN MEJA',
    shopBuyBtn: 'BELI',
    shopSoldBtn: 'TERJUAL',
    shopUpgradeBtn: 'UPGRADE (+)',
    shopUpgradeDesc: 'Tingkatkan 1 kartu acak yang belum di-upgrade di Master Deck.',
    shopIncinerateBtn: 'BAKAR KARTU',
    shopIncinerateDesc: 'Hanguskan 1 Kutukan (atau kartu lemah) dari Master Deck.',
    shopPatchSuitBtn: 'TAMBAL BAJU (+1 HP)',
    shopPatchSuitDesc: 'Pulihkan +1 HP sebelum memasuki sektor berikutnya.',
    shopDescendBtn: 'LANJUT TURUN →',
    shopDoneBadge: 'SELESAI',
    // Encounter Outcome
    encounterContinueBtn: 'LANJUTKAN →',
    encounterBadge: 'ENCOUNTER SEKTOR',
    deconBadge: 'SAFE ROOM // HEAL',
    // Deck Viewer Modal
    deckViewerTitle: 'MASTER DECK',
    deckViewerSub: 'Seluruh kartu yang kamu bawa lintas sektor.',
    deckUpgradedCount: 'UPGRADED',
    deckCurseCount: 'KUTUKAN',
    // End Screen / Autopsy Modal
    victoryTitle: 'CORE CONQUERED',
    victorySub: 'Kamu menaklukkan 16 Sektor Reaktor Sindikat.',
    meltdownTitle: 'MELTDOWN AUTOPSY',
    meltdownSub: 'Radiasi menembus batas aman. Sinyal operator terputus.',
    autopsyCauseLabel: 'PENYEBAB',
    autopsyTurnsLabel: 'GILIRAN',
    autopsyBluffsLabel: 'GERTAKAN',
    autopsyCaughtLabel: 'TERTANGKAP',
    autopsyFriedLabel: 'AI HANGUS',
    autopsyBossesLabel: 'BOSS',
    autopsyPeakHeatLabel: 'PANAS PUNCAK',
    autopsyPeakMultLabel: 'MULT PUNCAK',
    endlessBtn: '☢ ENDLESS OVERDRIVE',
    restartBtn: '↻ MAIN LAGI [R]',
    copyShareBtn: 'SALIN SKOR',
    copiedShareBtn: '✓ TERSALIN',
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
    // Telemetry & Bluff
    drawLabel: 'DRAW',
    discLabel: 'DISC',
    aiGaugeLabel: 'AI GAUGE',
    bluffSafe: 'SAFE',
    bluffCritical: 'CRITICAL',
    bluffAccuse: 'ACCUSE',
    bluffSilent: 'SILENT',
    // Relic Draft Modal
    relicDraftTitle: 'CHOOSE 1 NEW RELIC',
    relicDraftSub: 'Sector cleared. Bolt one Syndicate relic onto your rig before descending.',
    pickRelicBtn: 'TAKE RELIC',
    skipRelicBtn: 'SKIP',
    // Shop Modal
    shopTitle: 'SECTOR BLACK MARKET',
    shopSub: 'All deals are off the books. No safety warranties.',
    shopCardsHeading: 'SMUGGLED CARDS',
    shopRelicsHeading: 'DARK RELICS',
    shopServicesHeading: 'BENCH SERVICES',
    shopBuyBtn: 'BUY',
    shopSoldBtn: 'SOLD',
    shopUpgradeBtn: 'UPGRADE (+)',
    shopUpgradeDesc: 'Upgrade 1 random non-upgraded card in your Master Deck.',
    shopIncinerateBtn: 'INCINERATE',
    shopIncinerateDesc: 'Burn 1 Curse (or weak card) out of your Master Deck.',
    shopPatchSuitBtn: 'PATCH SUIT (+1 HP)',
    shopPatchSuitDesc: 'Restore +1 HP before entering the next sector.',
    shopDescendBtn: 'DESCEND →',
    shopDoneBadge: 'DONE',
    // Encounter Outcome
    encounterContinueBtn: 'CONTINUE →',
    encounterBadge: 'SECTOR ENCOUNTER',
    deconBadge: 'SAFE ROOM // HEAL',
    // Deck Viewer Modal
    deckViewerTitle: 'MASTER DECK',
    deckViewerSub: 'Every card carried in your rig across sectors.',
    deckUpgradedCount: 'UPGRADED',
    deckCurseCount: 'CURSES',
    // End Screen / Autopsy Modal
    victoryTitle: 'CORE CONQUERED',
    victorySub: 'You broke through all 16 Syndicate Reactor sectors.',
    meltdownTitle: 'MELTDOWN AUTOPSY',
    meltdownSub: 'Radiation exceeded lethal margin. Operator signal lost.',
    autopsyCauseLabel: 'CAUSE',
    autopsyTurnsLabel: 'TURNS',
    autopsyBluffsLabel: 'BLUFFS',
    autopsyCaughtLabel: 'CAUGHT',
    autopsyFriedLabel: 'AIS FRIED',
    autopsyBossesLabel: 'BOSSES',
    autopsyPeakHeatLabel: 'PEAK HEAT',
    autopsyPeakMultLabel: 'PEAK MULT',
    endlessBtn: '☢ ENDLESS OVERDRIVE',
    restartBtn: '↻ PLAY AGAIN [R]',
    copyShareBtn: 'COPY SHARE',
    copiedShareBtn: '✓ COPIED',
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

const EN_RELICS: Record<RelicId, { name: string; tag: string; desc: string }> = {
  lead_apron: {
    name: 'Lead Apron',
    tag: '+1 HP',
    desc: 'Gain +1 Max HP and heal 1 HP on pickup. Once per floor, survive a meltdown at 1 HP.',
  },
  dirty_geiger: {
    name: 'Dirty Geiger',
    tag: 'INTEL',
    desc: 'At the start of every floor & reactor reset, auto-narrow the meltdown threshold within ±8%.',
  },
  grudge_amp: {
    name: 'Grudge Amp',
    tag: '×MULT',
    desc: 'Every unchallenged bluff adds +0.5× bonus mult; higher AI Grudge scales your score harder.',
  },
  tungsten_core: {
    name: 'Tungsten Core',
    tag: 'POWER',
    desc: 'All Power cards (+10%, +25%, Overload) push +4% extra heat & grant +0.4× multiplier.',
  },
  static_mask: {
    name: 'Static Mask',
    tag: 'BLUFF',
    desc: 'AIs are 35% more likely to swallow your bluffs and far less likely to call you out.',
  },
  chain_reaction: {
    name: 'Chain Reaction',
    tag: 'BOOM',
    desc: 'Whenever an AI melts down: +1.5× mult, +35 Credits & reactor reset heat drops by -5%.',
  },
  blood_pact: {
    name: 'Blood Pact',
    tag: 'RISK',
    desc: 'While sitting at 1 HP, every card you play scores an extra +1.2× multiplier.',
  },
  paranoid_mirror: {
    name: 'Paranoid Mirror',
    tag: 'GUARD',
    desc: 'Playing Mirror or Counter-Gaslight grants +0.8× mult & automatically raises your Guard.',
  },
  last_laugh: {
    name: 'Last Laugh',
    tag: 'COOL',
    desc: 'Playing Coolant Vent / Thermal Purge at ≥65% heat dumps an extra -10% & grants +0.8× mult.',
  },
  overclock_coil: {
    name: 'Overclock Coil',
    tag: 'DRAW',
    desc: 'Overclock ×2 & Reverse cards grant +1.0× extra mult and immediately draw 1 card.',
  },
  copper_shunt: {
    name: 'Copper Shunt',
    tag: 'SHUNT',
    desc: 'Whenever you take a heat spike ≥20%, siphon 25 Credits as surge compensation.',
  },
  black_box: {
    name: 'Black Box',
    tag: 'DATA',
    desc: 'Catching an AI lie (successful callout) immediately pinpoints threshold ±6% & +0.9× mult.',
  },
  bribe_ledger: {
    name: 'Bribe Ledger',
    tag: 'CRED',
    desc: 'Black Market prices are -25% off, and every cleared floor pays out +40 Credits.',
  },
  isotope_vial: {
    name: 'Isotope Vial',
    tag: 'TRAP',
    desc: 'At the start of every floor, a random rival AI console starts rigged with 1 Isotope Bomb.',
  },
  cold_logic: {
    name: 'Cold Logic',
    tag: 'INTEL',
    desc: 'When the known threshold window is ≤14% wide, every card played scores +0.7× extra mult.',
  },
  martyr_badge: {
    name: 'Martyr Badge',
    tag: 'PAIN',
    desc: 'Every time you lose HP and survive, surge +1.5× multiplier & collect +60 Credits.',
  },
  flux_capacitor: {
    name: 'Flux Capacitor',
    tag: 'MATH',
    desc: 'Every 3rd card you play in a floor doubles its multiplier gain.',
  },
  scram_override: {
    name: 'SCRAM Override',
    tag: 'SAVE',
    desc: 'When you play a Curse card, flip its heat penalty into -5% cooling & +0.3× mult.',
  },
  syndicate_ring: {
    name: 'Syndicate Ring',
    tag: 'BLUFF',
    desc: 'Each unchallenged SAFE/CRITICAL lie drops all AI Grudge by -8%.',
  },
  cherno_charm: {
    name: 'Pripyat Charm',
    tag: 'HEAT',
    desc: 'While reactor heat is ≥70%, every turn you survive alive pays out +20 Credits.',
  },
  double_ledger: {
    name: 'Double Ledger',
    tag: 'SCORE',
    desc: 'Clear a floor with ≥100 Credits in your pocket to boost floor score by +25%.',
  },
  faulty_siren: {
    name: 'Faulty Siren',
    tag: 'CHAOS',
    desc: 'Every flow reversal (Reverse) adds +0.6× multiplier & rattles all AIs (+6% Grudge).',
  },
  uranium_dice: {
    name: 'Uranium Dice',
    tag: 'RNG',
    desc: 'Start every floor with a random bonus multiplier between +0.5× and +1.2×.',
  },
  ash_collector: {
    name: 'Ash Collector',
    tag: 'EXHST',
    desc: 'Every Exhaust card you play grants +1.2× extra mult & +35 Credits.',
  },
};

export function getRelicText(relicId: RelicId, lang: Lang): { name: string; tag: string; desc: string } {
  if (lang === 'en') {
    return EN_RELICS[relicId];
  }
  const base = RELICS[relicId];
  return { name: base.name, tag: base.tag, desc: base.description };
}

const EN_RIVAL_TITLES: Record<AiArchetype, string> = {
  vex: 'Corridor 4 Bluffer',
  kora: 'Cold Logic Auditor',
  mort: 'Cracked-Mask Paranoid',
  nyx: 'Switchboard Shadow',
  rukh: 'Slag-Clear Foreman',
  sable: 'Black-Credit Broker',
  volt: 'Short-Circuit Junkie',
  hess: 'Rust-Era Senior Inspector',
  echo9: 'Dead-Protocol Automaton',
};

export function getRivalTitle(archetype: AiArchetype, lang: Lang): string {
  if (lang === 'en') return EN_RIVAL_TITLES[archetype];
  return RIVAL_PROFILES[archetype].title;
}

const EN_BOSSES: Record<BossId, { name: string; ruleTitle: string; ruleDesc: string; introQuote: string }> = {
  warden_kalk: {
    name: 'WARDEN KALK',
    ruleTitle: 'Permanent Valve Leak',
    ruleDesc: 'At the start of every player turn, the reactor bleeds +5% wild heat into the core.',
    introQuote: '“Second-floor coolant was confiscated. If you cannot handle the heat, turn to ash in the hallway.”',
  },
  blind_gauge: {
    name: 'THE BLIND GAUGE',
    ruleTitle: 'Dial Blackout',
    ruleDesc: 'Once real heat hits ≥60%, the main gauge goes BLACKOUT. Trust your Intel and your gut.',
    introQuote: '“I smashed the gauge glass myself. Now let us see who still remembers the pitch of live steam.”',
  },
  director_vane: {
    name: 'DIRECTOR VANE',
    ruleTitle: 'Liar’s Penalty',
    ruleDesc: 'All AIs start with +20% Grudge. Every bluff caught hits twice as hard.',
    introQuote: '“Safety budgets were cut this month. This table only needs one operator still breathing.”',
  },
  core_omega: {
    name: 'CORE OMEGA',
    ruleTitle: 'Critical Anomaly',
    ruleDesc: '+8% wild heat every player turn, gauge blackout at ≥65%, and all AIs start with +15% Grudge.',
    introQuote: '“CONTAINMENT PROTOCOL TERMINATED. THE COUNTDOWN NO LONGER REQUIRES HUMAN PERMISSION.”',
  },
};

export function getBossText(
  bossId: BossId,
  lang: Lang
): { name: string; ruleTitle: string; ruleDesc: string; introQuote: string } {
  if (lang === 'en') return EN_BOSSES[bossId];
  const base = BOSS_ANOMALIES[bossId];
  return {
    name: base.name,
    ruleTitle: base.ruleTitle,
    ruleDesc: base.ruleDesc,
    introQuote: base.introQuote,
  };
}

const EN_ENCOUNTERS: Record<
  string,
  {
    title: string;
    sectorTag: string;
    body: string;
    choices: Record<string, { label: string; hint: string }>;
  }
> = {
  decon_bay: {
    title: 'Decontamination Bay — Heal Floor',
    sectorTag: 'DECONTAMINATION BAY // SAFE ROOM',
    body: 'The lead bulkhead seals shut behind you. Tritium green lamps hum above a heavy-water bath and calibration bench. Catch your breath before the Boss Anomaly on the next floor.',
    choices: {
      decon_heal: {
        label: '[HEAL] Full Decontamination',
        hint: 'Restore +2 HP (if already full, gain +1 Max HP & +1 HP).',
      },
      decon_upgrade: {
        label: '[UPGRADE] Core Calibration',
        hint: 'Upgrade 1 random card in your master deck for free & +35 Credits.',
      },
      decon_purge: {
        label: '[PURGE] Scrub Radiation',
        hint: 'Remove 1 Curse card (or weak starter card) from your deck & +50 Credits.',
      },
    },
  },
  enc_leaking_locker: {
    title: "Welder's Locker",
    sectorTag: 'SECTOR B-2 // HOT STORAGE',
    body: 'A steel locker door hangs ajar, reeking of ozone and burnt coffee. Inside sits a sealed lead box ticking softly beside a ledger full of illegal schematics.',
    choices: {
      pry_box: {
        label: 'Pry open the lead box',
        hint: 'Gain +65 Credits & a random card, but risk picking up a Corroded Rod curse.',
      },
      take_manual: {
        label: 'Take the schematic ledger',
        hint: 'Upgrade 1 random card in your deck for free.',
      },
      engineer_bypass: {
        label: '[ENGINEER] Strip its core fuse',
        hint: 'Safe with zero curses: +1 random Relic or +90 Credits.',
      },
    },
  },
  enc_dying_technician: {
    title: 'Technician by the Steam Pipe',
    sectorTag: 'SECTOR C-1 // CONDENSER HALL',
    body: 'An operator slumps against a blistering pipe, clutching a cold blue vial. “Help me shut this valve... or just take the warehouse key before I forget my own name.”',
    choices: {
      give_meds: {
        label: 'Pay 35 Credits for first aid',
        hint: 'Restore +1 HP and purge 1 Curse from your deck if you have one.',
      },
      loot_key: {
        label: 'Snatch the warehouse key',
        hint: 'Gain +80 Credits, but all AIs start the next floor with higher Grudge.',
      },
      cultist_blessing: {
        label: '[CULTIST] Claim his final ash',
        hint: 'Max HP +1 or gain a free Meltdown Prayer card.',
      },
    },
  },
  enc_bribed_guard: {
    title: 'Booth 7 Guard',
    sectorTag: 'TRANSIT // CHECKPOINT',
    body: 'A masked guard taps a crowbar on the desk. “Your rad cert expired, pal. Wanna cross clean, cross pricey, or pretend we never met?”',
    choices: {
      pay_toll: {
        label: 'Pay 40 Credits bribe',
        hint: 'Slip through smoothly & remove 1 random junk card from your deck.',
      },
      bluff_badge: {
        label: 'Flash a forged badge',
        hint: 'Success: +55 Credits. Failure: -1 HP.',
      },
      conman_flip: {
        label: '[CONMAN] Sell his own badge back',
        hint: '100% guaranteed: +105 Credits & 1 Silver Tongue card.',
      },
    },
  },
  enc_black_terminal: {
    title: 'Offline Black Terminal',
    sectorTag: 'SECTOR D-4 // RELAY ROOM',
    body: 'A single CRT blinks emerald in the dark. It lists “REACTOR_LIMIT.LOG”, still locked behind two dead-man passwords.',
    choices: {
      force_dump: {
        label: 'Force-dump raw telemetry',
        hint: 'Gain a Deep Scan card, but inject 1 Static Leak curse into your deck.',
      },
      sell_coords: {
        label: 'Rip out the memory module',
        hint: 'Gain +70 Credits with zero risk.',
      },
      auditor_decrypt: {
        label: '[AUDITOR] Decrypt manually',
        hint: 'Clean with no curse: gain Audit Trail + Upgrade 1 random card.',
      },
    },
  },
  enc_isotope_smuggler: {
    title: 'Isotope Smuggler',
    sectorTag: 'PASSAGE 9 // DRAIN TUNNEL',
    body: 'Behind heavy plastic sheeting, twin yellow goggles flare. “Fresh off core number three. Got the nerve to touch it without gloves?”',
    choices: {
      buy_vial: {
        label: 'Trade 50 Credits for a dark relic',
        hint: 'Receive 1 random relic from the smuggler.',
      },
      steal_crate: {
        label: 'Grab a crate and sprint',
        hint: 'Gain Plant Isotope, but take -1 HP (cannot kill you at 1 HP).',
      },
      saboteur_trade: {
        label: '[SABOTEUR] Trade patrol schedules',
        hint: 'Free: gain Plant Isotope + 55 Credits.',
      },
    },
  },
  enc_cooling_bath: {
    title: 'Emergency Cooling Bath',
    sectorTag: 'SECTOR A-3 // DECON BASIN',
    body: 'Clear heavy water shimmers faint Cherenkov blue across the floor. One dip can break a radiation fever—or quench overheated metal.',
    choices: {
      soak_wound: {
        label: 'Rest and soak briefly',
        hint: 'Restore +1 full HP.',
      },
      quench_card: {
        label: 'Quench deck hardware',
        hint: 'Upgrade 1 random card & purge 1 Curse if present.',
      },
    },
  },
  enc_vending_shrine: {
    title: 'Broken Vending Machine',
    sectorTag: 'CENTRAL CORRIDOR // OLD CANTEEN',
    body: 'A rusted tin dispenser still hums. Labels are peeled raw: slot A holds gray paste, slot B hides something wrapped tight in lead foil.',
    choices: {
      kick_machine: {
        label: 'Kick the side glass',
        hint: 'Gain +50 Credits or 1 random Power card.',
      },
      insert_coin: {
        label: 'Feed 25 Credits into slot B',
        hint: 'Unwrap the foil: gain a rare card or Upgrade.',
      },
    },
  },
  enc_broken_intercom: {
    title: 'Whispering Intercom',
    sectorTag: 'BLOCK B // DEAD LINE',
    body: 'A receiver swings off the wall, hissing with heavy breathing and relay clicks. The voice claims it knows the next table’s secret.',
    choices: {
      listen_long: {
        label: 'Listen until the end',
        hint: 'Gain +0.5× starting mult next floor (via +40 Credits & an Intel card).',
      },
      cut_wire: {
        label: 'Rip out the copper cable',
        hint: 'Fence the copper: safe +60 Credits.',
      },
    },
  },
  enc_ash_altar: {
    title: 'Cherenkov Ash Altar',
    sectorTag: 'SUB-FLOOR 6 // DEAD TURBINE ROOM',
    body: 'Three emergency candles ring a hollowed uranium tube. Chalk scrawls across the concrete: “Spare a little blood, take whatever nerve remains.”',
    choices: {
      offer_blood: {
        label: 'Slice your palm (-1 HP)',
        hint: 'Gain 1 strong random Relic & +75 Credits (only safe if HP > 1).',
      },
      sweep_ash: {
        label: 'Sweep the ash and leave',
        hint: 'Take +35 Credits with zero risk.',
      },
    },
  },
  enc_calibration_bench: {
    title: 'Old Calibration Bench',
    sectorTag: 'SECTOR C-4 // PRECISION SHOP',
    body: 'An analog oscilloscope sits wired beside insulated drivers. You have five minutes before the next patrol sweeps past.',
    choices: {
      tune_deck: {
        label: 'Calibrate deck (Upgrade 1 card)',
        hint: 'Automatically pick 1 non-upgraded card to upgrade.',
      },
      scrap_parts: {
        label: 'Strip rare components',
        hint: 'Gain +65 Credits & purge 1 Curse if present.',
      },
    },
  },
  enc_sindikat_courier: {
    title: 'Faceless Courier',
    sectorTag: 'ELEVATOR SHAFT 2 // NEUTRAL ZONE',
    body: 'A steel-helmeted courier drops a brown envelope on the grate without a word. Stamped across the wax: “DUMP IT OR SELL IT.”',
    choices: {
      deliver_sealed: {
        label: 'Take and smuggle it',
        hint: 'Gain +90 Credits & 1 Static Leak curse injected into your deck.',
      },
      open_envelope: {
        label: 'Tear the seal right here',
        hint: 'Gain 1 random Sabotage/Intel card with no curse.',
      },
    },
  },
  enc_dead_shift_log: {
    title: 'Last Shift Logbook',
    sectorTag: 'OLD CONTROL ROOM // SITE 0',
    body: 'A soot-stained folder stamped “DO NOT TRUST 90%”. Tucked between the pages are canteen vouchers and a heavy steel keycard.',
    choices: {
      use_keycard: {
        label: 'Swipe keycard on emergency locker',
        hint: 'Restore +1 HP & collect +30 Credits.',
      },
      study_notes: {
        label: 'Study the incident log',
        hint: 'Gain Zero Calibrate & Upgrade 1 random card.',
      },
    },
  },
};

export function getEncounterText(enc: EncounterDef, lang: Lang): EncounterDef {
  if (lang !== 'en') return enc;
  const en = EN_ENCOUNTERS[enc.id];
  if (!en) return enc;
  return {
    ...enc,
    title: en.title,
    sectorTag: en.sectorTag,
    body: en.body,
    choices: enc.choices.map((c) => {
      const tr = en.choices[c.id];
      return tr ? { ...c, label: tr.label, hint: tr.hint } : c;
    }),
  };
}

/**
 * Translates common dynamic Indonesian log/speech/outcome strings into gritty English
 * when the user is viewing in EN mode (including mid-run language switches).
 */
export function translateDynamicText(text: string, lang: Lang): string {
  if (lang !== 'en' || !text) return text;
  let out = text;

  const exactPairs: Array<[string, string]> = [
    ['"Reaktor masih aman kok!"', '"Reactor is totally safe!"'],
    ['"Awas, dikit lagi meledak!"', '"Watch out, it\'s about to blow!"'],
    ['"Sindikat pasti lagi nipu nih!"', '"Syndicate is definitely cheating!"'],
    ['bilang aman padahal panas', 'claimed safe while running hot'],
    ['nakut-nakutin palsu', 'fake panic call'],
    ['nuduh ngasal', 'reckless accusation'],
    ['Gas terus, siapa takut meledak duluan?', 'Push it hard—who’s scared of blowing up first?'],
    ['Meteran masih dingin tuh, tambahin dikit lah!', 'Gauge is still cold, crank it up a notch!'],
    ['Gue pasang taruhan lo yang hangus lantai ini.', 'My money says you fry on this floor.'],
    ['Probabilitas meltdown saat ini masih terkendali.', 'Current meltdown probability remains within tolerance.'],
    ['Jangan panik, angka tidak pernah berbohong. Kecuali kamu.', 'Stay calm. Numbers never lie. Unlike you.'],
    ['Saya mencatat setiap kartu yang kamu buang.', 'I am logging every card you discard.'],
    ['Gue nggak percaya satu kata pun dari mulut lo.', 'I don’t trust a single word out of your mouth.'],
    ['Semua orang di meja ini punya niat busuk.', 'Everyone at this table is playing dirty.'],
    ['Sekali lo nipu gue, gue tandain sampai lantai akhir.', 'Screw me once and I mark you till the final floor.'],
    ['Bunyi relai di bawah meja kedengaran gugup malam ini.', 'The relays under the table sound nervous tonight.'],
    ['Jangan berkedip, kartu di tanganmu bisa pindah kapan saja.', 'Don’t blink—cards in your hand can vanish any second.'],
    ['Shift malam selalu milik orang yang paling tenang.', 'Night shift always belongs to the coldest nerve.'],
    ['Batang kendalinya bengkok, tapi masih bisa bikin lo gosong.', 'Control rod’s bent, still enough to roast you crisp.'],
    ['Gue nggak main cantik. Panas tinggi itu musik buat gue.', 'I don’t play clean. Redline heat is music to me.'],
    ['Siap-siap bau daging panggang di sektor ini.', 'Get ready for the smell of burnt meat in this sector.'],
    ['Utangmu di lantai bawah belum lunas, operator.', 'Your debt from downstairs isn’t settled yet, operator.'],
    ['Kreditmu boleh tebal, tapi nyawamu cuma selembar kertas.', 'Fat wallet, paper-thin life.'],
    ['Senyum dulu sebelum jarumnya nyentuh garis merah.', 'Smile before the needle kisses the redline.'],
    ['Dengerin suara sekeringnya... hampir nyanyi tuh!', 'Hear that fuse? Almost ready to sing!'],
    ['Arus pendek dikit nggak bakal bunuh kita. Paling cuma nyetrum.', 'A little short circuit won’t kill us. Probably.'],
    ['Ayo bikin reaktor ini berkedip kayak lampu disko!', 'Let’s make this reactor strobe like a dead disco!'],
    ['Tiga kali meltdown, dan gue masih duduk di kursi ini.', 'Three meltdowns and I’m still sitting in this chair.'],
    ['Trik murahan anak baru nggak bakal mempan di depan gue.', 'Rookie tricks don’t survive ten seconds across from me.'],
    ['Tunjukkan nyalimu atau keluar dari ruang kontrol.', 'Show your nerve or get out of my control room.'],
    ['UNIT PENGAWAS AKTIF. POLA DETAK JANTUNG TERDETEKSI.', 'OVERWATCH UNIT ACTIVE. HEARTBEAT PATTERN DETECTED.'],
    ['REKAMAN KORBAN TERAKHIR: "TOLONG DINGINKAN INTI."', 'LAST VICTIM RECORDING: "PLEASE COOL THE CORE."'],
    ['PROTOKOL MEJA: TIDAK ADA KEBOHONGAN YANG TIDAK TERCATAT.', 'TABLE PROTOCOL: NO LIE GOES UNRECORDED.'],
    ['Ck, perisai anti-gertak?! Nyebelin banget!', 'Tch, anti-bluff shield?! Annoying!'],
    ['Eh... beneran ternyata? Sori, gue terlalu parno.', 'Wait... you were serious? My bad, got paranoid.'],
    ['Oke deh, kalau lo bilang aman, gue ikut.', 'Alright, if you say it’s safe, I’m in.'],
    ['Serius nih? Oke, gue main aman dulu.', 'Seriously? Fine, I’ll play it safe.'],
    ['Santai aja bos, jarumnya masih jauh!', 'Relax boss, needle’s still way off!'],
    ['Menurut hitunganku, reaktor masih sangat stabil.', 'By my math, the reactor is still steady.'],
    ['Awas! Ini udah di ujung tanduk, jangan nekat!', 'Careful! We’re on the razor edge, don’t push it!'],
    ['Hati-hati, suhu inti mulai tidak wajar!', 'Watch it—core temperature is drifting ugly!'],
    ['Lo dari tadi nyimpen kartu sabotase ya? Ngaku!', 'Been hiding a sabotage card this whole time? Confess!'],
    ['GASPOL! Biar sekalian terang benderang ini reaktor!', 'FULL THROTTLE! Let this reactor light up like daylight!'],
    ['Meningkatkan tekanan secara agresif.', 'Raising core pressure aggressively.'],
    ['Buang uap dulu, belum saatnya gue hangus.', 'Venting steam—not my turn to fry yet.'],
    ['Putar balik arahnya! Biar orang sebelah yang pusing.', 'Flip the flow! Let the next seat sweat.'],
    ['Cek kabel inti sebentar... hmm, menarik.', 'Checking the core wiring... interesting.'],
    ['Pinjam tangan lo sebentar, jangan pelit!', 'Borrowing your hand for a second—don’t be stingy!'],
    ['Meteran mati gelap, tapi telinga gue masih denger suara turbin!', 'Gauge is blacked out, but I can still hear the turbine!'],
    ['Katup pendingin disunat setengah, jangan buang napas sia-sia!', 'Coolant valves are cut in half—don’t waste a turn!'],
    // Callouts
    ['Aman apaan?! Bau kabel kebakar udah nyengat gini!', 'Safe my ass! Burnt cable smell is choking the room!'],
    ['Ngaku aman biar gue yang narik pelatuknya ya? Nice try!', 'Calling it safe so I pull the trigger? Nice try!'],
    ['Klaim "aman" kamu bertentangan dengan laju kenaikan panas saat ini.', 'Your "safe" claim contradicts the current heat curve.'],
    ['Kalkulasi saya bilang kamu sedang memancing saya ke zona ledak.', 'My math says you’re baiting me into the blast zone.'],
    ['Aman matamu! Lo pikir gue buta lihat jarum meteran?!', 'Safe?! You think I’m blind to that needle?!'],
    ['Setiap kali ada yang bilang aman, pasti ada yang mau mati!', 'Every time someone says it’s safe, somebody dies!'],
    ['Relai bawah meja udah berderak. Jangan bilang aman di depan gue.', 'Under-table relays are rattling. Don’t call it safe to my face.'],
    ['Suaramu terlalu tenang buat suhu setinggi ini.', 'Your voice is way too calm for heat this ugly.'],
    ['Besi konsol aja udah panas gini, masih berani bilang aman?!', 'The console steel is scorching and you still call it safe?!'],
    ['Jangan bohongin tukang las soal suhu tungku!', 'Don’t lie to a welder about furnace heat!'],
    ['Klaim amanmu nggak laku di pasar gelap, operator.', 'Your "safe" pitch doesn’t sell on the black market, operator.'],
    ['Kamu mau jual mimpi ke siapa? Jarumnya udah merangkak naik.', 'Who are you selling dreams to? The needle’s climbing.'],
    ['Sekering udah menjerit! Aman dari mananya?!', 'Fuses are screaming! Safe from what?!'],
    ['Kalau ini aman, kenapa rambutku berdiri semua?!', 'If this is safe, why is my hair standing on end?!'],
    ['Puluhan tahun di reaktor, gue tahu persis bau kebohongan sebelum ledakan.', 'Decades on the core—I know the smell of a lie before the boom.'],
    ['Jangan anggap gue bodoh dengan trik "aman" murahan itu.', 'Don’t insult me with that cheap "safe" routine.'],
    ['DETEKSI SUHU TIDAK COCOK DENGAN KLAIM "AMAN". KEBOHONGAN TERKONFIRMASI.', 'THERMAL SIGNATURE CONFLICTS WITH "SAFE" CLAIM. LIE CONFIRMED.'],
    ['ANALISIS NADA SUARA: PANIK TERSEMBUNYI. KLAIM DITOLAK.', 'VOCAL ANALYSIS: CONCEALED PANIC. CLAIM REJECTED.'],
    ['Kritis apanya, ini masih anget kuku! Jangan lebay deh.', 'Critical? Barely lukewarm! Quit exaggerating.'],
    ['Gertak sambal! Reaktor masih jauh dari ambang batas!', 'Empty bluff! The core is nowhere near limit!'],
    ['Sensor saya belum menunjukkan anomali kritis. Kamu menggertak.', 'Sensors show no critical anomaly. You’re bluffing.'],
    ['Margin termal masih cukup lebar. Gertakan ditolak.', 'Thermal margin remains wide. Bluff rejected.'],
    ['Lo cuma nakut-nakutin biar gue buang Coolant! Nggak mempan!', 'Trying to scare me into dumping Coolant? Won’t work!'],
    ['Berhenti nge-gaslight meja ini, gue catat nama lo!', 'Quit gaslighting this table—your name’s going in my book!'],
    ['Lampu merahmu palsu. Aku hafal ritme turbin lantai ini.', 'Your red alert is fake. I know this floor’s turbine rhythm.'],
    ['Gertakan bagus, tapi salah target.', 'Nice bluff. Wrong target.'],
    ['Segitu doang dibilang kritis? Lemah banget!', 'You call that critical? Pathetic!'],
    ['Gue biasa kerja di suhu dua kali lipat dari ini!', 'I’ve worked in double this heat!'],
    ['Kamu menaikkan harga panik tanpa barang bukti. Ditolak.', 'You’re inflating panic with no collateral. Denied.'],
    ['Jangan coba manipulasi pasar meja ini pakai kepanikan palsu.', 'Don’t manipulate this table with fake panic.'],
    ['Belum ada percikan api kok udah teriak kritis?!', 'No sparks yet and you’re already screaming critical?!'],
    ['Ah, ini belum seru! Jangan sok panik deh!', 'It’s not even fun yet! Stop faking panic!'],
    ['Kalau ini kritis, gue udah pensiun dari dulu. Berhenti menggertak.', 'If this were critical I’d have retired years ago. Quit bluffing.'],
    ['Tanganmu nggak gemetar. Berarti kamu bohong.', 'Your hands aren’t shaking. That means you’re lying.'],
    ['PARAMETER INTI NORMAL. PERNYATAAN "KRITIS" DIKLASIFIKASIKAN SEBAGAI GERTAKAN.', 'CORE PARAMETERS NORMAL. "CRITICAL" STATEMENT CLASSIFIED AS BLUFF.'],
    ['ERROR LOGIKA: INTI STABIL. OPERATOR SEDANG MEMANIPULASI.', 'LOGIC ERROR: CORE STABLE. OPERATOR ATTEMPTING MANIPULATION.'],
    ['Nuduh sembarangan tanpa bukti? Muka lo yang paling mencurigakan di sini!', 'Throwing blind accusations? You look the guiltiest here!'],
    ['Tuduhan tanpa korelasi data. Kredibilitasmu turun.', 'Accusation lacks data correlation. Credibility reduced.'],
    ['Lo yang pengkhianatnya! Jangan balik nuduh meja ini!', 'You’re the traitor! Stop pointing fingers at us!'],
    ['Tunjuk jari ke orang lain? Trik lama di ruang gelap.', 'Pointing fingers? Old trick in a dark room.'],
    ['Berani nuduh tanpa bukti, siap tanggung akibatnya!', 'Throw dirt without proof and eat the fallout!'],
    ['Fitnah tanpa modal itu investasi paling bodoh.', 'Slander with no leverage is the dumbest investment.'],
    ['Salah alamat! Yang konslet itu otakmu, bukan kabel gue!', 'Wrong address! It’s your brain shorting, not my wiring!'],
    ['Jaga mulutmu. Menuduh tanpa dasar cuma bikin kamu jadi target.', 'Watch your mouth. Blind accusations paint a target on you.'],
    ['TUDUHAN TIDAK VALID. PENALTY KREDIBILITAS DITERAPKAN.', 'INVALID ACCUSATION. CREDIBILITY PENALTY APPLIED.'],
    // Encounter titles & outcomes
    ['Ruang Dekontaminasi — Lantai Heal', 'Decontamination Bay — Heal Floor'],
    ['Loker Tukang Las', "Welder's Locker"],
    ['Teknisi di Pipa Uap', 'Technician by the Steam Pipe'],
    ['Penjaga Loket 7', 'Booth 7 Guard'],
    ['Terminal Hitam Offline', 'Offline Black Terminal'],
    ['Penyelundup Isotop', 'Isotope Smuggler'],
    ['Bak Pendingin Darurat', 'Emergency Cooling Bath'],
    ['Mesin Jual Rusak', 'Broken Vending Machine'],
    ['Interkom Berbisik', 'Whispering Intercom'],
    ['Altar Abu Cerenkov', 'Cherenkov Ash Altar'],
    ['Meja Kalibrasi Tua', 'Old Calibration Bench'],
    ['Kurir Tanpa Wajah', 'Faceless Courier'],
    ['Jurnal Shift Terakhir', 'Last Shift Logbook'],
    ['Tidak Ada Kejadian', 'No Encounter'],
    ['Tidak ada encounter aktif saat ini.', 'No active encounter right now.'],
    ['Air berat membilas radiasi dari tubuhmu. Luka bakar mereda.', 'Heavy water washes the radiation off your skin. The burns subside.'],
    ['Kondisi tubuhmu sudah prima; dekontaminasi memperkuat ketahanan inti (+1 Max HP).', 'You are already at peak condition; decontamination fortifies your core (+1 Max HP).'],
    ['Kamu mengkalibrasi ulang komponen dek di meja steril.', 'You recalibrate your deck components on the sterile bench.'],
    ['Limbah radioaktif dibuang ke bak penampungan.', 'Radioactive waste is dumped into the containment basin.'],
    ['Kotak timbal terbuka paksa dengan bunyi retak keras.', 'The lead box cracks open under the prybar.'],
    ['Skema ilegal di buku catatan langsung kamu terapkan ke dek.', 'You wire the illegal schematics from the ledger straight into your deck.'],
    ['Dengan keahlian Insinyur, kamu melucuti sekering tanpa memicu radiasi.', 'Using Engineer know-how, you strip the fuse without leaking a single rad.'],
    ['Teknisi itu mengangguk lemah dan menyuntikkan penawar radiasi kepadamu.', 'The technician nods weakly and injects you with anti-rad serum.'],
    ['Kreditmu kurang, tapi kamu tetap membantunya menutup katup.', 'You are short on Credits, yet you still help him seal the valve.'],
    ['Kamu merebut kunci gudang. Kabar pengkhianatanmu cepat menyebar.', 'You snatch the warehouse key. Word of your betrayal spreads fast.'],
    ['Abu Cerenkov membakar telapak tanganmu dengan kekuatan baru.', 'Cherenkov ash sears your palm with newfound power.'],
    ['Penjaga menyingkirkan palang besi tanpa banyak tanya.', 'The guard lifts the iron bar without asking questions.'],
    ['Penjaga menelan mentah-mentah gertakanmu dan memberi uang tutup mulut.', 'The guard swallows your bluff whole and pays hush money.'],
    ['Lencana palsumu ketahuan! Pukulan linggis mendarat di bahumu.', 'Your forged badge gets spotted! A crowbar slams into your shoulder.'],
    ['Dalam lima menit, penjaga itu malah membeli lencanamu sendiri.', 'Within five minutes, the guard ends up buying his own badge back.'],
    ['Data mentah terunduh, tapi lonjakan statis merusak konsol dekmu.', 'Raw telemetry downloads, but a static surge corrupts your deck console.'],
    ['Modul memori dicabut rapi untuk dijual di Pasar Gelap.', 'You rip out the memory module cleanly for the Black Market.'],
    ['Enkripsi Direksi jebol dalam hitungan detik di tangan Auditor.', 'Directorate encryption cracks in seconds under an Auditor’s hands.'],
    ['Penyelundup menyerahkan relik terbungkus kain timbal.', 'The smuggler hands over a relic wrapped in lead cloth.'],
    ['Kreditmu tidak cukup, tapi dia memberimu komisi kecil.', 'Not enough Credits, but he tosses you a small finder’s fee.'],
    ['Kamu menyambar peti kecil sambil menahan sengatan radiasi.', 'You grab the crate and sprint through the biting radiation.'],
    ['Jadwal patroli ditukar dengan amunisi sabotase segar.', 'Patrol schedules traded for fresh sabotage hardware.'],
    ['Air berat dingin meredakan demam radiasi di nadimu.', 'Cold heavy water cools the radiation fever in your veins.'],
    ['Komponen dekmu dicelup dan ditempa ulang di kolam dingin.', 'Your deck hardware is quenched and reforged in the cold basin.'],
    ['Kaca samping pecah, menjatuhkan barang selundupan dari rak atas.', 'The side glass shatters, dropping contraband from the top rack.'],
    ['Bungkusan kertas timah berisi suku cadang kelas atas.', 'The lead-foil parcel holds high-grade reactor parts.'],
    ['Bisikan di interkom membocorkan kelemahan konsol meja berikutnya.', 'Whispers on the intercom leak the next table’s console weakness.'],
    ['Kabel tembaga tebal langsung masuk tas rampasanmu.', 'Thick copper cabling goes straight into your loot bag.'],
    ['Tetesan darah di atas abu Cerenkov dibayar kontan oleh altar.', 'Drops of blood on Cherenkov ash are paid in full by the altar.'],
    ['Kamu menyapu sisa abu dan mengambil keping kredit di bawahnya.', 'You sweep the ash aside and pocket the credit chips beneath.'],
    ['Osiloskop menyelaraskan ulang sirkuit dekmu.', 'The oscilloscope realigns your deck circuits.'],
    ['Komponen langka berhasil dipreteli sebelum patroli tiba.', 'Rare components stripped cleanly before the patrol arrives.'],
    ['Amplop cokelat itu bergetar statis di saku jaketmu.', 'The brown envelope hums with static inside your jacket pocket.'],
    ['Di dalam amplop terselip kartu akses konsol Sindikat.', 'Tucked inside the envelope is a Syndicate console access card.'],
    ['Lemari darurat berisi perban steril dan koin kantin.', 'The emergency locker holds sterile bandages and canteen tokens.'],
    ['Catatan insiden memberimu trik kalibrasi anti-anomali.', 'The incident log teaches you an anti-anomaly calibration trick.'],
    ['Kamu melanjutkan perjalanan menyusuri koridor.', 'You press onward down the corridor.'],
    ['Semua kartu sudah upgrade', 'All cards already upgraded'],
    ['Grudge AI Lantai Berikut +12%', 'Next Floor AI Grudge +12%'],
    ['+0.5× Mult Lantai Berikut', '+0.5× Next Floor Mult'],
    ['(bantuan darurat)', '(emergency aid)'],
    ['(komisi info)', '(intel commission)'],
  ];

  for (const [idStr, enStr] of exactPairs) {
    if (out.includes(idStr)) {
      out = out.split(idStr).join(enStr);
    }
  }

  // Regex replacements for dynamic templates
  const regexPairs: Array<[RegExp, string]> = [
    [/^Kamu melempar gertakan: /, 'You threw a bluff: '],
    [/^Counter-Gaslight memblokir tuduhan (.+)!$/, 'Counter-Gaslight blocked $1\'s callout!'],
    [/ membongkar kebohonganmu: /, ' exposed your lie: '],
    [/ salah tuduh! Kredibilitasnya turun\.$/, ' called wrong! Credibility dropped.'],
    [/^Lidah Beracun! Gertakan lolos /, 'Venomous Tongue! Bluff landed '],
    [/^Penguat Dendam aktif! Bluff lolos /, 'Grudge Amp active! Bluff landed '],
    [/^Cincin Sindikat meredam kecurigaan: Grudge semua AI turun -8%\.$/, 'Syndicate Ring cooled suspicion: all AI Grudge -8%.'],
    [/^Kotak Hitam aktif! Menangkap kebohongan AI membuka ambang ±6% & \+0\.9× mult\.$/, 'Black Box active! Caught AI lie: threshold ±6% & +0.9× mult.'],
    [/^Kotak Hitam aktif! Tuduhan tepat membuka ambang ±6% & \+0\.9× mult\.$/, 'Black Box active! Accurate callout: threshold ±6% & +0.9× mult.'],
    [/Sialan, konsol gue berdetak \((\d+) Isotop\)! Siapa yang nanam ini\?!/, 'Damn it, my console’s ticking ($1 Isotope)! Who rigged this?!'],
    [/PERINGATAN: (\d+) ISOTOP ASING TERDETEKSI DI KONSOL\./, 'WARNING: $1 FOREIGN ISOTOPE(S) DETECTED ON CONSOLE.'],
    [/Gue masih inget kelakuan lo di Lantai (\d+) \(([^)]+)\)\. Rasain nih!/, 'Still remember Floor $1 ($2). Eat this!'],
    [/Menyesuaikan strategi berdasarkan insiden Lantai (\d+)\./, 'Adjusting strategy based on Floor $1 incident.'],
    [/Masih inget Lantai (\d+)\? Sekarang giliran lo yang keringetan!/, 'Remember Floor $1? Your turn to sweat!'],
    [/Wkwk ketauan! Dari Lantai (\d+) \(([^)]+)\) gaya ngibul lo masih sama aja!/, 'Hah, busted! Same lazy bluff from Floor $1 ($2)!'],
    [/Data Lantai (\d+) mencatat kamu bohong \(([^)]+)\)\. Probabilitas kamu jujur: 4%\./, 'Floor $1 logs record your lie ($2). Honesty probability: 4%.'],
    [/Jangan bacot! Di Lantai (\d+) lo udah nipu soal "([^"]+)"\. Sekarang ngibul lagi\?!/, 'Shut it! You lied on Floor $1 about "$2". Lying again?!'],
    [/Rekaman switchboard Lantai (\d+) nyimpen suara lo \(([^)]+)\)\. Ketangkep lagi\./, 'Floor $1 switchboard saved your voice ($2). Caught again.'],
    [/Di Lantai (\d+) lo main kotor \(([^)]+)\)\. Kali ini kupatahkan jarimu!/, 'You fought dirty on Floor $1 ($2). Breaking your fingers this time!'],
    [/Catatan utang Lantai (\d+): "([^"]+)"\. Bunganya kubayar sekarang!/, 'Debt ledger Floor $1: "$2". Collecting interest now!'],
    [/Bzzzt! Sensor masih inget bohongmu di Lantai (\d+) \(([^)]+)\)\!/, 'Bzzzt! Sensors still remember your Floor $1 lie ($2)!'],
    [/Trik Lantai (\d+) \(([^)]+)\) nggak bakal lolos dua kali di depan mata gue\./, 'That Floor $1 stunt ($2) won’t slip past me twice.'],
    [/ARSIP LANTAI (\d+): ANOMALI KEBOHONGAN \[([^\]]+)\]\. SANKSI DIJALANKAN\./, 'FLOOR $1 ARCHIVE: LIE ANOMALY [$2]. SANCTION EXECUTED.'],
    // Autopsy & Encounter effects
    [/Hangus di Lantai (\d+) pada panas (\d+)% \(ambang (\d+)%\)\./, 'Fried on Floor $1 at $2% heat (threshold $3%).'],
    [/Hapus Kutukan: /g, 'Purged Curse: '],
    [/Hapus Kartu: /g, 'Removed Card: '],
    [/\+Kartu Langka: /g, '+Rare Card: '],
    [/\+Kartu: /g, '+Card: '],
    [/\+Kutukan: /g, '+Curse: '],
    [/\+Relik: /g, '+Relic: '],
    // Event Log templates
    [/^☢️ (\d+) Isotop Tanam meledak di konsol (.+)! \(\+(\d+)% panas\)$/, '☢️ $1 Planted Isotope(s) detonated on $2\'s console! (+$3% heat)'],
    [/^Pengumpul Abu aktif! \(\+1\.2× Mult, \+35 Credits\)\.$/, 'Ash Collector triggered! (+1.2× Mult, +35 Credits).'],
    [/^Anomali Director Vane: \+6% panas ambient menyusup ke inti!$/, 'Director Vane Anomaly: +6% ambient heat leaks into the core!'],
    [/^Kabel diintip! Ambang batas menyempit ke (\d+)%–(\d+)%\.$/, 'Wire peeked! Threshold narrowed to $1%–$2%.'],
    [/^Pindai Dalam! Ambang terkunci di (\d+)%–(\d+)%\.$/, 'Deep Scan! Threshold locked at $1%–$2%.'],
    [/^(.+) membalik arah putaran meja!$/, '$1 reversed table flow!'],
    [/^(.+) menanam (\d+) Isotop ke konsol (.+)!$/, '$1 planted $2 Isotope(s) on $3\'s console!'],
    [/^(.+) memutar Katup Palsu & menanam Isotop!$/, '$1 rigged a valve & planted an Isotope!'],
    [/^(.+) menangkis Siphon Cell dari (.+)!$/, '$1 deflected Siphon Cell from $2!'],
    [/^(.+) menangkis Scramble Hand dari (.+)!$/, '$1 deflected Scramble Hand from $2!'],
    [/^(.+) memainkan (.+) \(([-+]?\d+)% panas\)\.$/, '$1 played $2 ($3% heat).'],
    [/^MELTDOWN! Reaktor meledak di (\d+)% \(ambang (\d+)%\)! (.+) kena 1 damage!$/, 'MELTDOWN! Reactor blew at $1% (threshold $2%)! $3 took 1 damage!'],
    [/^Apron Timbal menahan ledakan! Kamu selamat dengan sisa 1 HP\.$/, 'Lead Apron absorbed the blast! You survive at 1 HP.'],
    [/^Misa Cerenkov menyelamatkanmu dari maut! Sisa 1 HP \(1× per run\)\.$/, 'Cherenkov Mass saved you from death! 1 HP left (1× per run).'],
    [/^Lencana Martir aktif! \(\+1\.5× Mult, \+60 Credits\)\.$/, 'Martyr Badge triggered! (+1.5× Mult, +60 Credits).'],
    [/^Lantai (\d+) bersih! Kamu menaklukkan seluruh Sindikat Liar's Reactor!$/, 'Floor $1 cleared! You conquered the entire Liar\'s Reactor Syndicate!'],
    [/^Boss Lantai (\d+) tumbang! Pilih 1 Relic Sindikat \(\+(\d+) Credits\)\.$/, 'Floor $1 Boss defeated! Pick 1 Syndicate Relic (+$2 Credits).'],
    [/^Lantai (\d+) bersih \(\+(\d+) Credits\)! Memasuki lorong antar-sektor\.$/, 'Floor $1 cleared (+$2 Credits)! Entering inter-sector corridor.'],
    [/^Membeli kartu (.+) \(-\d+ Credits\)\.$/, 'Bought card $1.'],
    [/^Membeli relik (.+) \(-\d+ Credits\)\.$/, 'Bought relic $1.'],
    [/^Upgrade (.+) \(-\d+ Credits\)\.$/, 'Upgraded $1.'],
    [/^Membakar kartu (.+) \(-\d+ Credits\)\.$/, 'Incinerated card $1.'],
    [/^Pulih \+1 HP di Pasar Gelap \(-\d+ Credits\)\.$/, 'Healed +1 HP at Black Market.'],
    [/^Memasuki Lantai (\d+): DECONTAMINATION BAY \(Lantai Heal\)!$/, 'Entering Floor $1: DECONTAMINATION BAY (Heal Floor)!'],
    [/Lantai (\d+)/g, 'Floor $1'],
    [/Sektor (\d+)/g, 'Sector $1'],
    [/\bSEKTOR\b/g, 'SECTOR'],
    [/\bMENANG\b/g, 'VICTORY'],
    [/\bKALAH\b/g, 'DEFEAT'],
    [/\bKutukan\b/g, 'Curse'],
    [/\bDendam\b/g, 'Grudge'],
    [/\bPerisai\b/g, 'Guard'],
    [/\bAmbigu\b/g, 'Unknown'],
    [/\bMeledak\b/gi, 'Detonated'],
    [/\bHangus\b/gi, 'Fried'],
  ];

  for (const [pattern, replacement] of regexPairs) {
    out = out.replace(pattern, replacement);
  }

  return out;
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
