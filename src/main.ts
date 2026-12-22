import './style.css';
import { CARDS } from './cards';
import { ROLE_LIST } from './roles';
import { GameEngine } from './game';
import { SoundEngine } from './audio';
import { ReactorCanvas } from './reactorCanvas';
import { renderPortraitSvg } from './portraits';
import { getRandomSeed, getTodaySeed } from './rng';
import {
  UI_TEXT,
  getBluffOptions,
  getBossText,
  getCardText,
  getEncounterText,
  getRelicText,
  getRivalTitle,
  getRoleText,
  getTellLabel,
  loadLang,
  renderManualHtml,
  saveLang,
  translateDynamicText,
  type Lang,
} from './i18n';
import type {
  BluffType,
  CardCategory,
  CardInstance,
  GameEvent,
  GameState,
  RelicId,
  RoleId,
  Seat,
} from './types';

const AI_TURN_DELAY_MS = 650;

const CATEGORY_LABELS: Record<CardCategory, string> = {
  power: 'PWR',
  math: 'MATH',
  intel: 'INTL',
  sabotage: 'SABO',
  cult: 'CULT',
  curse: 'CURSE',
};

type ShopMode = 'browse' | 'upgrade' | 'burn';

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
  private showDeckModal = false;
  private showManualModal = false;
  private lang: Lang = loadLang();
  private shopMode: ShopMode = 'browse';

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

      if (key === 'h') {
        e.preventDefault();
        this.toggleManual();
        return;
      }

      if (key === 'm' && !this.showTitle) {
        this.toggleMute();
        return;
      }

      if (key === 'escape') {
        if (this.showManualModal) {
          this.showManualModal = false;
          this.syncManualOverlay();
          return;
        }
        if (this.showDeckModal) {
          this.showDeckModal = false;
          this.updateModalLayer();
          return;
        }
        if (this.state.phase === 'shop' && this.shopMode !== 'browse') {
          this.shopMode = 'browse';
          this.updateModalLayer();
          return;
        }
      }

      if (this.showManualModal || this.showTitle) return;

      const phase = this.state.phase;

      if (
        key === 'd' &&
        (phase === 'player_turn' || phase === 'ai_turn' || phase === 'shop' || phase === 'encounter')
      ) {
        e.preventDefault();
        this.showDeckModal = !this.showDeckModal;
        this.updateModalLayer();
        return;
      }

      if (this.showDeckModal) return;

      if (phase === 'role_select') {
        if (key >= '1' && key <= '5') {
          const role = ROLE_LIST[Number(key) - 1];
          if (role) {
            e.preventDefault();
            this.startRunWithRole(role.id);
          }
        }
        return;
      }

      if (phase === 'player_turn') {
        if (key >= '1' && key <= '9') {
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

      if (phase === 'encounter') {
        if (this.state.encounterOutcome) {
          if (key === 'enter' || key === ' ') {
            e.preventDefault();
            this.handleContinueAfterEncounter();
          }
        } else if (this.state.activeEncounter && key >= '1' && key <= '3') {
          const visible = this.getVisibleEncounterChoices();
          const picked = visible[Number(key) - 1];
          if (picked) {
            e.preventDefault();
            this.handleChooseEncounter(picked.id);
          }
        }
        return;
      }

      if (phase === 'game_over' || phase === 'victory') {
        if (key === 'r') {
          e.preventDefault();
          this.openRoleSelect(getRandomSeed(), false);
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

  private openTitleScreen(): void {
    this.clearAiTimer();
    this.runGeneration += 1;
    this.showTitle = true;
    this.showDeckModal = false;
    this.shopMode = 'browse';
    this.render();
  }

  private openRoleSelect(seed: string, isDaily: boolean): void {
    this.sound.unlock();
    this.clearAiTimer();
    this.runGeneration += 1;
    this.showTitle = false;
    this.showDeckModal = false;
    this.shopMode = 'browse';
    this.engine.openRoleSelect(seed, isDaily);
    this.render();
  }

  private startRunWithRole(roleId: RoleId): void {
    this.sound.unlock();
    this.clearAiTimer();
    this.runGeneration += 1;
    this.showTitle = false;
    this.showDeckModal = false;
    this.shopMode = 'browse';
    this.selectedBluff = 'none';
    this.gaslightSeatId = null;
    this.lastMultiplier = 1;

    this.engine.startRun(roleId, this.state.seed, this.state.isDaily);
    this.sound.playRelic();
    this.render();
    this.syncAudioAndCanvas([]);
    this.scheduleAiIfNeeded();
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
    this.selectedBluff = 'none';
    this.shopMode = 'browse';

    this.render();
    this.processEvents(events);
    this.syncAudioAndCanvas(events);
    this.scheduleAiIfNeeded();
  }

  private handleChooseEncounter(choiceId: string): void {
    if (this.state.phase !== 'encounter' || this.state.encounterOutcome) return;
    this.sound.unlock();
    this.engine.chooseEncounter(choiceId);
    this.sound.playCard('intel');
    this.render();
    this.syncAudioAndCanvas([]);
  }

  private handleContinueAfterEncounter(): void {
    if (this.state.phase !== 'encounter') return;
    this.sound.unlock();
    this.engine.continueAfterEncounter();
    this.shopMode = 'browse';
    this.sound.playCard('math');
    this.render();
    this.syncAudioAndCanvas([]);
    this.scheduleAiIfNeeded();
  }

  private handleBuyShopCard(index: number): void {
    if (this.state.phase !== 'shop') return;
    this.sound.unlock();
    if (this.engine.buyShopCard(index)) {
      this.sound.playRelic();
      this.render();
    }
  }

  private handleBuyShopRelic(index: number): void {
    if (this.state.phase !== 'shop') return;
    this.sound.unlock();
    if (this.engine.buyShopRelic(index)) {
      this.sound.playRelic();
      this.render();
    }
  }

  private handleUpgradeCard(uid: string): void {
    if (this.state.phase !== 'shop') return;
    this.sound.unlock();
    if (this.engine.upgradeDeckCard(uid)) {
      this.sound.playMultiplier(4);
      this.shopMode = 'browse';
      this.render();
    }
  }

  private handleBurnCard(uid: string): void {
    if (this.state.phase !== 'shop') return;
    this.sound.unlock();
    if (this.engine.burnDeckCard(uid)) {
      this.sound.playVent();
      this.shopMode = 'browse';
      this.render();
    }
  }

  private handleHealAtShop(): void {
    if (this.state.phase !== 'shop') return;
    this.sound.unlock();
    if (this.engine.healAtShop()) {
      this.sound.playRelic();
      this.render();
    }
  }

  private handleLeaveShop(): void {
    if (this.state.phase !== 'shop') return;
    this.sound.unlock();
    this.shopMode = 'browse';
    this.showDeckModal = false;
    const events = this.engine.leaveShop();
    this.selectedBluff = 'none';
    this.render();
    this.processEvents(events);
    this.syncAudioAndCanvas(events);
    this.scheduleAiIfNeeded();
  }

  private handleEnterEndless(): void {
    if (this.state.phase !== 'victory') return;
    this.sound.unlock();
    const events = this.engine.enterEndless();
    this.selectedBluff = 'none';
    this.sound.playMultiplier(6);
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
          if (cardId === 'vent_15' || cardId === 'thermal_vent_heavy' || cardId === 'emergency_scram') {
            this.sound.playVent();
          } else {
            this.sound.playCard(cat);
          }

          if (ev.deltaHeat !== undefined && ev.deltaHeat !== 0) {
            const sign = ev.deltaHeat > 0 ? '+' : '';
            const color = ev.deltaHeat > 0 ? '#ffb000' : '#39ff14';
            this.reactorCanvas?.triggerPulse(`${sign}${ev.deltaHeat}%`, color, ev.dramatic ? 0.95 : 0.55);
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

        case 'boss_rule': {
          this.sound.playGaslight();
          this.reactorCanvas?.triggerPulse('ANOMALY!', '#ff2a2a', 0.9);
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
    const critical = s.heat >= s.knownMin - 10 || heatRatio >= 0.78 || s.gaugeBlackout;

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

    if (this.state.phase === 'role_select') {
      this.destroyCanvas();
      this.sound.updateGeiger(0, false);
      this.renderRoleSelectScreen();
      return;
    }

    if (!this.tableMounted) {
      this.mountTableShell();
    }

    this.updateHud();
    this.updateBossBanner();
    this.updateAiSeats();
    this.updateTelemetryAndTicker();
    this.updatePlayerConsole();
    this.updateModalLayer();
  }

  private toggleLang(): void {
    this.lang = this.lang === 'id' ? 'en' : 'id';
    saveLang(this.lang);
    this.render();
    this.syncManualOverlay();
  }

  private toggleManual(): void {
    this.showManualModal = !this.showManualModal;
    this.syncManualOverlay();
  }

  private syncManualOverlay(): void {
    const existing = document.getElementById('manual-overlay-root');
    if (!this.showManualModal) {
      existing?.remove();
      return;
    }

    const host = existing ?? document.createElement('div');
    host.id = 'manual-overlay-root';
    const isEn = this.lang === 'en';
    host.innerHTML = `
      <div class="modal-backdrop" id="manual-backdrop">
        <section class="modal-box wide steel-plate" role="dialog" aria-modal="true" aria-label="Field Manual">
          <div class="hazard-bar"></div>
          <div class="modal-body">
            <div class="modal-header-row">
              <div>
                <h2 class="modal-title">☢ ${isEn ? 'FIELD MANUAL // UNIT-04' : 'MANUAL OPERASI // UNIT-04'}</h2>
                <p class="modal-sub">${
                  isEn
                    ? 'Everything you need to survive 16 sectors, manipulate Syndicate AIs, and break the math.'
                    : 'Panduan lengkap bertahan 16 sektor, memanipulasi AI Sindikat, dan merakit kombo kartu.'
                }</p>
              </div>
              <div style="display:flex;gap:6px;align-items:center;">
                <button type="button" class="btn btn-sm lang-toggle" id="btn-manual-lang">${
                  isEn ? '🌐 EN → ID' : '🌐 ID → EN'
                }</button>
                <button type="button" class="btn btn-sm" id="btn-close-manual">${UI_TEXT[this.lang].closeEsc}</button>
              </div>
            </div>
            ${renderManualHtml(this.lang)}
          </div>
        </section>
      </div>
    `;

    if (!existing) {
      document.body.appendChild(host);
    }

    host.querySelector('#btn-close-manual')?.addEventListener('click', () => {
      this.showManualModal = false;
      this.syncManualOverlay();
    });
    host.querySelector('#btn-manual-lang')?.addEventListener('click', () => {
      this.toggleLang();
    });
    host.querySelector('#manual-backdrop')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        this.showManualModal = false;
        this.syncManualOverlay();
      }
    });
  }

  private renderTitleScreen(): void {
    const todaySeed = getTodaySeed();
    const tr = UI_TEXT[this.lang];
    this.root.innerHTML = `
      <main class="title-screen">
        <section class="title-panel steel-plate" aria-label="Liar's Reactor Title">
          <div class="hazard-bar"></div>
          <div class="title-body">
            <div class="title-eyebrow">
              <span><span class="live-dot"></span>SECTOR-04 // CONTAINMENT TERMINAL</span>
              <div class="title-top-controls">
                <button type="button" class="btn btn-sm lang-toggle" id="btn-title-lang" title="Switch Language (ID / EN)">
                  🌐 ${this.lang.toUpperCase()}
                </button>
                <button type="button" class="btn btn-sm" id="btn-title-manual" title="Field Manual [H]">
                  ${tr.manualBtn} [H]
                </button>
              </div>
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
                <h1 class="title-heading">
                  LIAR'S REACTOR<span class="title-version-tag">v2.0</span>
                </h1>
                <p class="title-sub">${tr.subtitle}</p>
              </div>
            </div>

            <ol class="title-rules">
              <li>
                <span class="rule-num">01</span>
                <span>${tr.rule1}</span>
              </li>
              <li>
                <span class="rule-num">02</span>
                <span>${tr.rule2}</span>
              </li>
              <li>
                <span class="rule-num">03</span>
                <span>${tr.rule3}</span>
              </li>
            </ol>

            <div class="title-actions">
              <button type="button" class="btn btn-primary" id="btn-play-run">
                ${tr.playRun}
              </button>
              <button type="button" class="btn btn-tritium" id="btn-daily-run">
                ${tr.dailySeed} (${escapeHtml(todaySeed)})
              </button>
            </div>

            <div class="title-seed-row">
              <label for="custom-seed-input">${tr.customSeedLabel}</label>
              <input
                id="custom-seed-input"
                class="seed-input"
                type="text"
                maxlength="24"
                placeholder="${tr.customSeedPlaceholder}"
                autocomplete="off"
                spellcheck="false"
              />
              <button type="button" class="btn btn-sm" id="btn-custom-run">${tr.loadBtn}</button>
            </div>
          </div>
          <div class="hazard-bar"></div>
        </section>
      </main>
    `;

    this.root.querySelector('#btn-title-lang')?.addEventListener('click', () => this.toggleLang());
    this.root.querySelector('#btn-title-manual')?.addEventListener('click', () => this.toggleManual());

    this.root.querySelector('#btn-play-run')?.addEventListener('click', () => {
      this.openRoleSelect(getRandomSeed(), false);
    });

    this.root.querySelector('#btn-daily-run')?.addEventListener('click', () => {
      this.openRoleSelect(getTodaySeed(), true);
    });

    const input = this.root.querySelector<HTMLInputElement>('#custom-seed-input');
    const loadCustom = () => {
      const val = input?.value.trim().toUpperCase();
      this.openRoleSelect(val || getRandomSeed(), false);
    };
    this.root.querySelector('#btn-custom-run')?.addEventListener('click', loadCustom);
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') loadCustom();
    });
  }

  private renderRoleSelectScreen(): void {
    const s = this.state;
    const tr = UI_TEXT[this.lang];
    const cardsHtml = ROLE_LIST.map((rawRole, idx) => {
      const role = getRoleText(rawRole.id, this.lang);
      const startRelic = getRelicText(role.startingRelic, this.lang);
      const sigCardsHtml = role.signatureCards
        .map((cid) => `<span class="role-chip">${escapeHtml(getCardText(cid, false, this.lang).name)}</span>`)
        .join('');

      return `
        <button
          type="button"
          class="role-card steel-plate"
          data-role-id="${role.id}"
          style="--role-accent: ${role.accentColor}"
        >
          <div class="role-card-top">
            <span class="role-archetype">${escapeHtml(role.archetype)}</span>
            <span class="role-hotkey">[${idx + 1}]</span>
          </div>

          <h2 class="role-name">${escapeHtml(role.name)}</h2>
          <p class="role-tagline">“${escapeHtml(role.tagline)}”</p>

          <div class="role-stats-row">
            <span class="role-stat-pill hp">♥ ${role.startingHp} HP</span>
            <span class="role-stat-pill cr">₵ ${role.startingCredits}</span>
          </div>

          <div class="role-passive-box">
            <span class="role-passive-name">${tr.passiveLabel}: ${escapeHtml(role.passiveName)}</span>
            <span class="role-passive-desc">${escapeHtml(role.passiveDesc)}</span>
          </div>

          <div class="role-loadout">
            <span class="role-loadout-label">${tr.startRelicLabel} &amp; ${tr.startCardsLabel}</span>
            <div class="role-chips">
              <span class="role-chip relic" title="${escapeAttr(startRelic.desc)}">★ ${escapeHtml(startRelic.name)}</span>
              ${sigCardsHtml}
            </div>
          </div>

          <div class="role-cta">${tr.deployRole} ▶</div>
        </button>
      `;
    }).join('');

    this.root.innerHTML = `
      <main class="role-select-screen">
        <header class="role-select-header steel-plate">
          <div>
            <h1 class="role-select-title">${tr.roleSelectTitle}</h1>
            <p class="role-select-sub">
              SEED: <strong>${escapeHtml(s.seed)}</strong>${s.isDaily ? ' (DAILY)' : ''} • ${tr.roleSelectSub}
            </p>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="btn btn-sm lang-toggle" id="btn-role-lang">🌐 ${this.lang.toUpperCase()}</button>
            <button type="button" class="btn btn-sm" id="btn-role-manual">${tr.manualBtn} [H]</button>
            <button type="button" class="btn btn-sm" id="btn-role-back">${tr.backTitle}</button>
          </div>
        </header>

        <section class="role-grid" aria-label="Select Operator Role">
          ${cardsHtml}
        </section>
      </main>
    `;

    this.root.querySelector('#btn-role-lang')?.addEventListener('click', () => this.toggleLang());
    this.root.querySelector('#btn-role-manual')?.addEventListener('click', () => this.toggleManual());
    this.root.querySelector('#btn-role-back')?.addEventListener('click', () => {
      this.openTitleScreen();
    });

    this.root.querySelectorAll<HTMLButtonElement>('.role-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rid = btn.dataset.roleId as RoleId | undefined;
        if (rid) this.startRunWithRole(rid);
      });
    });
  }

  private mountTableShell(): void {
    this.root.innerHTML = `
      <div class="flash-overlay" id="flash-overlay"></div>
      <div class="table-shell">
        <header class="top-hud steel-plate" id="top-hud"></header>
        <div id="boss-banner-slot"></div>
        <section class="ai-row" id="ai-row" aria-label="Syndicate AI Seats"></section>
        <main class="center-bay">
          <aside class="telemetry-panel steel-plate" id="telemetry-panel"></aside>
          <section class="reactor-stage" id="reactor-stage">
            <span class="reactor-corner-tag" id="reactor-corner-tag">CORE // RBMK-X</span>
            <span class="reactor-spoof-tag" id="spoof-tag" hidden>GAUGE SPOOFED</span>
            <div class="reactor-blackout-mask" id="blackout-mask" hidden>
              <span class="bo-val">??%</span>
              <span class="bo-sub">SIGNAL BLACKOUT</span>
            </div>
            <canvas id="reactor-canvas"></canvas>
          </section>
          <aside class="ticker-panel steel-plate">
            <div class="panel-title">
              <span id="event-log-title">${UI_TEXT[this.lang].eventLog}</span>
              <span id="turn-counter">T-0</span>
            </div>
            <div class="ticker-list" id="ticker-list"></div>
          </aside>
        </main>
        <footer class="player-console steel-plate" id="player-console"></footer>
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
    const tr = UI_TEXT[this.lang];
    const isEn = this.lang === 'en';
    const role = getRoleText(s.roleId, this.lang);
    const relicsHtml =
      s.relics.length > 0
        ? s.relics
            .map((id) => {
              const r = getRelicText(id, this.lang);
              return `<span class="relic-chip" title="${escapeAttr(`${r.name}: ${r.desc}`)}">${escapeHtml(r.tag)}</span>`;
            })
            .join('')
        : '<span class="relic-empty">NO RELICS</span>';

    const floorPrefix = isEn ? 'F' : 'L';
    const floorPill = s.endlessMode
      ? `<div class="hud-pill hud-endless-badge"><span class="hud-label">${tr.endless}</span><span class="hud-val">${floorPrefix}-${s.floor}</span></div>`
      : `<div class="hud-pill"><span class="hud-label">${tr.sector}</span><span class="hud-val amber">${s.floor}/${s.maxFloors}</span></div>`;

    hud.innerHTML = `
      <div class="hud-group">
        ${floorPill}
        <div
          class="hud-pill hud-role-badge"
          style="--role-accent: ${role.accentColor}"
          title="${escapeAttr(`${role.name} — ${role.passiveName}: ${role.passiveDesc}`)}"
        >
          <span>${escapeHtml(role.name)}</span>
        </div>
        <div class="hud-pill hud-credits" title="${isEn ? 'Black Market Credits' : 'Credits Pasar Gelap'}">
          <span class="hud-label">₵</span>
          <span class="hud-val gold">${s.credits}</span>
        </div>
        <div class="hud-pill">
          <span class="hud-label">${tr.score}</span>
          <span class="hud-val tritium">${s.score.toLocaleString('en-US')}</span>
        </div>
        <div class="hud-pill hud-mult">
          <span class="hud-label">${tr.mult}</span>
          <span class="hud-val">×${s.multiplier.toFixed(1)}</span>
        </div>
        <button type="button" class="hud-pill hud-seed" id="btn-copy-seed" title="${isEn ? 'Click to copy seed' : 'Klik untuk salin seed'}">
          <span class="hud-label">${s.isDaily ? 'DAILY' : 'SEED'}</span>
          <span class="hud-val">${escapeHtml(s.seed)}</span>
        </button>
      </div>

      <div class="hud-group">
        <div class="relic-strip" aria-label="Active Relics">${relicsHtml}</div>
        <button type="button" class="btn btn-sm" id="btn-deck-view" title="Master Deck [D]">
          🃏 ${UI_TEXT[this.lang].deckBtn} (${s.masterDeck.length}) [D]
        </button>
        <button type="button" class="btn btn-sm" id="btn-manual" title="Field Manual [H]">
          ? [H]
        </button>
        <button type="button" class="btn btn-sm lang-toggle" id="btn-hud-lang" title="Switch Language (ID / EN)">
          ${this.lang.toUpperCase()}
        </button>
        <button type="button" class="btn btn-sm" id="btn-mute" title="Toggle Audio [M]">
          ${this.sound.muted ? '🔇' : '🔊'}
        </button>
        <button type="button" class="btn btn-sm" id="btn-restart" title="New Run">
          ↻ ${UI_TEXT[this.lang].newBtn}
        </button>
        <button type="button" class="btn btn-sm" id="btn-menu" title="Title Screen">
          ☰
        </button>
      </div>
    `;

    hud.querySelector('#btn-deck-view')?.addEventListener('click', () => {
      this.showDeckModal = !this.showDeckModal;
      this.updateModalLayer();
    });
    hud.querySelector('#btn-manual')?.addEventListener('click', () => this.toggleManual());
    hud.querySelector('#btn-hud-lang')?.addEventListener('click', () => this.toggleLang());
    hud.querySelector('#btn-mute')?.addEventListener('click', () => this.toggleMute());
    hud.querySelector('#btn-restart')?.addEventListener('click', () => {
      this.openRoleSelect(getRandomSeed(), false);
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

  private updateBossBanner(): void {
    const slot = this.root.querySelector('#boss-banner-slot');
    const stage = this.root.querySelector('#reactor-stage');
    const cornerTag = this.root.querySelector('#reactor-corner-tag');
    if (!slot) return;

    const boss = this.state.bossAnomaly;
    stage?.classList.toggle('boss-active', Boolean(boss));

    if (!boss) {
      slot.innerHTML = '';
      if (cornerTag) cornerTag.textContent = 'CORE // RBMK-X';
      return;
    }

    const bossText = getBossText(boss.id, this.lang);
    if (cornerTag) cornerTag.textContent = `ANOMALY // ${bossText.name}`;
    slot.innerHTML = `
      <div class="boss-banner" role="alert" title="${escapeAttr(`${bossText.name} — ${bossText.ruleDesc}`)}">
        <span class="boss-banner-tag">☢ BOSS ANOMALY</span>
        <span class="boss-banner-name">${escapeHtml(bossText.name)}</span>
        <span class="boss-banner-rule"><strong>${escapeHtml(bossText.ruleTitle)}:</strong> ${escapeHtml(bossText.ruleDesc)}</span>
      </div>
    `;
  }

  private updateMuteButton(): void {
    const btn = this.root.querySelector('#btn-mute');
    if (btn) {
      btn.textContent = this.sound.muted ? '🔇' : '🔊';
    }
  }

  private updateAiSeats(): void {
    const row = this.root.querySelector('#ai-row');
    if (!row) return;

    const s = this.state;
    const tr = UI_TEXT[this.lang];
    const isEn = this.lang === 'en';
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
        const rawSpeech = seat.speech?.trim();
        const speechText = rawSpeech
          ? translateDynamicText(rawSpeech, this.lang)
          : seat.alive
            ? '...'
            : isEn
              ? 'OFFLINE — FRIED'
              : 'OFFLINE — HANGUS';
        const isotopeBadge =
          seat.plantedIsotopes > 0
            ? `<span class="isotope-tag" title="${isEn ? 'Planted Isotope Bomb (+15% heat each turn)' : 'Bom Isotop tertanam (+15% panas tiap gilirannya)'}">☢×${seat.plantedIsotopes}</span>`
            : '';

        return `
          <article
            class="seat-card steel-plate ${isActive ? 'active' : ''} ${!seat.alive ? 'fried' : ''} ${isGaslight ? 'gaslight-flash' : ''}"
            data-tell="${seat.tell}"
            data-seat-id="${seat.id}"
          >
            ${seat.gaslightGuard ? '<span class="guard-tag">SHIELD</span>' : ''}
            <div class="seat-portrait-wrap" aria-hidden="true">${svg}</div>
            <div class="seat-info">
              <div class="seat-header">
                <div class="seat-name-wrap">
                  <span class="seat-name">${escapeHtml(seat.name)}</span>
                  <span class="seat-role">${escapeHtml(getRivalTitle(archetype, this.lang))}</span>
                </div>
                <div class="seat-hp" aria-label="HP ${seat.hp}/${seat.maxHp}">${hpPips}</div>
              </div>

              <div class="seat-meters">
                <div class="grudge-bar-wrap" title="${isEn ? `AI Grudge Level: ${grudgePct}%` : `Tingkat Dendam AI: ${grudgePct}%`}">
                  <span class="grudge-label">${tr.grudgeLabel} ${grudgePct}%</span>
                  <div class="grudge-track">
                    <div class="grudge-fill ${grudgePct >= 60 ? 'high' : ''}" style="width: ${grudgePct}%"></div>
                  </div>
                </div>
                ${isotopeBadge}
                <span class="tell-badge" data-tell="${seat.tell}">${getTellLabel(seat.tell, this.lang)}</span>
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
    const eventLogTitle = this.root.querySelector('#event-log-title');
    const turnCounter = this.root.querySelector('#turn-counter');
    const spoofTag = this.root.querySelector<HTMLElement>('#spoof-tag');
    const blackoutMask = this.root.querySelector<HTMLElement>('#blackout-mask');
    const s = this.state;
    const tr = UI_TEXT[this.lang];

    if (eventLogTitle) {
      eventLogTitle.textContent = tr.eventLog;
    }

    if (spoofTag) {
      spoofTag.hidden = s.falseGaugeOffset === 0;
      if (s.falseGaugeOffset !== 0) {
        const sign = s.falseGaugeOffset > 0 ? '+' : '';
        spoofTag.textContent = `${tr.aiGaugeLabel} ${sign}${s.falseGaugeOffset}%`;
      }
    }

    if (blackoutMask) {
      blackoutMask.hidden = !s.gaugeBlackout;
    }

    if (telemetry) {
      const estMid = (s.knownMin + s.knownMax) / 2;
      const ratio = s.heat / Math.max(60, estMid);
      const heatClass = s.gaugeBlackout ? 'crit' : ratio >= 0.85 ? 'crit' : ratio >= 0.62 ? 'warn' : '';
      const activeSeat = s.seats[s.activeSeatIndex];
      const isPlayerTurn = s.phase === 'player_turn';
      const dirLabel = s.direction === 1 ? tr.dirCw : tr.dirCcw;

      const rangeKnown = s.knownMax - s.knownMin <= 34;
      const thresholdText = rangeKnown
        ? `${s.knownMin}%–${s.knownMax}%`
        : `? (${s.knownMin}–${s.knownMax}%)`;

      const turnText = isPlayerTurn
        ? tr.yourTurn
        : s.phase === 'ai_turn'
          ? `⏳ ${activeSeat?.name ?? 'AI'} ${tr.aiThinking}`
          : s.phase.toUpperCase().replace('_', ' ');

      const heatReadout = s.gaugeBlackout ? '??%' : `${Math.round(s.heat)}%`;

      telemetry.innerHTML = `
        <div class="panel-title">
          <span>CORE TELEMETRY</span>
          <span>${tr.drawLabel} ${s.playerDraw.length} / ${tr.discLabel} ${s.playerDiscard.length}</span>
        </div>

        <div class="heat-readout-box ${s.gaugeBlackout ? 'blackout' : ''}">
          <span class="hud-label">${s.gaugeBlackout ? 'GAUGE BLACKOUT!' : tr.heatLabel}</span>
          <div class="heat-number ${heatClass}">${heatReadout}</div>
        </div>

        <div class="telemetry-row">
          <span class="hud-label">${tr.thresholdLabel}</span>
          <span class="hud-val ${rangeKnown ? 'tritium' : 'amber'}">${thresholdText}</span>
        </div>

        <div class="telemetry-row">
          <span class="hud-label">${tr.dirLabel}</span>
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
      const recent = s.eventLog.slice(-16).reverse();
      ticker.innerHTML =
        recent.length > 0
          ? recent
              .map((ev) => `<div class="ticker-item type-${ev.type}">${escapeHtml(translateDynamicText(ev.text, this.lang))}</div>`)
              .join('')
          : `<div class="ticker-item">${this.lang === 'en' ? 'Reactor online. Play a card or bluff your rivals.' : 'Reaktor aktif. Pilih kartu atau gertak lawan.'}</div>`;
    }
  }

  private renderCardButtonHtml(inst: CardInstance, idx: number | null, disabled: boolean): string {
    const def = CARDS[inst.id];
    const isUpgraded = Boolean(inst.upgraded);
    const badge = isUpgraded ? def.upgradedBadge : def.badge;
    const cardText = getCardText(inst.id, isUpgraded, this.lang);
    const classes = [
      'card-btn',
      isUpgraded ? 'card-upgraded' : '',
      def.isCurse ? 'card-curse' : '',
    ]
      .filter(Boolean)
      .join(' ');

    const flagsHtml = [
      isUpgraded ? '<span class="card-plus-tag">+UPG</span>' : '',
      def.exhaust ? '<span class="card-exhaust-tag">EXHAUST</span>' : '',
      def.isCurse ? `<span class="card-curse-tag">${this.lang === 'en' ? 'CURSE' : 'KUTUKAN'}</span>` : '',
    ]
      .filter(Boolean)
      .join('');

    return `
      <button
        type="button"
        class="${classes}"
        data-cat="${def.category}"
        data-uid="${inst.uid}"
        ${disabled ? 'disabled' : ''}
      >
        <div class="card-top">
          <div class="card-top-left">
            ${idx !== null ? `<span class="card-hotkey">${idx + 1}</span>` : ''}
            <span class="card-cat-dot">${CATEGORY_LABELS[def.category]}</span>
          </div>
          <span class="card-badge">${escapeHtml(badge)}</span>
        </div>
        <div class="card-name">${escapeHtml(cardText.name)}</div>
        <div class="card-desc">${escapeHtml(cardText.desc)}</div>
        ${flagsHtml ? `<div class="card-flags">${flagsHtml}</div>` : ''}
      </button>
    `;
  }

  private updatePlayerConsole(): void {
    const consoleEl = this.root.querySelector('#player-console');
    if (!consoleEl) return;

    const s = this.state;
    const tr = UI_TEXT[this.lang];
    const player = this.getPlayerSeat();
    const role = getRoleText(s.roleId, this.lang);
    const canPlay = s.phase === 'player_turn' && Boolean(player?.alive);

    const hpPips = player
      ? Array.from({ length: player.maxHp }, (_, idx) => {
          const alivePip = idx < player.hp;
          return `<span class="hp-pip player-pip ${alivePip ? '' : 'lost'}"></span>`;
        }).join('')
      : '';

    const bluffOpts = getBluffOptions(this.lang);
    const activeBluffOpt = bluffOpts.find((o) => o.id === this.selectedBluff) ?? bluffOpts[0];
    const bluffHtml = bluffOpts.map((opt) => {
      const sel = this.selectedBluff === opt.id ? 'selected' : '';
      return `
        <button
          type="button"
          class="bluff-btn ${sel}"
          data-bluff="${opt.id}"
          title="${escapeAttr(opt.hint)}"
          ${canPlay ? '' : 'disabled'}
        >
          ${opt.label} <span style="opacity:0.65">[${opt.key}]</span>
        </button>
      `;
    }).join('');

    const hand = player?.hand ?? [];
    const handCols = Math.max(4, Math.min(6, hand.length || 4));
    const handHtml = hand.map((inst, idx) => this.renderCardButtonHtml(inst, idx, !canPlay)).join('');

    consoleEl.innerHTML = `
      <div class="player-toolbar">
        <div class="player-vitals">
          <span class="player-tag" style="color: ${role.accentColor}">${escapeHtml(role.name.toUpperCase())}</span>
          <div class="seat-hp" aria-label="Player HP">${hpPips}</div>
          ${player?.gaslightGuard ? `<span class="relic-chip">${tr.guardActive}</span>` : ''}
          ${player && player.plantedIsotopes > 0 ? `<span class="isotope-tag">☢×${player.plantedIsotopes}</span>` : ''}
        </div>

        <div class="bluff-bar" role="group" aria-label="Bluff Controls">
          <span class="bluff-caption" title="${escapeAttr(activeBluffOpt.hint)}">${tr.bluffCaption}</span>
          ${bluffHtml}
        </div>
      </div>

      <div class="hand-row" style="--hand-cols: ${handCols}" aria-label="Player Hand">
        ${handHtml || `<div class="ticker-item">${tr.noCards}</div>`}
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

  private getVisibleEncounterChoices() {
    const enc = this.state.activeEncounter;
    if (!enc) return [];
    return enc.choices.filter((c) => !c.requiredRole || c.requiredRole === this.state.roleId);
  }

  private updateModalLayer(): void {
    const layer = this.root.querySelector('#modal-layer');
    if (!layer) return;

    const s = this.state;

    // 1. Deck Viewer Modal [D] takes top priority when open
    if (this.showDeckModal) {
      this.renderDeckModal(layer);
      return;
    }

    // 2. Relic Draft (Boss Clear)
    if (s.phase === 'relic_draft') {
      const tr = UI_TEXT[this.lang];
      const isEn = this.lang === 'en';
      const choicesHtml = s.relicChoices
        .map((id, idx) => {
          const r = getRelicText(id, this.lang);
          return `
            <button type="button" class="relic-card" data-relic="${id}">
              <span class="relic-tag">[${idx + 1}] ${escapeHtml(r.tag)}</span>
              <div class="relic-name">${escapeHtml(r.name)}</div>
              <div class="relic-desc">${escapeHtml(r.desc)}</div>
            </button>
          `;
        })
        .join('');

      layer.innerHTML = `
        <div class="modal-backdrop">
          <section class="modal-box steel-plate" role="dialog" aria-modal="true" aria-label="${escapeAttr(tr.relicDraftTitle)}">
            <div class="hazard-bar"></div>
            <div class="modal-body">
              <div>
                <h2 class="modal-title">${isEn ? `☢ SECTOR ${s.floor} BOSS CLEARED — ${tr.relicDraftTitle}` : `☢ BOSS SEKTOR ${s.floor} TUMBANG — PILIH RELIC`}</h2>
                <p class="modal-sub">${tr.relicDraftSub} (Shortcut: 1–3)</p>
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

    // 3. Text-RPG Encounter Modal
    if (s.phase === 'encounter' && s.activeEncounter) {
      this.renderEncounterModal(layer);
      return;
    }

    // 4. Black Market Shop Modal
    if (s.phase === 'shop' && s.shop) {
      this.renderShopModal(layer);
      return;
    }

    // 5. Victory / Game Over Autopsy Modal
    if (s.phase === 'game_over' || s.phase === 'victory') {
      this.renderEndModal(layer);
      return;
    }

    layer.innerHTML = '';
  }

  private renderDeckModal(layer: Element): void {
    const s = this.state;
    const tr = UI_TEXT[this.lang];
    const isEn = this.lang === 'en';
    const curses = s.masterDeck.filter((c) => CARDS[c.id].isCurse).length;
    const upgraded = s.masterDeck.filter((c) => c.upgraded).length;
    const cardsHtml = s.masterDeck.map((inst) => this.renderCardButtonHtml(inst, null, false)).join('');

    layer.innerHTML = `
      <div class="modal-backdrop" id="deck-backdrop">
        <section class="modal-box wide steel-plate" role="dialog" aria-modal="true" aria-label="${escapeAttr(tr.deckViewerTitle)}">
          <div class="hazard-bar"></div>
          <div class="modal-body">
            <div class="modal-header-row">
              <div>
                <h2 class="modal-title">${tr.deckViewerTitle} (${s.masterDeck.length} ${isEn ? 'CARDS' : 'KARTU'})</h2>
                <p class="modal-sub">
                  ${tr.deckUpgradedCount} (+): <strong style="color:var(--gold)">${upgraded}</strong> •
                  ${tr.deckCurseCount}: <strong style="color:var(--curse)">${curses}</strong> •
                  Draw Pile: <strong>${s.playerDraw.length}</strong> • Discard: <strong>${s.playerDiscard.length}</strong>
                </p>
              </div>
              <button type="button" class="btn btn-sm" id="btn-close-deck">${tr.closeEsc}</button>
            </div>
            <div class="deck-grid">${cardsHtml}</div>
          </div>
        </section>
      </div>
    `;

    layer.querySelector('#btn-close-deck')?.addEventListener('click', () => {
      this.showDeckModal = false;
      this.updateModalLayer();
    });
    layer.querySelector('#deck-backdrop')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        this.showDeckModal = false;
        this.updateModalLayer();
      }
    });
  }

  private renderEncounterModal(layer: Element): void {
    const s = this.state;
    const tr = UI_TEXT[this.lang];
    const isEn = this.lang === 'en';
    const enc = getEncounterText(s.activeEncounter!, this.lang);
    const outcome = s.encounterOutcome;
    const isDecon = enc.id === 'decon_bay';

    if (outcome) {
      const effectsHtml = outcome.effects
        .map((rawEff) => {
          const eff = translateDynamicText(rawEff, this.lang);
          const lower = eff.toLowerCase();
          const isNeg = eff.includes('-1 HP') || lower.includes('kutukan') || lower.includes('curse') || lower.includes('grudge');
          return `<span class="outcome-effect-chip ${isNeg ? 'negative' : ''}">${escapeHtml(eff)}</span>`;
        })
        .join('');

      layer.innerHTML = `
        <div class="modal-backdrop">
          <section class="modal-box tritium ${isDecon ? 'decon-bay' : ''} steel-plate" role="dialog" aria-modal="true" aria-label="${isEn ? 'Encounter Outcome' : 'Hasil Encounter'}">
            <div class="hazard-bar ${isDecon ? 'tritium' : ''}"></div>
            <div class="modal-body">
              ${isDecon ? `<div class="decon-banner">✚ DECONTAMINATION BAY // ${isEn ? 'HEAL FLOOR' : 'LANTAI HEAL'}</div>` : ''}
              <div class="modal-header-row">
                <div>
                  <h2 class="modal-title">${escapeHtml(translateDynamicText(outcome.title, this.lang))}</h2>
                  <p class="modal-sub">${escapeHtml(enc.sectorTag)} • ${isDecon ? (isEn ? 'DECONTAMINATION COMPLETE' : 'DEKONTAMINASI SELESAI') : (isEn ? 'EXPEDITION OUTCOME' : 'HASIL EKSPEDISI')}</p>
                </div>
                <span class="hud-pill hud-credits"><span class="hud-label">₵</span><span class="hud-val gold">${s.credits}</span></span>
              </div>

              <div class="encounter-terminal">
                <div class="encounter-sector">${isEn ? '// SECTOR TRANSMISSION LOG' : '// LOG TRANSMISI SEKTOR'}</div>
                <p class="encounter-story">${escapeHtml(translateDynamicText(outcome.resultText, this.lang))}</p>
              </div>

              ${effectsHtml ? `<div class="outcome-effects">${effectsHtml}</div>` : ''}

              <div class="modal-actions">
                <button type="button" class="btn ${isDecon ? 'btn-tritium' : 'btn-primary'}" id="btn-enc-continue">
                  ${isEn ? `${tr.encounterContinueBtn} [ENTER]` : isDecon ? 'LANJUT KE PASAR GELAP ▶ [ENTER]' : 'MASUK PASAR GELAP ▶ [ENTER]'}
                </button>
              </div>
            </div>
          </section>
        </div>
      `;

      layer.querySelector('#btn-enc-continue')?.addEventListener('click', () => {
        this.handleContinueAfterEncounter();
      });
      return;
    }

    const visibleChoices = this.getVisibleEncounterChoices().map(
      (c) => enc.choices.find((ec) => ec.id === c.id) ?? c
    );
    const choicesHtml = visibleChoices
      .map((choice, idx) => {
        const isRoleBonus = choice.requiredRole === s.roleId;
        return `
          <button
            type="button"
            class="encounter-choice-btn ${isRoleBonus ? 'role-bonus' : ''}"
            data-choice-id="${choice.id}"
          >
            <div class="encounter-choice-head">
              <span class="encounter-choice-label">[${idx + 1}] ${escapeHtml(choice.label)}</span>
              ${isRoleBonus ? '<span class="role-bonus-tag">★ ROLE BONUS</span>' : ''}
            </div>
            <span class="encounter-choice-hint">${escapeHtml(choice.hint)}</span>
          </button>
        `;
      })
      .join('');

    layer.innerHTML = `
      <div class="modal-backdrop">
        <section class="modal-box ${isDecon ? 'tritium decon-bay' : ''} steel-plate" role="dialog" aria-modal="true" aria-label="Reactor Encounter">
          <div class="hazard-bar ${isDecon ? 'tritium' : ''}"></div>
          <div class="modal-body">
            ${isDecon ? `<div class="decon-banner">✚ DECONTAMINATION BAY // ${isEn ? 'HEAL FLOOR' : 'LANTAI HEAL'}</div>` : ''}
            <div class="modal-header-row">
              <div>
                <h2 class="modal-title">${escapeHtml(enc.title)}</h2>
                <p class="modal-sub">
                  ${
                    isDecon
                      ? isEn
                        ? `SAFE ROOM SECTOR ${s.floor} — Free prep before Sector ${s.floor + 1} Boss [1–${visibleChoices.length}]`
                        : `SAFE ROOM SEKTOR ${s.floor} — Persiapan gratis sebelum Boss Sektor ${s.floor + 1} [1–${visibleChoices.length}]`
                      : isEn
                        ? `TRANSIT SECTOR ${s.floor} → ${s.floor + 1} • Choose your action [1–${visibleChoices.length}]`
                        : `TRANSIT SEKTOR ${s.floor} → ${s.floor + 1} • Pilih tindakanmu [1–${visibleChoices.length}]`
                  }
                </p>
              </div>
              <button type="button" class="btn btn-sm" id="btn-enc-deck">🃏 ${tr.deckBtn} [D]</button>
            </div>

            <div class="encounter-terminal">
              <div class="encounter-sector">${escapeHtml(enc.sectorTag)}</div>
              <p class="encounter-story">${escapeHtml(enc.body)}</p>
            </div>

            <div class="encounter-choices">${choicesHtml}</div>
          </div>
        </section>
      </div>
    `;

    layer.querySelector('#btn-enc-deck')?.addEventListener('click', () => {
      this.showDeckModal = true;
      this.updateModalLayer();
    });

    layer.querySelectorAll<HTMLButtonElement>('.encounter-choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.choiceId;
        if (cid) this.handleChooseEncounter(cid);
      });
    });
  }

  private renderShopModal(layer: Element): void {
    const s = this.state;
    const tr = UI_TEXT[this.lang];
    const isEn = this.lang === 'en';
    const shop = s.shop!;
    const player = this.getPlayerSeat();
    const hasBribeDiscount = s.relics.includes('bribe_ledger');

    const shopCardsHtml = shop.cards
      .map((item, idx) => {
        const def = CARDS[item.id];
        const cardText = getCardText(item.id, false, this.lang);
        const canAfford = s.credits >= item.cost;
        const disabled = item.sold || !canAfford;
        return `
          <div class="shop-item-card ${item.sold ? 'sold' : ''}">
            <button
              type="button"
              class="card-btn ${def.isCurse ? 'card-curse' : ''}"
              data-cat="${def.category}"
              data-shop-card="${idx}"
              ${disabled ? 'disabled' : ''}
            >
              <div class="card-top">
                <span class="card-cat-dot">${CATEGORY_LABELS[def.category]}</span>
                <span class="card-badge">${escapeHtml(def.badge)}</span>
              </div>
              <div class="card-name">${escapeHtml(cardText.name)}</div>
              <div class="card-desc">${escapeHtml(cardText.desc)}</div>
              ${def.exhaust ? '<div class="card-flags"><span class="card-exhaust-tag">EXHAUST</span></div>' : ''}
              <div class="shop-price-bar ${item.sold ? 'sold-label' : canAfford ? '' : 'cant-afford'}">
                <span>${item.sold ? tr.shopSoldBtn : tr.shopBuyBtn}</span>
                <span>${item.sold ? '✓' : `₵ ${item.cost}`}</span>
              </div>
            </button>
          </div>
        `;
      })
      .join('');

    const shopRelicsHtml = shop.relics
      .map((item, idx) => {
        const r = getRelicText(item.id, this.lang);
        const canAfford = s.credits >= item.cost;
        const disabled = item.sold || !canAfford;
        return `
          <div class="shop-item-card ${item.sold ? 'sold' : ''}">
            <button
              type="button"
              class="relic-card"
              data-shop-relic="${idx}"
              ${disabled ? 'disabled' : ''}
            >
              <span class="relic-tag">${escapeHtml(r.tag)}</span>
              <div class="relic-name">${escapeHtml(r.name)}</div>
              <div class="relic-desc">${escapeHtml(r.desc)}</div>
              <div class="shop-price-bar ${item.sold ? 'sold-label' : canAfford ? '' : 'cant-afford'}">
                <span>${item.sold ? (isEn ? 'EQUIPPED' : 'TERPASANG') : (isEn ? 'INSTALL RELIC' : 'PASANG RELIK')}</span>
                <span>${item.sold ? '✓' : `₵ ${item.cost}`}</span>
              </div>
            </button>
          </div>
        `;
      })
      .join('');

    const upgradableCards = s.masterDeck.filter((c) => !c.upgraded && !CARDS[c.id].isCurse);
    const canUpgrade = !shop.upgradedThisShop && s.credits >= shop.upgradeCost && upgradableCards.length > 0;
    const canBurn = !shop.burnedThisShop && s.credits >= shop.burnCost && s.masterDeck.length > 5;
    const canHeal =
      !shop.healedThisShop &&
      s.credits >= shop.healCost &&
      Boolean(player && player.hp < player.maxHp);

    let pickerHtml = '';
    if (this.shopMode === 'upgrade' && canUpgrade) {
      const listHtml = upgradableCards
        .map((inst) => this.renderCardButtonHtml(inst, null, false))
        .join('');
      pickerHtml = `
        <div class="shop-picker-panel">
          <div class="shop-section-label">
            <span style="color:var(--gold)">★ ${isEn ? `PICK 1 CARD TO UPGRADE (+) — ₵ ${shop.upgradeCost}` : `PILIH 1 KARTU UNTUK DI-UPGRADE (+) — ₵ ${shop.upgradeCost}`}</span>
            <button type="button" class="btn btn-sm" id="btn-cancel-picker">${isEn ? 'CANCEL' : 'BATAL'}</button>
          </div>
          <div class="shop-picker-grid" data-picker-mode="upgrade">${listHtml}</div>
        </div>
      `;
    } else if (this.shopMode === 'burn' && canBurn) {
      // Sort curses first so player can easily incinerate them!
      const sorted = [...s.masterDeck].sort(
        (a, b) => Number(Boolean(CARDS[b.id].isCurse)) - Number(Boolean(CARDS[a.id].isCurse))
      );
      const listHtml = sorted.map((inst) => this.renderCardButtonHtml(inst, null, false)).join('');
      pickerHtml = `
        <div class="shop-picker-panel" style="border-color: var(--crimson)">
          <div class="shop-section-label">
            <span style="color:var(--crimson)">🔥 ${isEn ? `PICK 1 CARD TO INCINERATE PERMANENTLY — ₵ ${shop.burnCost}` : `PILIH 1 KARTU UNTUK DIBAKAR PERMANEN — ₵ ${shop.burnCost}`}</span>
            <button type="button" class="btn btn-sm" id="btn-cancel-picker">${isEn ? 'CANCEL' : 'BATAL'}</button>
          </div>
          <div class="shop-picker-grid" data-picker-mode="burn">${listHtml}</div>
        </div>
      `;
    }

    const hpPips = player
      ? Array.from({ length: player.maxHp }, (_, idx) => {
          const alivePip = idx < player.hp;
          return `<span class="hp-pip ${alivePip ? '' : 'lost'}"></span>`;
        }).join('')
      : '';

    layer.innerHTML = `
      <div class="modal-backdrop">
        <section class="modal-box wide steel-plate" role="dialog" aria-modal="true" aria-label="${escapeAttr(tr.shopTitle)}">
          <div class="hazard-bar"></div>
          <div class="modal-body">
            <div class="modal-header-row">
              <div>
                <h2 class="modal-title">${tr.shopTitle} // ${isEn ? 'CORRIDOR' : 'KORIDOR'} ${s.floor}</h2>
                <p class="modal-sub">
                  ${
                    hasBribeDiscount
                      ? isEn
                        ? '★ BRIBE LEDGER -25% DISCOUNT ACTIVE!'
                        : '★ DISKON BUKU SUAP -25% AKTIF!'
                      : tr.shopSub
                  }
                </p>
              </div>
              <button type="button" class="btn btn-sm" id="btn-shop-deck">🃏 ${tr.deckBtn} (${s.masterDeck.length}) [D]</button>
            </div>

            <div class="shop-topbar">
              <div style="display:flex;align-items:center;gap:14px;">
                <span class="shop-credits-big">₵ ${s.credits}</span>
                <div class="seat-hp" title="${isEn ? 'Your HP' : 'HP Kamu'}">${hpPips}</div>
              </div>
              <span style="font-size:11px;color:var(--text-dim);">
                ${isEn ? 'NEXT FLOOR:' : 'LANTAI BERIKUTNYA:'} <strong style="color:var(--amber)">${tr.sector} ${s.floor + 1}</strong>
              </span>
            </div>

            <div>
              <div class="shop-section-label"><span>${tr.shopCardsHeading}</span></div>
              <div class="shop-cards-grid">${shopCardsHtml}</div>
            </div>

            <div>
              <div class="shop-section-label"><span>${tr.shopRelicsHeading}</span></div>
              <div class="shop-relics-grid">${shopRelicsHtml}</div>
            </div>

            <div>
              <div class="shop-section-label"><span>${tr.shopServicesHeading} (1×)</span></div>
              <div class="shop-services-row">
                <button
                  type="button"
                  class="shop-service-btn ${this.shopMode === 'upgrade' ? 'active-mode' : ''}"
                  id="btn-shop-upgrade"
                  ${canUpgrade ? '' : 'disabled'}
                >
                  <div class="shop-service-head">
                    <span>★ ${tr.shopUpgradeBtn}</span>
                    <span class="shop-service-cost">${shop.upgradedThisShop ? tr.shopDoneBadge : `₵ ${shop.upgradeCost}`}</span>
                  </div>
                  <span class="shop-service-desc">${tr.shopUpgradeDesc}</span>
                </button>

                <button
                  type="button"
                  class="shop-service-btn ${this.shopMode === 'burn' ? 'active-mode' : ''}"
                  id="btn-shop-burn"
                  ${canBurn ? '' : 'disabled'}
                >
                  <div class="shop-service-head">
                    <span>🔥 ${tr.shopIncinerateBtn}</span>
                    <span class="shop-service-cost">${shop.burnedThisShop ? tr.shopDoneBadge : `₵ ${shop.burnCost}`}</span>
                  </div>
                  <span class="shop-service-desc">${tr.shopIncinerateDesc}</span>
                </button>

                <button
                  type="button"
                  class="shop-service-btn"
                  id="btn-shop-heal"
                  ${canHeal ? '' : 'disabled'}
                >
                  <div class="shop-service-head">
                    <span>♥ ${tr.shopPatchSuitBtn}</span>
                    <span class="shop-service-cost">${shop.healedThisShop ? tr.shopDoneBadge : `₵ ${shop.healCost}`}</span>
                  </div>
                  <span class="shop-service-desc">${player && player.hp >= player.maxHp ? (isEn ? 'HP is already full.' : 'HP sudah penuh.') : tr.shopPatchSuitDesc}</span>
                </button>
              </div>
            </div>

            ${pickerHtml}

            <div class="modal-actions">
              <button type="button" class="btn btn-primary" id="btn-leave-shop">
                ${isEn ? `DESCEND TO SECTOR ${s.floor + 1} ▶` : `TURUN KE SEKTOR ${s.floor + 1} ▶`}
              </button>
            </div>
          </div>
        </section>
      </div>
    `;

    layer.querySelector('#btn-shop-deck')?.addEventListener('click', () => {
      this.showDeckModal = true;
      this.updateModalLayer();
    });

    layer.querySelectorAll<HTMLButtonElement>('[data-shop-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.shopCard);
        if (!Number.isNaN(idx)) this.handleBuyShopCard(idx);
      });
    });

    layer.querySelectorAll<HTMLButtonElement>('[data-shop-relic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.shopRelic);
        if (!Number.isNaN(idx)) this.handleBuyShopRelic(idx);
      });
    });

    layer.querySelector('#btn-shop-upgrade')?.addEventListener('click', () => {
      this.shopMode = this.shopMode === 'upgrade' ? 'browse' : 'upgrade';
      this.updateModalLayer();
    });

    layer.querySelector('#btn-shop-burn')?.addEventListener('click', () => {
      this.shopMode = this.shopMode === 'burn' ? 'browse' : 'burn';
      this.updateModalLayer();
    });

    layer.querySelector('#btn-shop-heal')?.addEventListener('click', () => {
      this.handleHealAtShop();
    });

    layer.querySelector('#btn-cancel-picker')?.addEventListener('click', () => {
      this.shopMode = 'browse';
      this.updateModalLayer();
    });

    layer.querySelectorAll<HTMLButtonElement>('.shop-picker-grid .card-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.uid;
        if (!uid) return;
        if (this.shopMode === 'upgrade') {
          this.handleUpgradeCard(uid);
        } else if (this.shopMode === 'burn') {
          this.handleBurnCard(uid);
        }
      });
    });

    layer.querySelector('#btn-leave-shop')?.addEventListener('click', () => {
      this.handleLeaveShop();
    });
  }

  private renderEndModal(layer: Element): void {
    const s = this.state;
    const tr = UI_TEXT[this.lang];
    const isEn = this.lang === 'en';
    const isWin = s.phase === 'victory';
    const role = getRoleText(s.roleId, this.lang);
    const st = s.stats;
    const causeText = st.causeOfDeath
      ? translateDynamicText(st.causeOfDeath, this.lang)
      : isWin
        ? tr.victorySub
        : tr.meltdownSub;

    const floorPrefix = isEn ? 'F' : 'L';
    const floorLabel = s.endlessMode ? `${tr.endless} ${floorPrefix}-${s.floor}` : `${tr.sector} ${s.floor}/${s.maxFloors}`;

    layer.innerHTML = `
      <div class="modal-backdrop">
        <section class="modal-box wide ${isWin ? 'tritium' : 'crimson'} steel-plate" role="dialog" aria-modal="true" aria-label="Run Autopsy">
          <div class="hazard-bar ${isWin ? '' : 'crimson'}"></div>
          <div class="modal-body">
            <div>
              <h2 class="modal-title">${isWin ? `☢ ${tr.victoryTitle}` : `☠ ${tr.meltdownTitle}`}</h2>
              <p class="modal-sub">
                Operator: <strong style="color:${role.accentColor}">${escapeHtml(role.name)}</strong> •
                Seed: ${escapeHtml(s.seed)}${s.isDaily ? ' (DAILY)' : ''} • ${floorLabel}
              </p>
            </div>

            <div class="autopsy-cause">
              <strong>${tr.autopsyCauseLabel}:</strong> ${escapeHtml(causeText)}
            </div>

            <div class="autopsy-grid">
              <div class="autopsy-stat"><span class="k">${tr.score}</span><span class="v">${s.score.toLocaleString('en-US')}</span></div>
              <div class="autopsy-stat"><span class="k">${tr.autopsyPeakMultLabel}</span><span class="v">×${st.peakMultiplier.toFixed(1)}</span></div>
              <div class="autopsy-stat"><span class="k">${tr.autopsyPeakHeatLabel}</span><span class="v">${Math.round(st.peakHeat)}%</span></div>
              <div class="autopsy-stat"><span class="k">${tr.autopsyTurnsLabel}</span><span class="v">${st.turnsSurvived}</span></div>
              <div class="autopsy-stat"><span class="k">Credits ₵</span><span class="v">${s.credits}</span></div>
              <div class="autopsy-stat"><span class="k">${tr.autopsyBluffsLabel}</span><span class="v">${st.bluffsPulled}</span></div>
              <div class="autopsy-stat"><span class="k">${tr.autopsyCaughtLabel}</span><span class="v">${st.liesCaught}</span></div>
              <div class="autopsy-stat"><span class="k">${tr.autopsyFriedLabel}</span><span class="v">${st.aisFried}</span></div>
              <div class="autopsy-stat"><span class="k">${tr.autopsyBossesLabel}</span><span class="v">${st.bossesCleared}</span></div>
              <div class="autopsy-stat"><span class="k">Relics / Enc</span><span class="v">${s.relics.length} / ${st.encountersResolved}</span></div>
            </div>

            <div class="modal-actions">
              ${
                isWin && !s.endlessMode
                  ? `<button type="button" class="btn btn-gold" id="btn-enter-endless">${tr.endlessBtn}</button>`
                  : ''
              }
              <button type="button" class="btn btn-tritium" id="btn-share-result">
                📋 ${tr.copyShareBtn}
              </button>
              <button type="button" class="btn btn-primary" id="btn-play-again">
                ${tr.restartBtn}
              </button>
              <button type="button" class="btn" id="btn-back-title">
                ${tr.backTitle}
              </button>
            </div>
          </div>
        </section>
      </div>
    `;

    layer.querySelector('#btn-enter-endless')?.addEventListener('click', () => {
      this.handleEnterEndless();
    });

    const shareBtn = layer.querySelector<HTMLButtonElement>('#btn-share-result');
    shareBtn?.addEventListener('click', () => {
      const text = this.engine.getShareText();
      navigator.clipboard?.writeText(text).catch(() => {});
      shareBtn.textContent = tr.copiedShareBtn;
      if (this.copiedTimerId !== null) window.clearTimeout(this.copiedTimerId);
      this.copiedTimerId = window.setTimeout(() => {
        if (shareBtn.isConnected) shareBtn.textContent = `📋 ${tr.copyShareBtn}`;
      }, 1600);
    });

    layer.querySelector('#btn-play-again')?.addEventListener('click', () => {
      this.openRoleSelect(getRandomSeed(), false);
    });

    layer.querySelector('#btn-back-title')?.addEventListener('click', () => {
      this.openTitleScreen();
    });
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
