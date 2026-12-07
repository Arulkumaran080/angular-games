import { Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { GameStateService } from '../services/game-state.service';
import { shuffle } from '../services/game-models';
import { IconComponent } from '../shared/icon.component';
import { GameFrameComponent } from '../shared/game-frame.component';
import { ScoreboardComponent } from '../shared/scoreboard.component';
import { SfxService } from '../shared/sfx.service';
import { ScreenWakeLock } from '../shared/wake-lock';
import { TILT_PACKS } from './tilt-tales-words';
import { type TiltAction, TiltSensor } from './tilt-sensor';

type Phase = 'setup' | 'ready' | 'countdown' | 'play' | 'summary';
interface Card { word: string; result: TiltAction; }

const MIN_PLAYERS = 2;
const COUNTDOWN = 3;
/** Short pause after a card so the same nod isn't read twice and the flash is visible. */
const FLASH_MS = 650;

@Component({
    selector: 'app-tilt-tales',
    templateUrl: './tilt-tales.component.html',
    styleUrls: ['../shared/party-game.css', './tilt-tales.component.css'],
    imports: [IconComponent, GameFrameComponent, ScoreboardComponent],
    host: { '(document:keydown)': 'onKey($event)' },
})
export class TiltTalesComponent {
    private readonly gameState = inject(GameStateService);
    private readonly sfx = inject(SfxService);
    private readonly injector = inject(Injector);

    protected readonly packs = TILT_PACKS;
    protected readonly durations = [45, 60, 90];
    protected readonly players = this.gameState.players;

    protected readonly selectedPacks = signal<string[]>(['animals', 'food', 'actions']);
    protected readonly duration = signal(60);
    protected readonly useTilt = signal(typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches);

    protected readonly phase = signal<Phase>('setup');
    protected readonly turn = signal(0);
    protected readonly countdown = signal(COUNTDOWN);
    protected readonly remaining = signal(0);
    protected readonly word = signal('');
    protected readonly cards = signal<Card[]>([]);
    protected readonly flash = signal<TiltAction | null>(null);
    protected readonly tiltNote = signal('');

    protected readonly holder = computed(() => this.players()[this.turn() % Math.max(this.players().length, 1)]);
    protected readonly correctCount = computed(() => this.cards().filter((card) => card.result === 'correct').length);
    protected readonly canStart = computed(() => this.selectedPacks().length > 0 && this.players().length >= MIN_PLAYERS);
    protected readonly round = computed(() => Math.floor(this.turn() / Math.max(this.players().length, 1)) + 1);
    protected readonly status = computed(() => (this.phase() === 'setup' ? 'Setup' : `Round ${this.round()}`));

    private readonly stageHeading = viewChild<ElementRef<HTMLElement>>('stageHeading');
    private readonly sensor = new TiltSensor((action) => this.answer(action));
    private readonly wakeLock = new ScreenWakeLock();
    private deck: string[] = [];
    private timer: ReturnType<typeof setInterval> | undefined;
    private flashTimer: ReturnType<typeof setTimeout> | undefined;
    private deadline = 0;

    constructor() {
        inject(DestroyRef).onDestroy(() => this.stopClock());
    }

    protected togglePack(id: string): void {
        this.selectedPacks.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
    }

    protected startGame(): void {
        if (!this.canStart()) return;
        this.turn.set(0);
        this.deck = [];
        this.goTo('ready');
    }

    /** Starts a turn. Runs straight from the tap so iOS will grant motion access and audio. */
    protected async beginTurn(): Promise<void> {
        this.sfx.unlock();
        this.tiltNote.set('');
        if (this.useTilt()) {
            const granted = await TiltSensor.requestAccess();
            if (!granted) {
                this.useTilt.set(false);
                this.tiltNote.set('Motion access was not allowed, so this turn uses taps.');
            }
        }
        this.cards.set([]);
        this.countdown.set(COUNTDOWN);
        this.phase.set('countdown');
        void this.wakeLock.acquire();
        this.sfx.countdown();
        this.timer = setInterval(() => {
            const next = this.countdown() - 1;
            if (next > 0) {
                this.countdown.set(next);
                this.sfx.countdown();
            } else {
                clearInterval(this.timer);
                this.sfx.countdown(true);
                this.startPlay();
            }
        }, 1000);
        this.focusStage();
    }

    protected answer(action: TiltAction): void {
        if (this.phase() !== 'play' || this.flash()) return;
        this.cards.update((cards) => [...cards, { word: this.word(), result: action }]);
        if (action === 'correct') this.sfx.correct();
        else this.sfx.pass();
        this.flash.set(action);
        this.flashTimer = setTimeout(() => {
            this.flash.set(null);
            if (this.phase() === 'play') this.word.set(this.drawWord());
        }, FLASH_MS);
    }

    protected endTurnEarly(): void {
        if (this.phase() === 'play') this.finishTurn();
        else if (this.phase() === 'countdown') {
            this.stopClock();
            this.goTo('ready');
        }
    }

    protected toggleCard(index: number): void {
        this.cards.update((cards) =>
            cards.map((card, i) => (i === index ? { ...card, result: card.result === 'correct' ? 'pass' : 'correct' } : card)),
        );
    }

    protected saveTurn(): void {
        const holder = this.holder();
        if (holder && this.correctCount() > 0) this.gameState.addPoints('tilt-tales', { [holder.id]: this.correctCount() });
        this.turn.update((turn) => turn + 1);
        this.goTo('ready');
    }

    protected backToSetup(): void {
        this.stopClock();
        this.goTo('setup');
    }

    protected onKey(event: KeyboardEvent): void {
        if (this.phase() !== 'play') return;
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') this.answer('correct');
        if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') this.answer('pass');
    }

    private startPlay(): void {
        this.phase.set('play');
        this.word.set(this.drawWord());
        if (this.useTilt()) this.sensor.start();
        this.deadline = performance.now() + this.duration() * 1000;
        this.remaining.set(this.duration());
        this.timer = setInterval(() => {
            const left = Math.max(0, Math.ceil((this.deadline - performance.now()) / 1000));
            if (left !== this.remaining()) {
                this.remaining.set(left);
                if (left > 0 && left <= 5) this.sfx.tick(true);
            }
            if (left === 0) this.finishTurn();
        }, 200);
        this.focusStage();
    }

    private finishTurn(): void {
        this.stopClock();
        this.sfx.fanfare();
        this.goTo('summary');
    }

    private stopClock(): void {
        clearInterval(this.timer);
        clearTimeout(this.flashTimer);
        this.flash.set(null);
        this.sensor.stop();
        this.wakeLock.release();
    }

    private drawWord(): string {
        if (this.deck.length === 0) {
            const words = TILT_PACKS.filter((pack) => this.selectedPacks().includes(pack.id)).flatMap((pack) => pack.words);
            this.deck = shuffle([...new Set(words)]);
        }
        return this.deck.pop() ?? '';
    }

    private goTo(phase: Phase): void {
        this.phase.set(phase);
        this.focusStage();
    }

    private focusStage(): void {
        afterNextRender(() => this.stageHeading()?.nativeElement.focus(), { injector: this.injector });
    }
}
