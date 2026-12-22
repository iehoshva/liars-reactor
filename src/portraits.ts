import type { AiArchetype, TellState } from './types';

function tellColor(tell: TellState): string {
  switch (tell) {
    case 'calm':
      return '#39ff14';
    case 'nervous':
      return '#ffb000';
    case 'bluffing':
      return '#d4ff00';
    case 'furious':
      return '#ff2a2a';
    case 'smirking':
      return '#7dff4f';
    case 'fried':
      return '#ff2a2a';
  }
}

function grudgeTier(grudge: number): 'low' | 'mid' | 'high' | 'max' {
  if (grudge >= 85) return 'max';
  if (grudge >= 65) return 'high';
  if (grudge >= 30) return 'mid';
  return 'low';
}

function renderVexMask(tell: TellState, accent: string, grudge: number): string {
  const browTilt =
    tell === 'furious' ? 6 : tell === 'nervous' ? -4 : tell === 'smirking' ? 3 : tell === 'bluffing' ? 2 : 0;
  const eyeHeight = tell === 'bluffing' || tell === 'smirking' ? 4 : tell === 'nervous' ? 8 : 6;
  const pupilShiftX = tell === 'nervous' ? 3 : tell === 'bluffing' ? -2 : 0;

  const eyes =
    tell === 'fried'
      ? `
        <path d="M27 42 L41 52 M41 42 L27 52" stroke="#ff2a2a" stroke-width="3" stroke-linecap="square"/>
        <path d="M59 42 L73 52 M73 42 L59 52" stroke="#ff2a2a" stroke-width="3" stroke-linecap="square"/>
      `
      : `
        <polygon points="24,${45 - browTilt * 0.4} 45,${47 + browTilt * 0.5} 42,${47 + eyeHeight} 26,${45 + eyeHeight - 1}" fill="${accent}" class="p-eye"/>
        <polygon points="76,${45 - browTilt * 0.4} 55,${47 + browTilt * 0.5} 58,${47 + eyeHeight} 74,${45 + eyeHeight - 1}" fill="${accent}" class="p-eye"/>
        <rect x="${33 + pupilShiftX}" y="46" width="3" height="3" fill="#090c09"/>
        <rect x="${64 + pupilShiftX}" y="46" width="3" height="3" fill="#090c09"/>
      `;

  const mouth =
    tell === 'smirking'
      ? `<path d="M36 71 L52 70 L66 64" stroke="${accent}" stroke-width="2.4" fill="none"/>`
      : tell === 'furious'
        ? `<path d="M34 73 L41 66 L48 73 L55 66 L62 73 L68 67" stroke="${accent}" stroke-width="2.4" fill="none"/>`
        : `<path d="M36 70 L64 70" stroke="${accent}" stroke-width="2" fill="none" stroke-dasharray="${tell === 'nervous' ? '4 3' : 'none'}"/>`;

  const cracks =
    grudge >= 50
      ? `<path d="M22 24 L31 37 L27 44 M78 28 L69 39" stroke="#ff2a2a" stroke-width="1.4" opacity="${grudge >= 80 ? 0.95 : 0.55}" fill="none"/>`
      : '';

  return `
    <!-- Antenna blades -->
    <polygon points="18,34 10,12 24,26" fill="#232924" stroke="#4a584d" stroke-width="1.4"/>
    <polygon points="82,34 90,12 76,26" fill="#232924" stroke="#4a584d" stroke-width="1.4"/>
    <!-- Angular helmet chassis -->
    <polygon points="50,10 80,24 85,54 70,84 50,91 30,84 15,54 20,24" fill="#181e1a" stroke="#536457" stroke-width="2"/>
    <polygon points="50,16 74,28 77,50 50,42 23,50 26,28" fill="#222a24"/>
    <!-- Sharp visor recess -->
    <polygon points="19,40 50,46 81,40 76,56 50,60 24,56" fill="#090d0a" stroke="${accent}" stroke-width="1.2" opacity="0.95"/>
    ${eyes}
    <!-- Aggressive jaw vents -->
    <polygon points="30,62 70,62 64,81 50,86 36,81" fill="#111612" stroke="#3f4f42" stroke-width="1.5"/>
    ${mouth}
    ${cracks}
  `;
}

