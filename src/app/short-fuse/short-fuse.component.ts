import { Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { GameStateService } from '../services/game-state.service';
import { IconComponent } from '../shared/icon.component';
import { GameFrameComponent } from '../shared/game-frame.component';
import { ScoreboardComponent } from '../shared/scoreboard.component';
import { SfxService } from '../shared/sfx.service';
import { ScreenWakeLock } from '../shared/wake-lock';
import { EASY_CHUNKS, HARD_CHUNKS } from './short-fuse-chunks';

type Phase = 'setup' | 'ready' | 'play' | 'boom' | 'winner';
type Difficulty = 'easy' | 'mixed' | 'hard';
type FuseLength = 'short' | 'long';

const MIN_PLAYERS = 2;
export const SURVIVOR_POINTS = 1;
export const WINNER_BONUS = 2;
/** Hidden fuse length in seconds: [shortest, longest]. */
const FUSE_RANGE: Record<FuseLength, [number, number]> = { short: [10, 25], long: [20, 45] };

@Component({
    selector: 'app-short-fuse',
    templateUrl: './short-fuse.component.html',
    styleUrls: ['../shared/party-game.css', './short-fuse.component.css'],
    imports: [NgTemplateOutlet, IconComponent, GameFrameComponent, ScoreboardComponent],
    host: { '(document:keydown)': 'onKey($event)' },
})
export class ShortFuseComponent {
    private readonly gameState = inject(GameStateService);
    private readonly sfx = inject(SfxService);
    private readonly injector = inject(Injector);

    protected readonly players = this.gameState.players;
    protected readonly survivorPoints = SURVIVOR_POINTS;
    protected readonly winnerBonus = WINNER_BONUS;
    protected readonly lifeOptions = [1, 2, 3];

    protected readonly startLives = signal(3);
    protected readonly difficulty = signal<Difficulty>('mixed');
    protected readonly fuseLength = signal<FuseLength>('short');

    protected readonly phase = signal<Phase>('setup');
    protected readonly lives = signal<Record<number, number>>({});
    protected readonly holderId = signal(0);
    protected readonly chunk = signal('');
    protected readonly passes = signal(0);
    protected readonly fuseCount = signal(0);
    protected readonly burnt = signal(0);

    protected readonly alive = computed(() => this.players().filter((player) => (this.lives()[player.id] ?? 0) > 0));
    protected readonly holder = computed(() => this.players().find((player) => player.id === this.holderId()));
    protected readonly winner = computed(() => (this.alive().length === 1 ? this.alive()[0] : undefined));
    protected readonly canStart = computed(() => this.players().length >= MIN_PLAYERS);
    protected readonly status = computed(() => (this.phase() === 'setup' ? 'Setup' : `Fuse ${Math.max(this.fuseCount(), 1)}`));

    private readonly stageHeading = viewChild<ElementRef<HTMLElement>>('stageHeading');
    private readonly wakeLock = new ScreenWakeLock();
    private tickTimer: ReturnType<typeof setTimeout> | undefined;
    private fuseEnd = 0;
    private fuseTotal = 0;

    constructor() {
        inject(DestroyRef).onDestroy(() => this.stopFuse());
    }

    protected livesFor(playerId: number): number {
        return this.lives()[playerId] ?? 0;
    }

    protected hearts(playerId: number): string {
        return '♥'.repeat(this.livesFor(playerId)) + '♡'.repeat(Math.max(0, this.startLives() - this.livesFor(playerId)));
    }

    protected startGame(): void {
        if (!this.canStart()) return;
        this.lives.set(Object.fromEntries(this.players().map((player) => [player.id, this.startLives()])));
        const players = this.players();
        this.holderId.set(players[Math.floor(Math.random() * players.length)].id);
        this.fuseCount.set(0);
        this.goTo('ready');
    }

    protected lightFuse(): void {
        this.sfx.unlock();
        const [min, max] = FUSE_RANGE[this.fuseLength()];
        this.fuseTotal = (min + Math.random() * (max - min)) * 1000;
        this.fuseEnd = performance.now() + this.fuseTotal;
        this.fuseCount.update((count) => count + 1);
        this.passes.set(0);
        this.burnt.set(0);
        this.chunk.set(this.drawChunk());
        void this.wakeLock.acquire();
        this.goTo('play');
        this.scheduleTick();
    }

    protected passBomb(): void {
        if (this.phase() !== 'play') return;
        this.sfx.tick();
        this.sfx.vibrate(15);
        this.passes.update((count) => count + 1);
        this.holderId.set(this.nextAlive(this.holderId()));
        this.chunk.set(this.drawChunk());
    }

    protected nextFuse(): void {
        if (this.winner()) {
            this.goTo('winner');
            return;
        }
        // Whoever blew up starts the next fuse, if they're still in; otherwise the next player along.
        if (this.livesFor(this.holderId()) === 0) this.holderId.set(this.nextAlive(this.holderId()));
        this.goTo('ready');
    }

    protected backToSetup(): void {
        this.stopFuse();
        this.goTo('setup');
    }

    protected onKey(event: KeyboardEvent): void {
        if (this.phase() === 'play' && (event.key === ' ' || event.key === 'Enter')) {
            event.preventDefault();
            this.passBomb();
        }
    }

    private explode(): void {
        this.stopFuse();
        this.sfx.boom();
        const loser = this.holderId();
        this.lives.update((lives) => ({ ...lives, [loser]: Math.max(0, (lives[loser] ?? 0) - 1) }));

        const points: Record<number, number> = {};
        for (const player of this.alive()) if (player.id !== loser) points[player.id] = SURVIVOR_POINTS;
        const winner = this.winner();
        if (winner) points[winner.id] = (points[winner.id] ?? 0) + WINNER_BONUS;
        this.gameState.addPoints('short-fuse', points);
        this.goTo('boom');
    }

    /** Ticks speed up as the fuse burns down, from about 1.6 to 7 a second. */
    private scheduleTick(): void {
        const left = this.fuseEnd - performance.now();
        if (left <= 0) {
            this.explode();
            return;
        }
        const burnt = 1 - left / this.fuseTotal;
        this.burnt.set(burnt);
        this.sfx.tick(burnt > 0.75);
        const gap = 620 - burnt * 480;
        this.tickTimer = setTimeout(() => this.scheduleTick(), Math.min(gap, left));
    }

    private stopFuse(): void {
        clearTimeout(this.tickTimer);
        this.wakeLock.release();
    }

    private nextAlive(fromId: number): number {
        const players = this.players();
        const start = players.findIndex((player) => player.id === fromId);
        for (let step = 1; step <= players.length; step++) {
            const candidate = players[(start + step) % players.length];
            if (this.livesFor(candidate.id) > 0) return candidate.id;
        }
        return fromId;
    }

    private drawChunk(): string {
        const pool = this.difficulty() === 'easy' ? EASY_CHUNKS : this.difficulty() === 'hard' ? HARD_CHUNKS : [...EASY_CHUNKS, ...HARD_CHUNKS];
        let next = this.chunk();
        while (next === this.chunk()) next = pool[Math.floor(Math.random() * pool.length)];
        return next;
    }

    private goTo(phase: Phase): void {
        this.phase.set(phase);
        afterNextRender(() => this.stageHeading()?.nativeElement.focus(), { injector: this.injector });
    }
}
