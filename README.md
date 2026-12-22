# LIAR'S REACTOR v2.0 ☢️🎲

**Zero-API nuclear roguelike deckbuilder + gritty Text-RPG of bluffs, broken math, and vengeful Syndicate AIs.**

- **5 Playable Operator Roles** — **Crazy Engineer**, **Syndicate Conman**, **Reactor Saboteur**, **Cold Auditor**, and **Radiation Cultist**, each with unique passives, signature cards, starting relic, and archetype synergies.
- **16 Escalating Sectors + Endless Overdrive** — Including **4 Rule-Breaking Boss Anomalies** (Sectors 4, 8, 12, 16+) and **Dedicated Decontamination Bay Heal Floors** (Sectors 3, 7, 11, 15+) before every Boss.
- **Deep Roguelike Content** — **31 Cards** (with `+` Upgraded versions, `EXHAUST`, and `CURSE` cards), **24 Build-Defining Relics**, **9 Distinct Syndicate Rivals** with unique coded SVG cyber-masks, **12 Gritty Branching Text-RPG Encounters** (with Role-specific bonus choices), and a **Black Market Containment Shop** (buy, upgrade `+`, incinerate curses, patch suit).
- **Zero-API Grudge Memory & Gaslight Engine** — Rivals track every bluff and betrayal across floors and dynamically gaslight you back.
- **100% Coded Assets & Blazing Fast** — Zero AI-generated images, zero external audio, ~55 kB gzipped total bundle, 60 FPS even on low-end laptops/phones, `<1ms` per AI turn.

## Controls

- **`1`–`5`**: Play card from hand (or pick Role / Relic)
- **`Q / W / E / R`**: Select Bluff (`DIAM`, `AMAN BRO`, `KRITIS!`, `TUDUH!`)
- **`D`**: Open Master Deck Viewer
- **`M`**: Mute / unmute synthesized WebAudio SFX

## Local Development & Verification

```bash
npm install
npm run dev    # Dev server
npm test       # 10 test suites including 200-run simulation across all 5 roles
npm run build  # Production bundle in dist/
```

## License

MIT
