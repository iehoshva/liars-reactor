import type { AiArchetype, TellState } from './types.ts';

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

function renderFriedX(cx: number, cy: number, r = 6): string {
  return `<path d="M${cx - r} ${cy - r} L${cx + r} ${cy + r} M${cx + r} ${cy - r} L${cx - r} ${cy + r}" stroke="#ff2a2a" stroke-width="2.6" stroke-linecap="square"/>`;
}

function renderVexMask(tell: TellState, accent: string, grudge: number): string {
  const browTilt =
    tell === 'furious' ? 6 : tell === 'nervous' ? -4 : tell === 'smirking' ? 3 : tell === 'bluffing' ? 2 : 0;
  const eyeHeight = tell === 'bluffing' || tell === 'smirking' ? 4 : tell === 'nervous' ? 8 : 6;
  const pupilShiftX = tell === 'nervous' ? 3 : tell === 'bluffing' ? -2 : 0;

  const eyes =
    tell === 'fried'
      ? `${renderFriedX(34, 47)}${renderFriedX(66, 47)}`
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
    <polygon points="18,34 10,12 24,26" fill="#232924" stroke="#4a584d" stroke-width="1.4"/>
    <polygon points="82,34 90,12 76,26" fill="#232924" stroke="#4a584d" stroke-width="1.4"/>
    <polygon points="50,10 80,24 85,54 70,84 50,91 30,84 15,54 20,24" fill="#181e1a" stroke="#536457" stroke-width="2"/>
    <polygon points="50,16 74,28 77,50 50,42 23,50 26,28" fill="#222a24"/>
    <polygon points="19,40 50,46 81,40 76,56 50,60 24,56" fill="#090d0a" stroke="${accent}" stroke-width="1.2" opacity="0.95"/>
    ${eyes}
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
      ? `<circle cx="50" cy="46" r="15" fill="#0b0e0b" stroke="#ff2a2a" stroke-width="2"/>${renderFriedX(50, 46, 9)}`
      : `
        <circle cx="50" cy="46" r="16" fill="#070a08" stroke="#536558" stroke-width="2"/>
        <circle cx="50" cy="46" r="11" fill="none" stroke="${accent}" stroke-width="1.6" stroke-dasharray="${tell === 'bluffing' ? '6 3' : 'none'}" class="p-eye"/>
        <circle cx="${50 + shiftX}" cy="46" r="${aperture * 0.62}" fill="${accent}" class="p-eye"/>
        <circle cx="${50 + shiftX - 2}" cy="44" r="1.8" fill="#effff0"/>
      `;

  const sideBars = tell === 'furious' ? '#ff2a2a' : grudge >= 65 ? '#ffb000' : accent;
  const cracks =
    grudge >= 45
      ? `<path d="M50 18 L46 31 M58 61 L64 76" stroke="#ff2a2a" stroke-width="1.3" opacity="${grudge >= 80 ? 0.9 : 0.5}" fill="none"/>`
      : '';

  return `
    <rect x="20" y="14" width="60" height="72" rx="14" fill="#171d1a" stroke="#54665b" stroke-width="2"/>
    <rect x="26" y="20" width="48" height="60" rx="8" fill="#1f2723"/>
    <rect x="33" y="24" width="34" height="4" fill="#090c0a"/>
    <rect x="${tell === 'nervous' ? 34 : 44}" y="24.5" width="12" height="3" fill="${accent}" class="p-led"/>
    <rect x="22" y="42" width="6" height="18" fill="#0a0e0b"/>
    <rect x="72" y="42" width="6" height="18" fill="#0a0e0b"/>
    <rect x="23.5" y="46" width="3" height="10" fill="${sideBars}" opacity="0.8"/>
    <rect x="73.5" y="46" width="3" height="10" fill="${sideBars}" opacity="0.8"/>
    ${lens}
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
        ${renderFriedX(35, 44, 5)}${renderFriedX(65, 44, 5)}
      `
      : `
        <circle cx="35" cy="44" r="10" fill="#0a0d0a" stroke="#5c6258" stroke-width="2"/>
        <circle cx="65" cy="44" r="10" fill="#0a0d0a" stroke="#5c6258" stroke-width="2"/>
        <circle cx="${35 + (tell === 'nervous' ? 2 : 0)}" cy="44" r="${leftR * 0.65}" fill="${accent}" class="p-eye"/>
        <circle cx="${65 + (tell === 'bluffing' ? -2 : 0)}" cy="44" r="${rightR * 0.65}" fill="${accent}" class="p-eye"/>
        <circle cx="35" cy="44" r="2" fill="#0b0e0b"/>
        <circle cx="65" cy="44" r="2" fill="#0b0e0b"/>
      `;

  const crackOpacity = grudge >= 75 ? 0.95 : grudge >= 35 ? 0.62 : 0.35;
  const crackColor = grudge >= 65 || tell === 'furious' ? '#ff2a2a' : '#8a9486';

  return `
    <path d="M18 52 C18 22, 34 12, 50 12 C66 12, 82 22, 82 52 L78 78 L50 88 L22 78 Z" fill="#1c1f1a" stroke="#585d50" stroke-width="2"/>
    <polygon points="10,64 26,56 32,76 16,84" fill="#252922" stroke="#5c6255" stroke-width="1.6"/>
    <polygon points="90,64 74,56 68,76 84,84" fill="#252922" stroke="#5c6255" stroke-width="1.6"/>
    <circle cx="50" cy="68" r="11" fill="#111410" stroke="#5c6255" stroke-width="1.8"/>
    <circle cx="50" cy="68" r="5" fill="#232821" stroke="${accent}" stroke-width="1.1"/>
    ${eyes}
    <path d="M48 16 L44 28 L52 34 L48 53" stroke="${crackColor}" stroke-width="1.8" fill="none" opacity="${crackOpacity}"/>
    ${grudge >= 50 ? `<path d="M27 32 L35 37 M74 31 L65 38" stroke="#ff2a2a" stroke-width="1.5" fill="none" opacity="0.85"/>` : ''}
    <circle cx="28" cy="24" r="1.4" fill="#7c8576"/>
    <circle cx="72" cy="24" r="1.4" fill="#7c8576"/>
  `;
}

