import { Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
import { GameStateService } from '../services/game-state.service';
import { type Player, scoreFor } from '../services/game-models';
import { IconComponent } from '../shared/icon.component';
import { GameFrameComponent } from '../shared/game-frame.component';
import { BacktalkAudioService, MAX_CLIP_SECONDS, type RecordingError } from './backtalk-audio.service';
import { BacktalkRulesComponent } from './backtalk-rules.component';
import { ClipPlayerComponent } from './clip-player.component';
import { GUESSER_POINTS, SPEAKER_POINTS, awardRound, guessMatches } from './backtalk-scoring';

type BacktalkPhase = 'setup' | 'record' | 'listen' | 'mimic' | 'reveal';

interface Clip { id: string; buffer: AudioBuffer; }

const MIN_PLAYERS = 2;

const errorMessages: Record<RecordingError | 'empty', string> = {
    unsupported: "This browser can't record audio. Try Chrome, Safari or Firefox over https.",
    denied: 'Microphone access is blocked. Allow the microphone for this site, then try again.',
    failed: "Couldn't start the microphone. Check that no other app is using it.",
    empty: "Didn't catch that. Speak a little louder, closer to the phone.",
};

@Component({
    selector: 'app-backtalk',
    templateUrl: './backtalk.component.html',
    styleUrl: './backtalk.component.css',
    imports: [NgOptimizedImage, NgTemplateOutlet, IconComponent, BacktalkRulesComponent, ClipPlayerComponent, GameFrameComponent],
})
export class BacktalkComponent {
    private readonly gameState = inject(GameStateService);
    protected readonly audio = inject(BacktalkAudioService);
    private readonly injector = inject(Injector);

    protected readonly players = this.gameState.players;
    protected readonly scores = this.gameState.backtalkScores;
    protected readonly maxSeconds = MAX_CLIP_SECONDS;
    protected readonly guesserPoints = GUESSER_POINTS;
    protected readonly speakerPoints = SPEAKER_POINTS;
    protected readonly supported = this.audio.supported;

    protected readonly phase = signal<BacktalkPhase>('setup');
    protected readonly round = signal(0);
    protected readonly speakerIndex = signal(0);
    protected readonly secretWord = signal('');
    protected readonly original = signal<Clip | null>(null);
    protected readonly reversed = signal<Clip | null>(null);
    protected readonly guesserIndex = signal(0);
    protected readonly copy = signal<Clip | null>(null);
    protected readonly copyFlipped = signal<Clip | null>(null);
    protected readonly guessDraft = signal('');
    protected readonly guesses = signal<Record<number, string>>({});
    protected readonly correctIds = signal<number[]>([]);
    protected readonly awarded = signal(false);
    protected readonly resultMessage = signal('');
    protected readonly micError = signal('');

    protected readonly canStart = computed(() => this.supported && this.players().length >= MIN_PLAYERS);
    protected readonly speaker = computed<Player | undefined>(() => this.players()[this.speakerIndex() % Math.max(this.players().length, 1)]);
    protected readonly guessers = computed(() => this.players().filter((player) => player.id !== this.speaker()?.id));
    protected readonly guesser = computed<Player | undefined>(() => this.guessers()[this.guesserIndex()]);
    protected readonly recordProgress = computed(() => Math.min(100, (this.audio.elapsed() / MAX_CLIP_SECONDS) * 100));
    protected readonly leader = computed(() => {
        const top = [...this.players()].sort((a, b) => this.scoreFor(b.id) - this.scoreFor(a.id))[0];
        return top && this.scoreFor(top.id) > 0 ? top : undefined;
    });

    private readonly stageHeading = viewChild<ElementRef<HTMLElement>>('stageHeading');
    private takes = 0;

    constructor() {
        inject(DestroyRef).onDestroy(() => this.audio.release());
    }

    protected scoreFor(playerId: number): number {
        return scoreFor(this.scores(), playerId);
    }

    protected startGame(): void {
        if (!this.canStart()) return;
        this.round.set(0);
        this.speakerIndex.set(0);
        this.startRound();
    }

    protected nextRound(): void {
        this.speakerIndex.update((index) => (index + 1) % Math.max(this.players().length, 1));
        this.startRound();
    }

    protected toggleSpeakerRecording(): void {
        this.toggleRecording((clip) => {
            this.original.set(clip);
            this.reversed.set(this.makeClip('reversed', this.audio.reverse(clip.buffer)));
        });
    }

    protected toggleCopyRecording(): void {
        this.toggleRecording((clip) => {
            const flipped = this.makeClip('flipped', this.audio.reverse(clip.buffer));
            this.copy.set(clip);
            this.copyFlipped.set(flipped);
            // Hearing the flipped copy right away is the payoff of the round.
            this.audio.play(flipped.id, flipped.buffer);
        });
    }

    protected playForRoom(): void {
        const clip = this.reversed();
        if (!clip) return;
        this.goTo('listen');
        this.audio.play(clip.id, clip.buffer);
    }

    protected startCopying(): void {
        this.guesserIndex.set(0);
        this.resetCopy();
        this.goTo('mimic');
    }

    protected lockInGuess(pass = false): void {
        const guesser = this.guesser();
        if (!guesser) return;
        const guess = pass ? '' : this.guessDraft().trim();
        this.guesses.update((all) => ({ ...all, [guesser.id]: guess }));

        if (this.guesserIndex() + 1 < this.guessers().length) {
            this.guesserIndex.update((index) => index + 1);
            this.resetCopy();
            this.focusStage();
        } else {
            this.reveal();
        }
    }

    protected guessFor(playerId: number): string {
        return this.guesses()[playerId] ?? '';
    }

    protected isCorrect(playerId: number): boolean {
        return this.correctIds().includes(playerId);
    }

    protected toggleCorrect(playerId: number): void {
        if (this.awarded()) return;
        this.correctIds.update((ids) => (ids.includes(playerId) ? ids.filter((id) => id !== playerId) : [...ids, playerId]));
    }

    protected awardPoints(): void {
        const speaker = this.speaker();
        if (!speaker || this.awarded()) return;
        const correct = this.correctIds();
        const ids = this.players().map((player) => player.id);
        this.gameState.updateBacktalkScores(awardRound(this.scores(), ids, speaker.id, correct));
        this.awarded.set(true);

        const names = this.players().filter((player) => correct.includes(player.id)).map((player) => player.name);
        this.resultMessage.set(
            names.length === 0
                ? 'Nobody got it this time. No points.'
                : `${names.join(', ')} +${GUESSER_POINTS}${names.length > 1 ? ' each' : ''}. ${speaker.name} +${SPEAKER_POINTS * names.length}.`,
        );
    }

    protected backToSetup(): void {
        this.audio.release();
        this.goTo('setup');
    }

    protected clearScores(): void {
        this.gameState.updateBacktalkScores([]);
    }

    private startRound(): void {
        this.audio.release();
        this.round.update((round) => round + 1);
        this.secretWord.set('');
        this.original.set(null);
        this.reversed.set(null);
        this.guesses.set({});
        this.correctIds.set([]);
        this.awarded.set(false);
        this.resultMessage.set('');
        this.resetCopy();
        this.goTo('record');
    }

    private reveal(): void {
        const word = this.secretWord();
        this.correctIds.set(this.guessers().filter((player) => guessMatches(this.guessFor(player.id), word)).map((player) => player.id));
        this.goTo('reveal');
    }

    private resetCopy(): void {
        this.audio.stopPlayback();
        this.copy.set(null);
        this.copyFlipped.set(null);
        this.guessDraft.set('');
        this.micError.set('');
    }

    private async toggleRecording(onClip: (clip: Clip) => void): Promise<void> {
        if (this.audio.recording()) {
            this.audio.stopRecording();
            return;
        }
        this.micError.set('');
        const step = `${this.round()}-${this.phase()}-${this.guesserIndex()}`;
        try {
            const buffer = await this.audio.record();
            // The game moved on (or the page closed) while recording: drop the take.
            if (step !== `${this.round()}-${this.phase()}-${this.guesserIndex()}`) return;
            if (buffer) onClip(this.makeClip('take', buffer));
            else this.micError.set(errorMessages.empty);
        } catch (error) {
            this.micError.set(errorMessages[(error as RecordingError) in errorMessages ? (error as RecordingError) : 'failed']);
        }
    }

    private makeClip(kind: string, buffer: AudioBuffer): Clip {
        return { id: `${kind}-${++this.takes}`, buffer };
    }

    private goTo(phase: BacktalkPhase): void {
        this.phase.set(phase);
        this.focusStage();
    }

    /** Moves focus to the new step's heading so screen reader users hear what changed. */
    private focusStage(): void {
        afterNextRender(() => this.stageHeading()?.nativeElement.focus(), { injector: this.injector });
    }
}
