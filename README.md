# LIAR'S REACTOR ☢️🎲

**Zero-API nuclear roguelike card game of bluffs, broken math, and vengeful Syndicate AIs.**

- **100% Coded Assets** — Zero AI-generated images, zero external audio files. Procedural Canvas 2D plasma core, inline brutalist SVG portraits with live visual tells, and pure WebAudio API synthesis (Geiger counter, pitch-escalating chimes, meltdown shockwave).
- **Zero-API Grudge Memory Engine** — Face 3 distinct Syndicate AIs (**VEX**, **KORA**, **MORT**) who track every bluff and betrayal you pull across floors and dynamically gaslight you back.
- **Blazing Fast** — ~28 kB gzipped total bundle, zero UI framework bloat, 60 FPS even on low-end laptops and phones, `<1ms` per AI turn.
- **Daily Seeds & Relics** — 12 tactical cards, 10 rule-breaking Relics, 5 escalating floors, and deterministic daily seeds (`REACTOR-YYYYMMDD`).

## Controls

- **`1`–`5`**: Play card from hand
- **Bluff Bar**: Choose `DIAM`, `AMAN BRO`, `KRITIS!`, or `TUDUH!` before playing a card
- **`M`**: Mute / unmute synthesized SFX
- **`R`**: Instant Play Again on end screen

## Local Development

```bash
npm install
npm run dev
```

## Test & Production Build

```bash
npm test       # 6 test suites including 200-run Monte Carlo balance & perf check
npm run build  # Outputs static bundle to dist/ (Cloudflare Pages / GitHub Pages ready)
```

## License

MIT