function renderNyxMask(tell: TellState, accent: string, grudge: number): string {
  const slitY = tell === 'smirking' ? 43 : tell === 'furious' ? 47 : 45;
  const eyes =
    tell === 'fried'
      ? `${renderFriedX(34, 46, 5)}${renderFriedX(66, 46, 5)}`
      : `
        <path d="M24 ${slitY} L44 ${slitY + (tell === 'furious' ? 4 : -2)}" stroke="${accent}" stroke-width="3.2" stroke-linecap="round" class="p-eye"/>
        <path d="M76 ${slitY} L56 ${slitY + (tell === 'furious' ? 4 : -2)}" stroke="${accent}" stroke-width="3.2" stroke-linecap="round" class="p-eye"/>
        ${tell === 'bluffing' ? `<circle cx="50" cy="46" r="2.2" fill="${accent}" class="p-led"/>` : ''}
      `;
  return `
    <!-- Sleek hooded switchboard mask -->
    <path d="M14 66 L22 24 L50 10 L78 24 L86 66 L64 88 L36 88 Z" fill="#131917" stroke="#3c4f49" stroke-width="2"/>
    <path d="M26 30 L50 18 L74 30 L70 72 L50 82 L30 72 Z" fill="#0d1210" stroke="${grudge >= 70 ? '#ff2a2a' : '#2f403b'}" stroke-width="1.4"/>
    <!-- Twin earpiece antennas -->
    <line x1="18" y1="54" x2="10" y2="30" stroke="${accent}" stroke-width="1.8"/>
    <line x1="82" y1="54" x2="90" y2="30" stroke="${accent}" stroke-width="1.8"/>
    <!-- Horizontal switchboard visor -->
    <rect x="20" y="38" width="60" height="16" rx="3" fill="#060908" stroke="${accent}" stroke-width="1" opacity="0.9"/>
    ${eyes}
    <!-- Vertical voice slits -->
    <g stroke="#39524a" stroke-width="1.6">
      <line x1="42" y1="64" x2="42" y2="76"/>
      <line x1="50" y1="62" x2="50" y2="78"/>
      <line x1="58" y1="64" x2="58" y2="76"/>
    </g>
    ${grudge >= 60 ? `<path d="M36 24 L42 36 M66 26 L58 37" stroke="#ff2a2a" stroke-width="1.3" opacity="0.75"/>` : ''}
  `;
}

