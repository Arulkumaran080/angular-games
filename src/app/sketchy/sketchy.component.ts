import { Component, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { GameStateService } from '../services/game-state.service';
import { type Player, shuffle } from '../services/game-models';
import { IconComponent } from '../shared/icon.component';
import { GameFrameComponent } from '../shared/game-frame.component';
import { ScoreboardComponent } from '../shared/scoreboard.component';
import { SfxService } from '../shared/sfx.service';
import { PLAYER_INKS, SKETCH_TOPICS } from './sketchy-words';
import { SketchPadComponent, type Stroke } from './sketch-pad.component';

type Phase = 'setup' | 'reveal' | 'draw' | 'vote' | 'guess' | 'result';

const MIN_PLAYERS = 3;
export const FAKER_POINTS = 2;
export const ARTIST_POINTS = 1;

@Component({
    selector: 'app-sketchy',
    templateUrl: './sketchy.component.html',
    styleUrls: ['../shared/party-game.css', './sketchy.component.css'],
    imports: [IconComponent, GameFrameComponent, ScoreboardComponent, SketchPadComponent],
})
export class SketchyComponent {
    private readonly gameState = inject(GameStateService);
    private readonly sfx = inject(SfxService);
    private readonly injector = inject(Injector);

    protected readonly topics = SKETCH_TOPICS;
    protected readonly players = this.gameState.players;
    protected readonly fakerPoints = FAKER_POINTS;
    protected readonly artistPoints = ARTIST_POINTS;

    protected readonly selectedTopics = signal<string[]>(SKETCH_TOPICS.map((topic) => topic.id));
    protected readonly laps = signal(2);

    protected readonly phase = signal<Phase>('setup');
    protected readonly round = signal(0);
    protected readonly topicName = signal('');
    protected readonly secretWord = signal('');
    protected readonly fakerId = signal(0);
    protected readonly order = signal<Player[]>([]);
    protected readonly revealIndex = signal(0);
    protected readonly revealOpen = signal(false);
    protected readonly strokes = signal<Stroke[]>([]);
    protected readonly pending = signal<Stroke | null>(null);
    protected readonly accusedId = signal(0);
    protected readonly fakerGuess = signal('');
    protected readonly outcome = signal<'escaped' | 'guessed' | 'caught' | null>(null);

    protected readonly canStart = computed(() => this.selectedTopics().length > 0 && this.players().length >= MIN_PLAYERS);
    protected readonly revealPlayer = computed(() => this.order()[this.revealIndex()]);
    protected readonly totalTurns = computed(() => this.order().length * this.laps());
    protected readonly turnIndex = computed(() => this.strokes().length);
    protected readonly drawer = computed(() => this.order()[this.turnIndex() % Math.max(this.order().length, 1)]);
    protected readonly nextDrawer = computed(() => this.order()[(this.turnIndex() + 1) % Math.max(this.order().length, 1)]);
    protected readonly isLastTurn = computed(() => this.turnIndex() + 1 >= this.totalTurns());
    protected readonly faker = computed(() => this.players().find((player) => player.id === this.fakerId()));
    protected readonly accused = computed(() => this.players().find((player) => player.id === this.accusedId()));
    protected readonly shownStrokes = computed(() => {
        const pending = this.pending();
        return pending ? [...this.strokes(), pending] : this.strokes();
    });
    protected readonly status = computed(() => (this.phase() === 'setup' ? 'Setup' : `Round ${this.round()}`));

    private readonly stageHeading = viewChild<ElementRef<HTMLElement>>('stageHeading');

    protected inkFor(playerId: number): string {
        const index = this.order().findIndex((player) => player.id === playerId);
        return PLAYER_INKS[Math.max(0, index) % PLAYER_INKS.length];
    }

    protected toggleTopic(id: string): void {
        this.selectedTopics.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
    }

    protected startRound(): void {
        if (!this.canStart()) return;
        const topics = SKETCH_TOPICS.filter((topic) => this.selectedTopics().includes(topic.id));
        const topic = topics[Math.floor(Math.random() * topics.length)];
        const players = this.players();
        const faker = players[Math.floor(Math.random() * players.length)];
        // The faker never draws first, so they always see at least one line before their own.
        const order = shuffle(players);
        if (order[0].id === faker.id) order.push(order.shift()!);

        this.round.update((round) => round + 1);
        this.topicName.set(topic.name);
        this.secretWord.set(topic.words[Math.floor(Math.random() * topic.words.length)]);
        this.fakerId.set(faker.id);
        this.order.set(order);
        this.revealIndex.set(0);
        this.revealOpen.set(false);
        this.strokes.set([]);
        this.pending.set(null);
        this.accusedId.set(0);
        this.fakerGuess.set('');
        this.outcome.set(null);
        this.goTo('reveal');
    }

    protected nextReveal(): void {
        if (this.revealIndex() + 1 < this.order().length) {
            this.revealIndex.update((index) => index + 1);
            this.revealOpen.set(false);
            this.focusStage();
        } else {
            this.goTo('draw');
        }
    }

    protected onDrawn(stroke: Stroke): void {
        if (!this.pending()) this.pending.set(stroke);
    }

    protected undoStroke(): void {
        this.pending.set(null);
    }

    protected confirmStroke(skip = false): void {
        const stroke = skip ? { color: this.inkFor(this.drawer()!.id), points: [] } : this.pending();
        if (!stroke) return;
        this.strokes.update((strokes) => [...strokes, stroke]);
        this.pending.set(null);
        if (this.turnIndex() >= this.totalTurns()) this.goTo('vote');
        else this.focusStage();
    }

    protected lockVote(): void {
        if (!this.accusedId()) return;
        if (this.accusedId() !== this.fakerId()) {
            this.finish('escaped');
        } else {
            this.goTo('guess');
        }
    }

    protected judgeGuess(correct: boolean): void {
        this.finish(correct ? 'guessed' : 'caught');
    }

    protected backToSetup(): void {
        this.goTo('setup');
    }

    private finish(outcome: 'escaped' | 'guessed' | 'caught'): void {
        this.outcome.set(outcome);
        const points: Record<number, number> = {};
        if (outcome === 'caught') {
            for (const player of this.order()) if (player.id !== this.fakerId()) points[player.id] = ARTIST_POINTS;
            this.sfx.fanfare();
        } else {
            points[this.fakerId()] = FAKER_POINTS;
            this.sfx.pass();
        }
        this.gameState.addPoints('sketchy', points);
        this.goTo('result');
    }

    private goTo(phase: Phase): void {
        this.phase.set(phase);
        this.focusStage();
    }

    private focusStage(): void {
        afterNextRender(() => this.stageHeading()?.nativeElement.focus(), { injector: this.injector });
    }
}