function renderKoraMask(tell: TellState, accent: string, grudge: number): string {
  const aperture = tell === 'nervous' ? 11 : tell === 'furious' ? 5 : tell === 'bluffing' ? 6 : 8;
  const shiftX = tell === 'nervous' ? -2 : tell === 'smirking' ? 2 : 0;

  const lens =
    tell === 'fried'
      ? `
        <circle cx="50" cy="46" r="15" fill="#0b0e0b" stroke="#ff2a2a" stroke-width="2"/>
        <path d="M40 36 L60 56 M60 36 L40 56" stroke="#ff2a2a" stroke-width="2.8"/>
      `
      : `
        <circle cx="50" cy="46" r="16" fill="#070a08" stroke="#536558" stroke-width="2"/>
        <circle cx="50" cy="46" r="11" fill="none" stroke="${accent}" stroke-width="1.6" stroke-dasharray="${tell === 'bluffing' ? '6 3' : 'none'}" class="p-eye"/>
        <circle cx="${50 + shiftX}" cy="46" r="${aperture * 0.62}" fill="${accent}" class="p-eye"/>
        <circle cx="${50 + shiftX - 2}" cy="44" r="1.8" fill="#effff0"/>
      `;

  const sideBars =
    tell === 'furious'
      ? '#ff2a2a'
      : grudge >= 65
        ? '#ffb000'
        : accent;

  const cracks =
    grudge >= 45
      ? `<path d="M50 18 L46 31 M58 61 L64 76" stroke="#ff2a2a" stroke-width="1.3" opacity="${grudge >= 80 ? 0.9 : 0.5}" fill="none"/>`
      : '';

  return `
    <!-- Symmetrical brutalist cowl -->
    <rect x="20" y="14" width="60" height="72" rx="14" fill="#171d1a" stroke="#54665b" stroke-width="2"/>
    <rect x="26" y="20" width="48" height="60" rx="8" fill="#1f2723"/>
    <!-- Top sensor bar -->
    <rect x="33" y="24" width="34" height="4" fill="#090c0a"/>
    <rect x="${tell === 'nervous' ? 34 : 44}" y="24.5" width="12" height="3" fill="${accent}" class="p-led"/>
    <!-- Side cheek slits -->
    <rect x="22" y="42" width="6" height="18" fill="#0a0e0b"/>
    <rect x="72" y="42" width="6" height="18" fill="#0a0e0b"/>
    <rect x="23.5" y="46" width="3" height="10" fill="${sideBars}" opacity="0.8"/>
    <rect x="73.5" y="46" width="3" height="10" fill="${sideBars}" opacity="0.8"/>
    <!-- Central cold optical lens -->
    ${lens}
    <!-- Geometric speaker grille -->
    <g stroke="${tell === 'smirking' ? accent : '#4b5c51'}" stroke-width="1.8">
      <line x1="36" y1="68" x2="64" y2="68"/>
      <line x1="39" y1="73" x2="61" y2="73"/>
    </g>
    ${cracks}
  `;
}