function renderRukhMask(tell: TellState, accent: string, grudge: number): string {
  const glow = tell === 'furious' ? '#ff2a2a' : accent;
  const visor =
    tell === 'fried'
      ? `${renderFriedX(50, 44, 8)}`
      : `
        <rect x="24" y="38" width="52" height="10" rx="2" fill="#080a08" stroke="${glow}" stroke-width="1.4"/>
        <rect x="${tell === 'nervous' ? 30 : 38}" y="40.5" width="${tell === 'bluffing' ? 24 : 26}" height="5" fill="${glow}" class="p-eye"/>
        <line x1="50" y1="38" x2="50" y2="48" stroke="#181c18" stroke-width="3"/>
      `;
  return `
    <!-- Heavy bolted welding dome -->
    <rect x="14" y="16" width="72" height="70" rx="10" fill="#1e1b18" stroke="#5e5246" stroke-width="2.4"/>
    <rect x="20" y="22" width="60" height="58" rx="6" fill="#29241f"/>
    <!-- Heavy brow plate -->
    <rect x="18" y="26" width="64" height="10" fill="#362f28" stroke="#5e5246" stroke-width="1.4"/>
    <circle cx="25" cy="31" r="2" fill="#9c8b78"/>
    <circle cx="75" cy="31" r="2" fill="#9c8b78"/>
    ${visor}
    <!-- Heavy jaw grill -->
    <rect x="28" y="58" width="44" height="18" rx="2" fill="#12100d" stroke="#594d42" stroke-width="1.6"/>
    <g stroke="${grudge >= 70 ? '#ff2a2a' : '#736555'}" stroke-width="2">
      <line x1="36" y1="60" x2="36" y2="74"/>
      <line x1="45" y1="60" x2="45" y2="74"/>
      <line x1="55" y1="60" x2="55" y2="74"/>
      <line x1="64" y1="60" x2="64" y2="74"/>
    </g>
    ${grudge >= 50 ? `<path d="M22 50 L32 56 M78 48 L68 57" stroke="#ff2a2a" stroke-width="1.6" opacity="0.8"/>` : ''}
  `;
}

function renderSableMask(tell: TellState, accent: string, grudge: number): string {
  const smile =
    tell === 'smirking'
      ? `M34 68 Q50 78 68 62`
      : tell === 'furious'
        ? `M36 72 Q50 60 64 72`
        : `M36 69 Q50 74 64 69`;
  const eyes =
    tell === 'fried'
      ? `${renderFriedX(36, 44, 5)}${renderFriedX(64, 44, 5)}`
      : `
        <polygon points="26,44 42,38 44,48 28,48" fill="${accent}" class="p-eye"/>
        <polygon points="74,44 58,38 56,48 72,48" fill="${accent}" class="p-eye"/>
      `;
  return `
    <!-- Porcelain-steel syndicate broker mask -->
    <path d="M20 20 L50 10 L80 20 L76 62 L50 90 L24 62 Z" fill="#1b1c1f" stroke="#7a7c82" stroke-width="2"/>
    <path d="M26 26 L50 18 L74 26 L70 58 L50 80 L30 58 Z" fill="#23252a"/>
    <!-- Vertical gold/amber stripe -->
    <line x1="50" y1="18" x2="50" y2="80" stroke="${accent}" stroke-width="1.4" opacity="0.55"/>
    <!-- Collar wings -->
    <polygon points="10,72 24,58 26,80" fill="#141518" stroke="#57595f" stroke-width="1.4"/>
    <polygon points="90,72 76,58 74,80" fill="#141518" stroke="#57595f" stroke-width="1.4"/>
    ${eyes}
    <path d="${smile}" stroke="${accent}" stroke-width="2.2" fill="none"/>
    ${grudge >= 60 ? `<path d="M30 28 L42 40 M72 30 L60 44" stroke="#ff2a2a" stroke-width="1.4" opacity="0.85"/>` : ''}
  `;
}

function renderVoltMask(tell: TellState, accent: string, grudge: number): string {
  const boltColor = tell === 'furious' || grudge >= 75 ? '#ff2a2a' : accent;
  const eyes =
    tell === 'fried'
      ? `${renderFriedX(34, 46, 5)}${renderFriedX(66, 46, 5)}`
      : `
        <rect x="25" y="42" width="18" height="8" rx="4" fill="${boltColor}" class="p-eye"/>
        <rect x="57" y="42" width="18" height="8" rx="4" fill="${boltColor}" class="p-eye"/>
        <circle cx="${tell === 'nervous' ? 37 : 34}" cy="46" r="2" fill="#08100c"/>
        <circle cx="${tell === 'nervous' ? 69 : 66}" cy="46" r="2" fill="#08100c"/>
      `;
  return `
    <!-- Exposed coil horns -->
    <path d="M22 28 L14 14 L26 20 M78 28 L86 14 L74 20" stroke="${boltColor}" stroke-width="2.2" fill="none"/>
    <!-- Hex capacitor skull -->
    <polygon points="30,16 70,16 84,48 68,84 32,84 16,48" fill="#101a18" stroke="#3c665b" stroke-width="2"/>
    <circle cx="50" cy="26" r="5" fill="#08100e" stroke="${boltColor}" stroke-width="1.5"/>
    ${eyes}
    <!-- Arcing wire mouth -->
    <path d="M30 68 L38 62 L44 72 L52 60 L58 72 L64 62 L70 68" stroke="${boltColor}" stroke-width="2" fill="none"/>
    <!-- Loose neck cables -->
    <path d="M26 84 C20 92, 34 94, 40 86 M74 84 C80 92, 66 94, 60 86" stroke="#3b5e54" stroke-width="2" fill="none"/>
  `;
}

