import './style.css';
import { CARDS } from './cards';
import { RELICS } from './relics';
import { GameEngine } from './game';
import { SoundEngine } from './audio';
import { ReactorCanvas } from './reactorCanvas';
import { renderPortraitSvg } from './portraits';
import { getRandomSeed, getTodaySeed } from './rng';
import type {
  BluffType,
  GameEvent,
  GamePhase,
  GameState,
  RelicId,
  Seat,
  TellState,
} from './types';

const AI_TURN_DELAY_MS = 650;

const TELL_LABELS: Record<TellState, string> = {
  calm: 'TENANG',
  nervous: 'GUGUP',
  bluffing: 'GERTAK',
  furious: 'MURKA',
  smirking: 'LICIK',
  fried: 'HANGUS',
};

const BLUFF_OPTIONS: Array<{ id: BluffType; label: string; hint: string }> = [
  { id: 'none', label: 'DIAM', hint: 'Main tanpa bicara' },
  { id: 'safe', label: 'AMAN BRO', hint: 'Klaim reaktor masih aman' },
  { id: 'critical', label: 'KRITIS!', hint: 'Gertak bahwa reaktor hampir meledak' },
  { id: 'accuse', label: 'TUDUH!', hint: 'Tuduh AI terakhir berbohong' },
];

class LiarsReactorApp {
  private readonly root: HTMLElement;
  private readonly engine: GameEngine;
  private readonly sound: SoundEngine;

  private reactorCanvas: ReactorCanvas | null = null;
  private canvasEl: HTMLCanvasElement | null = null;
  private flashEl: HTMLElement | null = null;

  private selectedBluff: BluffType = 'none';
  private aiTimerId: number | null = null;
  private runGeneration = 0;
  private lastMultiplier = 1;
  private gaslightSeatId: string | null = null;
  private gaslightTimerId: number | null = null;
  private copiedTimerId: number | null = null;
  private tableMounted = false;
  private showTitle = true;

  constructor(root: HTMLElement) {
    this.root = root;
    this.engine = new GameEngine();
    this.sound = new SoundEngine();

    this.bindGlobalKeys();
    this.render();
  }

  private get state(): GameState {
    return this.engine.state;
  }