function renderMortMask(tell: TellState, accent: string, grudge: number): string {
  const leftR = tell === 'nervous' ? 8.5 : tell === 'smirking' ? 5.5 : 7;
  const rightR = tell === 'nervous' ? 5.8 : tell === 'furious' ? 8.2 : 7;

  const eyes =
    tell === 'fried'
      ? `
        <circle cx="35" cy="44" r="9" fill="#0a0d0a" stroke="#664040" stroke-width="2"/>
        <circle cx="65" cy="44" r="9" fill="#0a0d0a" stroke="#664040" stroke-width="2"/>
        <path d="M30 39 L40 49 M40 39 L30 49 M60 39 L70 49 M70 39 L60 49" stroke="#ff2a2a" stroke-width="2.4"/>
      `
      : `
        <circle cx="35" cy="44" r="10" fill="#0a0d0a" stroke="#5c6258" stroke-width="2"/>
        <circle cx="65" cy="44" r="10" fill="#0a0d0a" stroke="#5c6258" stroke-width="2"/>
        <circle cx="${35 + (tell === 'nervous' ? 2 : 0)}" cy="44" r="${leftR * 0.65}" fill="${accent}" class="p-eye"/>
        <circle cx="${65 + (tell === 'bluffing' ? -2 : 0)}" cy="44" r="${rightR * 0.65}" fill="${accent}" class="p-eye"/>
        <circle cx="35" cy="44" r="2" fill="#0b0e0b"/>
        <circle cx="65" cy="44" r="2" fill="#0b0e0b"/>
      `;

  // Paranoid cracked gas-mask fault lines intensify with grudge
  const crackOpacity = grudge >= 75 ? 0.95 : grudge >= 35 ? 0.62 : 0.35;
  const crackColor = grudge >= 65 || tell === 'furious' ? '#ff2a2a' : '#8a9486';

  return `
    <!-- Stitched paranoid hood -->
    <path d="M18 52 C18 22, 34 12, 50 12 C66 12, 82 22, 82 52 L78 78 L50 88 L22 78 Z" fill="#1c1f1a" stroke="#585d50" stroke-width="2"/>
    <!-- Twin gas-mask respirator canisters -->
    <polygon points="10,64 26,56 32,76 16,84" fill="#252922" stroke="#5c6255" stroke-width="1.6"/>
    <polygon points="90,64 74,56 68,76 84,84" fill="#252922" stroke="#5c6255" stroke-width="1.6"/>
    <!-- Central muzzle -->
    <circle cx="50" cy="68" r="11" fill="#111410" stroke="#5c6255" stroke-width="1.8"/>
    <circle cx="50" cy="68" r="5" fill="#232821" stroke="${accent}" stroke-width="1.1"/>
    <!-- Asymmetric goggle lenses -->
    ${eyes}
    <!-- Signature paranoid crack -->
    <path d="M48 16 L44 28 L52 34 L48 53" stroke="${crackColor}" stroke-width="1.8" fill="none" opacity="${crackOpacity}"/>
    ${grudge >= 50 ? `<path d="M27 32 L35 37 M74 31 L65 38" stroke="#ff2a2a" stroke-width="1.5" fill="none" opacity="0.85"/>` : ''}
    <!-- Rivets -->
    <circle cx="28" cy="24" r="1.4" fill="#7c8576"/>
    <circle cx="72" cy="24" r="1.4" fill="#7c8576"/>
  `;
}

/**
 * Renders a 100% coded inline SVG brutalist-industrial cyber-mask portrait
 * for VEX, KORA, or MORT reacting to `tell` and `grudge` (0..100).
 */
export function renderPortraitSvg(archetype: AiArchetype, tell: TellState, grudge: number): string {
  const g = Math.max(0, Math.min(100, Math.round(grudge)));
  const accent = tellColor(tell);
  const tier = grudgeTier(g);
  const ledColor = g >= 75 ? '#ff2a2a' : g >= 40 ? '#ffb000' : '#39ff14';

  const maskBody =
    archetype === 'vex'
      ? renderVexMask(tell, accent, g)
      : archetype === 'kora'
        ? renderKoraMask(tell, accent, g)
        : renderMortMask(tell, accent, g);

  const grudgeWidth = Math.round((g / 100) * 68);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 106" class="portrait-svg portrait--${archetype} tell--${tell} grudge--${tier}" role="img" aria-label="${archetype.toUpperCase()} portrait (${tell}, grudge ${g}%)">
  <defs>
    <pattern id="crt-${archetype}" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="1" fill="rgba(0,0,0,0.22)"/>
    </pattern>
  </defs>
  <rect x="2" y="2" width="96" height="102" rx="6" fill="#090d09" stroke="${tell === 'furious' || g >= 80 ? '#ff2a2a' : '#2d3a30'}" stroke-width="1.8"/>
  <g class="p-head">
    ${maskBody}
  </g>
  <!-- Status LED -->
  <circle cx="88" cy="12" r="2.6" fill="${ledColor}" class="p-led"/>
  <!-- Diegetic grudge bar along bottom bezel -->
  <rect x="16" y="95" width="68" height="3.5" fill="#171e18"/>
  <rect x="16" y="95" width="${grudgeWidth}" height="3.5" fill="${ledColor}"/>
  <!-- Subtle CRT scanlines -->
  <rect x="2" y="2" width="96" height="102" rx="6" fill="url(#crt-${archetype})" pointer-events="none"/>
</svg>`;
}