function renderHessMask(tell: TellState, accent: string, grudge: number): string {
  const mono = tell === 'fried' ? renderFriedX(62, 44, 6) : `<circle cx="62" cy="44" r="9" fill="#0a0909" stroke="${accent}" stroke-width="2"/><circle cx="62" cy="44" r="${tell === 'furious' ? 4 : 5.5}" fill="${accent}" class="p-eye"/>`;
  return `
    <!-- Aged officer peaked steel helmet -->
    <path d="M16 32 L50 14 L84 32 L80 40 L20 40 Z" fill="#292121" stroke="#664f4f" stroke-width="2"/>
    <rect x="20" y="38" width="60" height="44" rx="8" fill="#1d1818" stroke="#594747" stroke-width="2"/>
    <!-- Left scarred blind plate -->
    <rect x="28" y="38" width="16" height="14" fill="#141010" stroke="#4d3d3d" stroke-width="1.2"/>
    <path d="M30 34 L42 54" stroke="${grudge >= 50 ? '#ff2a2a' : '#8a6b6b'}" stroke-width="2"/>
    <!-- Right inspector monocle -->
    ${mono}
    <!-- Stern brass vent mouth -->
    <rect x="34" y="64" width="32" height="10" rx="2" fill="#110e0e" stroke="#665252" stroke-width="1.5"/>
    <line x1="34" y1="69" x2="66" y2="69" stroke="${accent}" stroke-width="1.4" opacity="0.7"/>
    <!-- Rank chevron -->
    <path d="M44 24 L50 19 L56 24" stroke="${accent}" stroke-width="1.8" fill="none"/>
  `;
}

function renderEcho9Mask(tell: TellState, accent: string, grudge: number): string {
  const waveY = tell === 'furious' ? 68 : 66;
  const eyes =
    tell === 'fried'
      ? `${renderFriedX(50, 40, 9)}`
      : `
        <rect x="28" y="32" width="44" height="16" rx="2" fill="#050905" stroke="${accent}" stroke-width="1.4"/>
        <circle cx="38" cy="40" r="3" fill="${accent}" class="p-eye"/>
        <circle cx="50" cy="40" r="${tell === 'bluffing' ? 4.5 : 3}" fill="${accent}" class="p-led"/>
        <circle cx="62" cy="40" r="3" fill="${accent}" class="p-eye"/>
      `;
  return `
    <!-- Brutalist CRT head cube -->
    <rect x="18" y="16" width="64" height="68" rx="4" fill="#121812" stroke="#456145" stroke-width="2"/>
    <rect x="22" y="20" width="56" height="60" rx="2" fill="#182018"/>
    <!-- Top signal bars -->
    <rect x="28" y="22" width="44" height="5" fill="#0a0e0a"/>
    <rect x="30" y="23.5" width="${Math.max(6, Math.round((grudge / 100) * 40))}" height="2" fill="${grudge >= 70 ? '#ff2a2a' : accent}"/>
    <!-- Tri-optic visor -->
    ${eyes}
    <!-- Oscilloscope mouth -->
    <rect x="28" y="56" width="44" height="18" rx="2" fill="#060a06" stroke="#364f36" stroke-width="1.4"/>
    <path d="M30 ${waveY} L36 ${waveY - (tell === 'nervous' ? 6 : 2)} L42 ${waveY + 4} L48 ${waveY - 7} L54 ${waveY + 6} L60 ${waveY - 3} L66 ${waveY + 2} L70 ${waveY}" stroke="${accent}" stroke-width="1.8" fill="none"/>
  `;
}

/**
 * Renders a 100% coded inline SVG brutalist-industrial cyber-mask portrait
 * for all 9 Syndicate rivals reacting to `tell` and `grudge` (0..100).
 */
export function renderPortraitSvg(archetype: AiArchetype, tell: TellState, grudge: number): string {
  const g = Math.max(0, Math.min(100, Math.round(grudge)));
  const accent = tellColor(tell);
  const tier = grudgeTier(g);
  const ledColor = g >= 75 ? '#ff2a2a' : g >= 40 ? '#ffb000' : '#39ff14';

  let maskBody: string;
  switch (archetype) {
    case 'vex':
      maskBody = renderVexMask(tell, accent, g);
      break;
    case 'kora':
      maskBody = renderKoraMask(tell, accent, g);
      break;
    case 'mort':
      maskBody = renderMortMask(tell, accent, g);
      break;
    case 'nyx':
      maskBody = renderNyxMask(tell, accent, g);
      break;
    case 'rukh':
      maskBody = renderRukhMask(tell, accent, g);
      break;
    case 'sable':
      maskBody = renderSableMask(tell, accent, g);
      break;
    case 'volt':
      maskBody = renderVoltMask(tell, accent, g);
      break;
    case 'hess':
      maskBody = renderHessMask(tell, accent, g);
      break;
    case 'echo9':
      maskBody = renderEcho9Mask(tell, accent, g);
      break;
  }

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