  private bindGlobalKeys(): void {
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      const key = e.key.toLowerCase();
      if (this.showTitle) return;

      const phase = this.state.phase;

      if (key === 'm') {
        this.toggleMute();
        return;
      }

      if (phase === 'player_turn') {
        if (key >= '1' && key <= '5') {
          const idx = Number(key) - 1;
          const player = this.getPlayerSeat();
          const card = player?.hand[idx];
          if (card) {
            e.preventDefault();
            this.handlePlayCard(card.uid);
          }
          return;
        }
        if (key === 'q') this.setBluff('none');
        if (key === 'w') this.setBluff('safe');
        if (key === 'e') this.setBluff('critical');
        if (key === 't') this.setBluff('accuse');
        return;
      }

      if (phase === 'relic_draft') {
        if (key >= '1' && key <= '3') {
          const relicId = this.state.relicChoices[Number(key) - 1];
          if (relicId) {
            e.preventDefault();
            this.handlePickRelic(relicId);
          }
        }
        return;
      }

      if (phase === 'game_over' || phase === 'victory') {
        if (key === 'r') {
          e.preventDefault();
          this.startNewRun(getRandomSeed(), false);
        }
      }
    });
  }

  private clearAiTimer(): void {
    if (this.aiTimerId !== null) {
      window.clearTimeout(this.aiTimerId);
      this.aiTimerId = null;
    }
  }

  private destroyCanvas(): void {
    if (this.reactorCanvas) {
      this.reactorCanvas.destroy();
      this.reactorCanvas = null;
    }
    this.canvasEl = null;
    this.tableMounted = false;
  }

  private getPlayerSeat(): Seat | undefined {
    return this.state.seats.find((s) => s.isPlayer);
  }

  private startNewRun(seed: string, isDaily: boolean): void {
    this.sound.unlock();
    this.clearAiTimer();
    this.runGeneration += 1;
    this.showTitle = false;
    this.selectedBluff = 'none';
    this.gaslightSeatId = null;
    this.lastMultiplier = 1;

    this.engine.startRun(seed, isDaily);
    this.render();
    this.syncAudioAndCanvas([]);
    this.scheduleAiIfNeeded();
  }

  private openTitleScreen(): void {
    this.clearAiTimer();
    this.runGeneration += 1;
    this.showTitle = true;
    this.render();
  }

  private toggleMute(): void {
    this.sound.unlock();
    this.sound.setMuted(!this.sound.muted);
    this.updateMuteButton();
  }

  private setBluff(bluff: BluffType): void {
    this.selectedBluff = bluff;
    this.updateBluffButtons();
  }

  private handlePlayCard(cardUid: string): void {
    if (this.state.phase !== 'player_turn') return;
    this.sound.unlock();

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    const bluff = this.selectedBluff;
    const events = this.engine.playPlayerCard(cardUid, bluff);
    this.selectedBluff = 'none';

    this.render();
    this.processEvents(events);
    this.syncAudioAndCanvas(events);
    this.scheduleAiIfNeeded();
  }

  private scheduleAiIfNeeded(): void {
    this.clearAiTimer();
    if (this.state.phase !== 'ai_turn') return;

    const gen = this.runGeneration;
    this.aiTimerId = window.setTimeout(() => {
      this.aiTimerId = null;
      if (gen !== this.runGeneration || this.state.phase !== 'ai_turn') return;

      const events = this.engine.stepAiTurn();
      this.render();
      this.processEvents(events);
      this.syncAudioAndCanvas(events);
      this.scheduleAiIfNeeded();
    }, AI_TURN_DELAY_MS);
  }

  private handlePickRelic(relicId: RelicId): void {
    if (this.state.phase !== 'relic_draft') return;
    this.sound.unlock();

    const events = this.engine.pickRelic(relicId);
    this.sound.playRelic();

    const phaseAfter: GamePhase = this.engine.state.phase;
    if (phaseAfter === 'floor_clear') {
      const nextEvents = this.engine.nextFloor();
      events.push(...nextEvents);
    }

    this.selectedBluff = 'none';
    this.render();
    this.processEvents(events);
    this.syncAudioAndCanvas(events);
    this.scheduleAiIfNeeded();
  }

  private handleNextFloor(): void {
    if (this.state.phase !== 'floor_clear') return;
    this.sound.unlock();
    const events = this.engine.nextFloor();
    this.selectedBluff = 'none';
    this.render();
    this.processEvents(events);
    this.syncAudioAndCanvas(events);
    this.scheduleAiIfNeeded();
  }

  private processEvents(events: GameEvent[]): void {
    let shookHeavy = false;
    let shookLight = false;

    for (const ev of events) {
      switch (ev.type) {
        case 'card_played': {
          const cardId = this.state.lastPlayedCardId;
          const cat = cardId ? CARDS[cardId]?.category ?? 'power' : 'power';
          if (cardId === 'vent_15') {
            this.sound.playVent();
          } else {
            this.sound.playCard(cat);
          }

          if (ev.deltaHeat !== undefined && ev.deltaHeat !== 0) {
            const sign = ev.deltaHeat > 0 ? '+' : '';
            const color = ev.deltaHeat > 0 ? '#ffb000' : '#39ff14';
            this.reactorCanvas?.triggerPulse(`${sign}${ev.deltaHeat}%`, color, ev.dramatic ? 0.9 : 0.5);
            if (ev.deltaHeat >= 20) shookLight = true;
          } else if (ev.multiplier && ev.multiplier > this.lastMultiplier) {
            this.reactorCanvas?.triggerPulse(`×${ev.multiplier.toFixed(1)}`, '#39ff14', 0.85);
          } else {
            this.reactorCanvas?.triggerPulse(ev.dramatic ? 'OVERDRIVE' : 'SIGNAL', '#ffb000', 0.45);
          }
          break;
        }

        case 'bluff': {
          const bType = this.state.lastBluff?.type ?? 'safe';
          this.sound.playBluff(bType);
          break;
        }

        case 'gaslight_callout': {
          this.sound.playGaslight();
          this.reactorCanvas?.triggerPulse('GASLIGHT!', '#ff2a2a', 0.85);
          shookLight = true;
          this.flashGaslightSeat(ev.actorId);
          break;
        }

        case 'reverse': {
          this.sound.playCard('sabotage');
          this.reactorCanvas?.triggerPulse('REVERSE ↺', '#ffb000', 0.75);
          shookLight = true;
          break;
        }

        case 'peek': {
          this.sound.playCard('intel');
          this.reactorCanvas?.triggerPulse('INTEL', '#28d7a0', 0.6);
          break;
        }

        case 'countered': {
          this.sound.playGaslight();
          this.reactorCanvas?.triggerPulse('BLOCKED!', '#ff2a2a', 0.7);
          shookLight = true;
          break;
        }

        case 'meltdown': {
          this.sound.playExplosion();
          this.reactorCanvas?.triggerExplosion();
          shookHeavy = true;
          this.triggerCrimsonFlash();
          break;
        }

        case 'floor_clear': {
          this.sound.playRelic();
          this.reactorCanvas?.triggerPulse('FLOOR CLEAR', '#39ff14', 1);
          break;
        }

        case 'relic_picked': {
          this.sound.playRelic();
          break;
        }
      }
    }

    if (this.state.multiplier > this.lastMultiplier) {
      this.sound.playMultiplier(this.state.multiplier);
      const multEl = this.root.querySelector('.hud-mult');
      if (multEl) {
        multEl.classList.remove('pop');
        void (multEl as HTMLElement).offsetWidth;
        multEl.classList.add('pop');
      }
    }
    this.lastMultiplier = this.state.multiplier;

    if (this.state.phase === 'victory') {
      this.sound.playVictory();
    }

    if (shookHeavy) {
      this.triggerScreenShake('shake-heavy');
    } else if (shookLight) {
      this.triggerScreenShake('shake-light');
    }
  }

  private syncAudioAndCanvas(_events: GameEvent[]): void {
    const s = this.state;
    const activePlay = s.phase === 'player_turn' || s.phase === 'ai_turn';
    const estThreshold = Math.max(60, Math.round((s.knownMin + s.knownMax) / 2));
    const heatRatio = Math.min(1.2, s.heat / estThreshold);
    const critical = s.heat >= s.knownMin - 10 || heatRatio >= 0.78;

    this.sound.updateGeiger(Math.min(1, Math.max(0, heatRatio)), activePlay);
    this.reactorCanvas?.updateState(s.heat, estThreshold, s.multiplier, critical);
  }

  private triggerScreenShake(cls: 'shake-light' | 'shake-heavy'): void {
    this.root.classList.remove('shake-light', 'shake-heavy');
    void this.root.offsetWidth;
    this.root.classList.add(cls);
  }

  private triggerCrimsonFlash(): void {
    if (!this.flashEl) return;
    this.flashEl.classList.add('active');
    window.setTimeout(() => {
      this.flashEl?.classList.remove('active');
    }, 180);
  }

  private flashGaslightSeat(actorId: string): void {
    this.gaslightSeatId = actorId;
    if (this.gaslightTimerId !== null) {
      window.clearTimeout(this.gaslightTimerId);
    }
    this.updateAiSeats();
    this.gaslightTimerId = window.setTimeout(() => {
      this.gaslightSeatId = null;
      this.gaslightTimerId = null;
      this.updateAiSeats();
    }, 1200);
  }

  /* ==========================================================================
     RENDERING
     ========================================================================== */

  private render(): void {
    if (this.showTitle || this.state.phase === 'title') {
      this.destroyCanvas();
      this.sound.updateGeiger(0, false);
      this.renderTitleScreen();
      return;
    }

    if (!this.tableMounted) {
      this.mountTableShell();
    }

    this.updateHud();
    this.updateAiSeats();
    this.updateTelemetryAndTicker();
    this.updatePlayerConsole();
    this.updateModalLayer();
  }

  private renderTitleScreen(): void {
    const todaySeed = getTodaySeed();
    this.root.innerHTML = `
      <main class="title-screen">
        <section class="title-panel" aria-label="Liar's Reactor Title">
          <div class="hazard-bar"></div>
          <div class="title-body">
            <div class="title-eyebrow">
              <span><span class="live-dot"></span>SECTOR-04 // CONTAINMENT TERMINAL</span>
              <span>ZERO-API • 100% LOCAL</span>
            </div>

            <div class="title-logo-row">
              <div class="coded-emblem" aria-hidden="true">
                <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="32" cy="32" r="27" stroke="#ffb000" stroke-width="2" stroke-dasharray="6 4"/>
                  <circle cx="32" cy="32" r="6" fill="#ffb000"/>
                  <path d="M32 23 L19 9 A24 24 0 0 1 45 9 Z" fill="#ffb000"/>
                  <path d="M24 36 L9 43 A24 24 0 0 0 21 55 Z" fill="#ffb000"/>
                  <path d="M40 36 L55 43 A24 24 0 0 1 43 55 Z" fill="#ffb000"/>
                </svg>
              </div>
              <div>
                <h1 class="title-heading">LIAR'S REACTOR</h1>
                <p class="title-sub">Nuclear Bluff Roguelike • Vengeful Syndicate AIs</p>
              </div>
            </div>

            <ol class="title-rules">
              <li>
                <span class="rule-num">01</span>
                <span><strong>Ambang ledak rahasia:</strong> Mainkan kartu untuk mendongkrak <strong>Multiplier</strong>, mengintip kabel, atau melempar bom panas ke kursi lawan.</span>
              </li>
              <li>
                <span class="rule-num">02</span>
                <span><strong>Gertak 3 AI Sindikat:</strong> Pilih <strong>AMAN BRO</strong>, <strong>KRITIS!</strong>, atau <strong>TUDUH!</strong> sebelum main kartu — hati-hati, AI mengingat dendam kebohonganmu!</span>
              </li>
              <li>
                <span class="rule-num">03</span>
                <span><strong>Bertahan 5 Lantai:</strong> Kumpulkan <strong>Relic</strong> perusak matematika tiap lantai. Satu salah langkah = <strong>MELTDOWN</strong>.</span>
              </li>
            </ol>

            <div class="title-actions">
              <button type="button" class="btn btn-primary" id="btn-play-run">
                ▶ PLAY RUN
              </button>
              <button type="button" class="btn btn-tritium" id="btn-daily-run">
                ☢ DAILY SEED (${escapeHtml(todaySeed)})
              </button>
            </div>

            <div class="title-seed-row">
              <label for="custom-seed-input">CUSTOM SEED:</label>
              <input
                id="custom-seed-input"
                class="seed-input"
                type="text"
                maxlength="24"
                placeholder="MISAL: CHERNOBYL-99"
                autocomplete="off"
                spellcheck="false"
              />
              <button type="button" class="btn btn-sm" id="btn-custom-run">LOAD</button>
            </div>
          </div>
          <div class="hazard-bar"></div>
        </section>
      </main>
    `;

    this.root.querySelector('#btn-play-run')?.addEventListener('click', () => {
      this.startNewRun(getRandomSeed(), false);
    });

    this.root.querySelector('#btn-daily-run')?.addEventListener('click', () => {
      this.startNewRun(getTodaySeed(), true);
    });

    const input = this.root.querySelector<HTMLInputElement>('#custom-seed-input');
    const loadCustom = () => {
      const val = input?.value.trim().toUpperCase();
      if (val) {
        this.startNewRun(val, false);
      } else {
        this.startNewRun(getRandomSeed(), false);
      }
    };
    this.root.querySelector('#btn-custom-run')?.addEventListener('click', loadCustom);
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') loadCustom();
    });
  }

  private mountTableShell(): void {
    this.root.innerHTML = `
      <div class="flash-overlay" id="flash-overlay"></div>
      <div class="table-shell">
        <header class="top-hud" id="top-hud"></header>
        <section class="ai-row" id="ai-row" aria-label="Syndicate AI Seats"></section>
        <main class="center-bay">
          <aside class="telemetry-panel" id="telemetry-panel"></aside>
          <section class="reactor-stage" id="reactor-stage">
            <span class="reactor-corner-tag">CORE // RBMK-X</span>
            <span class="reactor-spoof-tag" id="spoof-tag" hidden>GAUGE SPOOFED</span>
            <canvas id="reactor-canvas"></canvas>
          </section>
          <aside class="ticker-panel">
            <div class="panel-title">
              <span>EVENT LOG</span>
              <span id="turn-counter">T-0</span>
            </div>
            <div class="ticker-list" id="ticker-list"></div>
          </aside>
        </main>
        <footer class="player-console" id="player-console"></footer>
      </div>
      <div id="modal-layer"></div>
    `;

    this.flashEl = this.root.querySelector('#flash-overlay');
    this.canvasEl = this.root.querySelector<HTMLCanvasElement>('#reactor-canvas');
    if (this.canvasEl) {
      this.reactorCanvas = new ReactorCanvas(this.canvasEl);
    }
    this.tableMounted = true;
  }

  private updateHud(): void {
    const hud = this.root.querySelector('#top-hud');
    if (!hud) return;

    const s = this.state;
    const relicsHtml =
      s.relics.length > 0
        ? s.relics
            .map((id) => {
              const r = RELICS[id];
              return `<span class="relic-chip" title="${escapeAttr(`${r.name}: ${r.description}`)}">${escapeHtml(r.tag)}</span>`;
            })
            .join('')
        : '<span class="relic-empty">NO RELICS</span>';

    hud.innerHTML = `
      <div class="hud-group">
        <div class="hud-pill">
          <span class="hud-label">FLOOR</span>
          <span class="hud-val amber">${s.floor}/${s.maxFloors}</span>
        </div>
        <button type="button" class="hud-pill hud-seed" id="btn-copy-seed" title="Klik untuk salin seed">
          <span class="hud-label">${s.isDaily ? 'DAILY' : 'SEED'}</span>
          <span class="hud-val">${escapeHtml(s.seed)}</span>
        </button>
        <div class="hud-pill">
          <span class="hud-label">SCORE</span>
          <span class="hud-val tritium">${s.score.toLocaleString('en-US')}</span>
        </div>
        <div class="hud-pill hud-mult">
          <span class="hud-label">MULT</span>
          <span class="hud-val">×${s.multiplier.toFixed(1)}</span>
        </div>
      </div>

      <div class="hud-group">
        <div class="relic-strip" aria-label="Active Relics">${relicsHtml}</div>
        <button type="button" class="btn btn-sm" id="btn-mute" title="Toggle Audio [M]">
          ${this.sound.muted ? '🔇 MUTE' : '🔊 SFX'}
        </button>
        <button type="button" class="btn btn-sm" id="btn-restart" title="Mulai Run Baru">
          ↻ RESTART
        </button>
        <button type="button" class="btn btn-sm" id="btn-menu" title="Kembali ke Title Screen / Ganti Seed">
          ☰ MENU
        </button>
      </div>
    `;

    hud.querySelector('#btn-mute')?.addEventListener('click', () => this.toggleMute());
    hud.querySelector('#btn-restart')?.addEventListener('click', () => {
      this.startNewRun(getRandomSeed(), false);
    });
    hud.querySelector('#btn-menu')?.addEventListener('click', () => {
      this.openTitleScreen();
    });
    hud.querySelector('#btn-copy-seed')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(s.seed).catch(() => {});
      const el = hud.querySelector('#btn-copy-seed .hud-val');
      if (el) {
        el.textContent = 'COPIED!';
        window.setTimeout(() => {
          if (el.isConnected) el.textContent = this.state.seed;
        }, 900);
      }
    });
  }

  private updateMuteButton(): void {
    const btn = this.root.querySelector('#btn-mute');
    if (btn) {
      btn.textContent = this.sound.muted ? '🔇 MUTE' : '🔊 SFX';
    }
  }

  private updateAiSeats(): void {
    const row = this.root.querySelector('#ai-row');
    if (!row) return;

    const s = this.state;
    const activeSeat = s.seats[s.activeSeatIndex];
    const aiSeats = s.seats.filter((seat) => !seat.isPlayer);

    row.innerHTML = aiSeats
      .map((seat) => {
        const isActive = activeSeat?.id === seat.id && s.phase === 'ai_turn';
        const isGaslight = this.gaslightSeatId === seat.id;
        const archetype = seat.archetype ?? 'vex';
        const svg = renderPortraitSvg(archetype, seat.tell, seat.grudge);

        const hpPips = Array.from({ length: seat.maxHp }, (_, idx) => {
          const alivePip = idx < seat.hp;
          return `<span class="hp-pip ${alivePip ? '' : 'lost'}" title="HP"></span>`;
        }).join('');

        const grudgePct = Math.max(0, Math.min(100, Math.round(seat.grudge)));
        const speechText = seat.speech?.trim() || (seat.alive ? '...' : 'OFFLINE — HANGUS');

        return `
          <article
            class="seat-card ${isActive ? 'active' : ''} ${!seat.alive ? 'fried' : ''} ${isGaslight ? 'gaslight-flash' : ''}"
            data-tell="${seat.tell}"
            data-seat-id="${seat.id}"
          >
            ${seat.gaslightGuard ? '<span class="guard-tag">SHIELD</span>' : ''}
            <div class="seat-portrait-wrap" aria-hidden="true">${svg}</div>
            <div class="seat-info">
              <div class="seat-header">
                <div class="seat-name-wrap">
                  <span class="seat-name">${escapeHtml(seat.name)}</span>
                  <span class="seat-role">${escapeHtml(seat.title)}</span>
                </div>
                <div class="seat-hp" aria-label="HP ${seat.hp}/${seat.maxHp}">${hpPips}</div>
              </div>

              <div class="seat-meters">
                <div class="grudge-bar-wrap" title="Tingkat Dendam AI: ${grudgePct}%">
                  <span class="grudge-label">DENDAM ${grudgePct}%</span>
                  <div class="grudge-track">
                    <div class="grudge-fill ${grudgePct >= 60 ? 'high' : ''}" style="width: ${grudgePct}%"></div>
                  </div>
                </div>
                <span class="tell-badge" data-tell="${seat.tell}">${TELL_LABELS[seat.tell]}</span>
              </div>

              <div class="speech-bubble ${seat.speech ? '' : 'empty'}" title="${escapeAttr(speechText)}">
                ${escapeHtml(speechText)}
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  private updateTelemetryAndTicker(): void {
    const telemetry = this.root.querySelector('#telemetry-panel');
    const ticker = this.root.querySelector('#ticker-list');
    const turnCounter = this.root.querySelector('#turn-counter');
    const spoofTag = this.root.querySelector<HTMLElement>('#spoof-tag');
    const s = this.state;

    if (spoofTag) {
      spoofTag.hidden = s.falseGaugeOffset === 0;
      if (s.falseGaugeOffset !== 0) {
        const sign = s.falseGaugeOffset > 0 ? '+' : '';
        spoofTag.textContent = `AI GAUGE ${sign}${s.falseGaugeOffset}%`;
      }
    }

    if (telemetry) {
      const estMid = (s.knownMin + s.knownMax) / 2;
      const ratio = s.heat / Math.max(60, estMid);
      const heatClass = ratio >= 0.85 ? 'crit' : ratio >= 0.62 ? 'warn' : '';
      const activeSeat = s.seats[s.activeSeatIndex];
      const isPlayerTurn = s.phase === 'player_turn';
      const dirLabel = s.direction === 1 ? '↻ SEARAH' : '↺ TERBALIK';

      const rangeKnown = s.knownMax - s.knownMin <= 34;
      const thresholdText = rangeKnown
        ? `${s.knownMin}%–${s.knownMax}%`
        : `? (${s.knownMin}–${s.knownMax}%)`;

      const turnText = isPlayerTurn
        ? '▶ GILIRANMU'
        : s.phase === 'ai_turn'
          ? `⏳ ${activeSeat?.name ?? 'AI'} BERPIKIR...`
          : s.phase.toUpperCase().replace('_', ' ');

      telemetry.innerHTML = `
        <div class="panel-title">
          <span>CORE TELEMETRY</span>
          <span>DECK ${s.deck.length}</span>
        </div>

        <div class="heat-readout-box">
          <span class="hud-label">REACTOR HEAT</span>
          <div class="heat-number ${heatClass}">${Math.round(s.heat)}%</div>
        </div>

        <div class="telemetry-row">
          <span class="hud-label">AMBANG</span>
          <span class="hud-val ${rangeKnown ? 'tritium' : 'amber'}">${thresholdText}</span>
        </div>

        <div class="telemetry-row">
          <span class="hud-label">ARAH</span>
          <span class="hud-val">${dirLabel}</span>
        </div>

        <div class="turn-banner ${isPlayerTurn ? '' : 'ai-turn'}">
          ${escapeHtml(turnText)}
        </div>
      `;
    }

    if (turnCounter) {
      turnCounter.textContent = `T-${s.turn}`;
    }

    if (ticker) {
      const recent = s.eventLog.slice(-14).reverse();
      ticker.innerHTML =
        recent.length > 0
          ? recent
              .map(
                (ev) =>
                  `<div class="ticker-item type-${ev.type}">${escapeHtml(ev.text)}</div>`
              )
              .join('')
          : '<div class="ticker-item">Reaktor aktif. Pilih kartu atau gertak lawan.</div>';
    }
  }

  private updatePlayerConsole(): void {
    const consoleEl = this.root.querySelector('#player-console');
    if (!consoleEl) return;

    const s = this.state;
    const player = this.getPlayerSeat();
    const canPlay = s.phase === 'player_turn' && Boolean(player?.alive);

    const hpPips = player
      ? Array.from({ length: player.maxHp }, (_, idx) => {
          const alivePip = idx < player.hp;
          return `<span class="hp-pip player-pip ${alivePip ? '' : 'lost'}"></span>`;
        }).join('')
      : '';

    const bluffHtml = BLUFF_OPTIONS.map((opt) => {
      const sel = this.selectedBluff === opt.id ? 'selected' : '';
      return `
        <button
          type="button"
          class="bluff-btn ${sel}"
          data-bluff="${opt.id}"
          title="${escapeAttr(opt.hint)}"
          ${canPlay ? '' : 'disabled'}
        >
          ${opt.label}
        </button>
      `;
    }).join('');

    const handHtml = (player?.hand ?? [])
      .map((inst, idx) => {
        const def = CARDS[inst.id];
        return `
          <button
            type="button"
            class="card-btn"
            data-cat="${def.category}"
            data-uid="${inst.uid}"
            ${canPlay ? '' : 'disabled'}
          >
            <div class="card-top">
              <span class="card-hotkey">${idx + 1}</span>
              <span class="card-badge">${escapeHtml(def.badge)}</span>
            </div>
            <div class="card-name">${escapeHtml(def.name)}</div>
            <div class="card-desc">${escapeHtml(def.description)}</div>
          </button>
        `;
      })
      .join('');

    consoleEl.innerHTML = `
      <div class="player-toolbar">
        <div class="player-vitals">
          <span class="player-tag">OPERATOR // YOU</span>
          <div class="seat-hp" aria-label="Player HP">${hpPips}</div>
          ${player?.gaslightGuard ? '<span class="relic-chip">GUARD AKTIF</span>' : ''}
        </div>

        <div class="bluff-bar" role="group" aria-label="Pilih Gertakan">
          <span class="bluff-caption">GERTAK:</span>
          ${bluffHtml}
        </div>
      </div>

      <div class="hand-row" aria-label="Kartu di Tangan">
        ${handHtml || '<div class="ticker-item">Tidak ada kartu.</div>'}
      </div>
    `;

    consoleEl.querySelectorAll<HTMLButtonElement>('.bluff-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = btn.dataset.bluff as BluffType | undefined;
        if (b) this.setBluff(b);
      });
    });

    consoleEl.querySelectorAll<HTMLButtonElement>('.card-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.uid;
        if (uid) this.handlePlayCard(uid);
      });
    });
  }

  private updateBluffButtons(): void {
    this.root.querySelectorAll<HTMLButtonElement>('.bluff-btn').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.bluff === this.selectedBluff);
    });
  }

  private updateModalLayer(): void {
    const layer = this.root.querySelector('#modal-layer');
    if (!layer) return;

    const s = this.state;

    if (s.phase === 'relic_draft') {
      const choicesHtml = s.relicChoices
        .map((id, idx) => {
          const r = RELICS[id];
          return `
            <button type="button" class="relic-card" data-relic="${id}">
              <span class="relic-tag">[${idx + 1}] ${escapeHtml(r.tag)}</span>
              <div class="relic-name">${escapeHtml(r.name)}</div>
              <div class="relic-desc">${escapeHtml(r.description)}</div>
            </button>
          `;
        })
        .join('');

      layer.innerHTML = `
        <div class="modal-backdrop">
          <section class="modal-box" role="dialog" aria-modal="true" aria-label="Pilih Relic">
            <div class="hazard-bar"></div>
            <div class="modal-body">
              <div>
                <h2 class="modal-title">LANTAI ${s.floor} AMAN — PILIH RELIC</h2>
                <p class="modal-sub">Pasang 1 modul eksperimental sebelum turun ke Lantai ${s.floor + 1}. (Shortcut: 1–3)</p>
              </div>
              <div class="relic-grid">${choicesHtml}</div>
            </div>
          </section>
        </div>
      `;

      layer.querySelectorAll<HTMLButtonElement>('.relic-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.relic as RelicId | undefined;
          if (id) this.handlePickRelic(id);
        });
      });
      return;
    }

    if (s.phase === 'floor_clear') {
      layer.innerHTML = `
        <div class="modal-backdrop">
          <section class="modal-box tritium" role="dialog" aria-modal="true">
            <div class="hazard-bar"></div>
            <div class="modal-body">
              <div>
                <h2 class="modal-title">LANTAI ${s.floor} SELESAI</h2>
                <p class="modal-sub">Reaktor distabilkan. Bersiap masuk Lantai ${s.floor + 1}.</p>
              </div>
              <div class="modal-actions">
                <button type="button" class="btn btn-primary" id="btn-next-floor">
                  LANJUT KE LANTAI ${s.floor + 1} ▶
                </button>
              </div>
            </div>
          </section>
        </div>
      `;
      layer.querySelector('#btn-next-floor')?.addEventListener('click', () => this.handleNextFloor());
      return;
    }

    if (s.phase === 'game_over' || s.phase === 'victory') {
      const isWin = s.phase === 'victory';
      const st = s.stats;
      const causeText =
        st.causeOfDeath ||
        (isWin
          ? 'Seluruh 5 lantai Sindikat berhasil ditaklukkan tanpa meleleh.'
          : 'Reaktor melewati ambang kritis di giliranmu.');

      layer.innerHTML = `
        <div class="modal-backdrop">
          <section class="modal-box ${isWin ? 'tritium' : 'crimson'}" role="dialog" aria-modal="true" aria-label="Run Autopsy">
            <div class="hazard-bar"></div>
            <div class="modal-body">
              <div>
                <h2 class="modal-title">${isWin ? '☢ VICTORY // CORE MASTERED' : '☠ MELTDOWN // RUN AUTOPSY'}</h2>
                <p class="modal-sub">Seed: ${escapeHtml(s.seed)}${s.isDaily ? ' (DAILY)' : ''} • Floor ${s.floor}/${s.maxFloors}</p>
              </div>

              <div class="autopsy-cause">
                <strong>DIAGNOSA:</strong> ${escapeHtml(causeText)}
              </div>

              <div class="autopsy-grid">
                <div class="autopsy-stat">
                  <span class="k">Final Score</span>
                  <span class="v">${s.score.toLocaleString('en-US')}</span>
                </div>
                <div class="autopsy-stat">
                  <span class="k">Peak Mult</span>
                  <span class="v">×${st.peakMultiplier.toFixed(1)}</span>
                </div>
                <div class="autopsy-stat">
                  <span class="k">Peak Heat</span>
                  <span class="v">${Math.round(st.peakHeat)}%</span>
                </div>
                <div class="autopsy-stat">
                  <span class="k">Turns</span>
                  <span class="v">${st.turnsSurvived}</span>
                </div>
                <div class="autopsy-stat">
                  <span class="k">Bluffs Pulled</span>
                  <span class="v">${st.bluffsPulled}</span>
                </div>
                <div class="autopsy-stat">
                  <span class="k">Lies Caught</span>
                  <span class="v">${st.liesCaught}</span>
                </div>
                <div class="autopsy-stat">
                  <span class="k">AIs Fried</span>
                  <span class="v">${st.aisFried}</span>
                </div>
                <div class="autopsy-stat">
                  <span class="k">Relics</span>
                  <span class="v">${s.relics.length}</span>
                </div>
              </div>

              <div class="modal-actions">
                <button type="button" class="btn btn-tritium" id="btn-share-result">
                  📋 COPY SHARE RESULT
                </button>
                <button type="button" class="btn btn-primary" id="btn-play-again">
                  ↻ PLAY AGAIN [R]
                </button>
                <button type="button" class="btn" id="btn-back-title">
                  TITLE
                </button>
              </div>
            </div>
          </section>
        </div>
      `;

      const shareBtn = layer.querySelector<HTMLButtonElement>('#btn-share-result');
      shareBtn?.addEventListener('click', () => {
        const text = this.engine.getShareText();
        navigator.clipboard?.writeText(text).catch(() => {});
        shareBtn.textContent = '✓ TERSALIN KE CLIPBOARD!';
        if (this.copiedTimerId !== null) window.clearTimeout(this.copiedTimerId);
        this.copiedTimerId = window.setTimeout(() => {
          if (shareBtn.isConnected) shareBtn.textContent = '📋 COPY SHARE RESULT';
        }, 1600);
      });

      layer.querySelector('#btn-play-again')?.addEventListener('click', () => {
        this.startNewRun(getRandomSeed(), false);
      });

      layer.querySelector('#btn-back-title')?.addEventListener('click', () => {
        this.openTitleScreen();
      });
      return;
    }

    layer.innerHTML = '';
  }
}

function escapeHtml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeAttr(str: string): string {
  return escapeHtml(str);
}

const rootEl = document.getElementById('app');
if (rootEl) {
  new LiarsReactorApp(rootEl);
}
