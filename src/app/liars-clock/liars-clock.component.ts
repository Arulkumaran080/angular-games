import { Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { GameStateService } from '../services/game-state.service';
import { shuffle } from '../services/game-models';
import { IconComponent } from '../shared/icon.component';
import { GameFrameComponent } from '../shared/game-frame.component';
import { ScoreboardComponent } from '../shared/scoreboard.component';
import { SfxService } from '../shared/sfx.service';
import { ScreenWakeLock } from '../shared/wake-lock';
import { STORY_PROMPTS } from './liars-clock-prompts';

type Phase = 'setup' | 'secret' | 'clock' | 'vote' | 'reveal';
type Verdict = 'truth' | 'lie';

const MIN_PLAYERS = 2;
export const SPOTTER_POINTS = 1;
export const FOOL_POINTS = 1;
const RING = 2 * Math.PI * 54;

@Component({
    selector: 'app-liars-clock',
    templateUrl: './liars-clock.component.html',
    styleUrls: ['../shared/party-game.css', './liars-clock.component.css'],
    imports: [IconComponent, GameFrameComponent, ScoreboardComponent],
})
export class LiarsClockComponent {
    private readonly gameState = inject(GameStateService);
    private readonly sfx = inject(SfxService);
    private readonly injector = inject(Injector);

    protected readonly players = this.gameState.players;
    protected readonly durations = [60, 90, 120];
    protected readonly spotterPoints = SPOTTER_POINTS;
    protected readonly foolPoints = FOOL_POINTS;
    protected readonly ring = RING;

    protected readonly duration = signal(90);
    protected readonly phase = signal<Phase>('setup');
    protected readonly turn = signal(0);
    protected readonly truth = signal<Verdict>('truth');
    protected readonly prompt = signal('');
    protected readonly revealOpen = signal(false);
    protected readonly remaining = signal(0);
    protected readonly votes = signal<Record<number, Verdict>>({});
    protected readonly resultMessage = signal('');

    protected readonly teller = computed(() => this.players()[this.turn() % Math.max(this.players().length, 1)]);
    protected readonly voters = computed(() => this.players().filter((player) => player.id !== this.teller()?.id));
    protected readonly allVoted = computed(() => this.voters().every((player) => this.votes()[player.id]));
    protected readonly ringOffset = computed(() => RING * (1 - this.remaining() / this.duration()));
    protected readonly clockText = computed(() => {
        const seconds = this.remaining();
        return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    });
    protected readonly canStart = computed(() => this.players().length >= MIN_PLAYERS);
    protected readonly status = computed(() => (this.phase() === 'setup' ? 'Setup' : `Turn ${this.turn() + 1}`));

    private readonly stageHeading = viewChild<ElementRef<HTMLElement>>('stageHeading');
    private readonly wakeLock = new ScreenWakeLock();
    private deck: string[] = [];
    private timer: ReturnType<typeof setInterval> | undefined;
    private deadline = 0;

    constructor() {
        inject(DestroyRef).onDestroy(() => this.stopClock());
    }

    protected startGame(): void {
        if (!this.canStart()) return;
        this.turn.set(0);
        this.startTurn();
    }

    protected newPrompt(): void {
        this.prompt.set(this.drawPrompt());
    }

    protected startClock(): void {
        this.sfx.unlock();
        this.remaining.set(this.duration());
        this.deadline = performance.now() + this.duration() * 1000;
        void this.wakeLock.acquire();
        this.timer = setInterval(() => {
            const left = Math.max(0, Math.ceil((this.deadline - performance.now()) / 1000));
            if (left !== this.remaining()) {
                this.remaining.set(left);
                if (left > 0 && left <= 10) this.sfx.tick(left <= 3);
            }
            if (left === 0) {
                this.sfx.countdown(true);
                this.toVote();
            }
        }, 200);
        this.goTo('clock');
    }

    protected toVote(): void {
        this.stopClock();
        this.goTo('vote');
    }

    protected vote(playerId: number, verdict: Verdict): void {
        this.votes.update((votes) => ({ ...votes, [playerId]: verdict }));
    }

    protected voteFor(playerId: number): Verdict | undefined {
        return this.votes()[playerId];
    }

    protected reveal(): void {
        const teller = this.teller();
        if (!teller || !this.allVoted()) return;
        const answer = this.truth();
        const points: Record<number, number> = {};
        let fooled = 0;
        for (const voter of this.voters()) {
            if (this.votes()[voter.id] === answer) points[voter.id] = SPOTTER_POINTS;
            else fooled++;
        }
        if (fooled) points[teller.id] = fooled * FOOL_POINTS;
        this.gameState.addPoints('liars-clock', points);

        const spotters = this.voters().filter((voter) => this.votes()[voter.id] === answer).map((voter) => voter.name);
        this.resultMessage.set(
            (spotters.length ? `${spotters.join(', ')} +${SPOTTER_POINTS}${spotters.length > 1 ? ' each' : ''}. ` : 'Nobody saw through it. ') +
                (fooled ? `${teller.name} +${fooled * FOOL_POINTS} for fooling ${fooled}.` : `${teller.name} fooled nobody.`),
        );
        if (fooled === this.voters().length) this.sfx.pass();
        else this.sfx.fanfare();
        this.goTo('reveal');
    }

    protected nextTurn(): void {
        this.turn.update((turn) => turn + 1);
        this.startTurn();
    }

    protected backToSetup(): void {
        this.stopClock();
        this.goTo('setup');
    }

    private startTurn(): void {
        this.truth.set(Math.random() < 0.5 ? 'truth' : 'lie');
        this.prompt.set(this.drawPrompt());
        this.revealOpen.set(false);
        this.votes.set({});
        this.resultMessage.set('');
        this.goTo('secret');
    }

    private stopClock(): void {
        clearInterval(this.timer);
        this.wakeLock.release();
    }

    private drawPrompt(): string {
        if (!this.deck.length) this.deck = shuffle(STORY_PROMPTS);
        return this.deck.pop() ?? STORY_PROMPTS[0];
    }

    private goTo(phase: Phase): void {
        this.phase.set(phase);
        afterNextRender(() => this.stageHeading()?.nativeElement.focus(), { injector: this.injector });
    }
}
