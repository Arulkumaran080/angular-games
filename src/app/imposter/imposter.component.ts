import { Component, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { GameStateService } from '../services/game-state.service';
import { IconComponent } from '../shared/icon.component';
import { GameFrameComponent } from '../shared/game-frame.component';
import { type Player, scoreFor, shuffle } from '../services/game-models';
import { ImposterWordsService } from './imposter-words.service';
import { WordWorldPickerComponent } from './word-world-picker.component';
import { ImposterRulesComponent } from './imposter-rules.component';

type ImposterPhase = 'setup' | 'reveal' | 'clues' | 'discussion' | 'vote' | 'result';

interface CaughtImposter { id: number; votesAgainst: number; }

@Component({
    selector: 'app-imposter',
    templateUrl: './imposter.component.html',
    styleUrl: './imposter.component.css',
    imports: [IconComponent, WordWorldPickerComponent, ImposterRulesComponent, GameFrameComponent],
})
export class ImposterComponent {
    protected readonly gameState = inject(GameStateService);
    private readonly wordWorlds = inject(ImposterWordsService);
    private readonly router = inject(Router);
    private readonly injector = inject(Injector);
    protected readonly players = this.gameState.players;
    protected readonly scores = this.gameState.imposterScores;

    protected readonly phase = signal<ImposterPhase>('setup');
    protected readonly imposterCount = signal(1);
    protected readonly hintsEnabled = signal(true);
    protected readonly round = signal(0);
    /** Rules and word-world editor shown on the result screen between rounds. */
    protected readonly editingSettings = signal(false);
    protected readonly revealOpen = signal(false);
    protected readonly currentPlayerIndex = signal(0);
    protected readonly startingPlayerIndex = signal(0);
    protected readonly secretWord = signal('');
    /** Name of the word world the secret word came from, used as the imposter hint. */
    protected readonly secretWorldName = signal('');
    /** Words already played this session, so rounds don't repeat until the pool runs out. */
    private readonly usedWords = signal<string[]>([]);
    protected readonly imposterIds = signal<number[]>([]);
    protected readonly voteTarget = signal(0);
    protected readonly voteIndex = signal(0);
    protected readonly votes = signal<Record<number, number>>({});
    protected readonly caughtImposters = signal<CaughtImposter[]>([]);
    protected readonly finalGuess = signal('');
    protected readonly finalGuessUsed = signal(false);
    protected readonly resultMessage = signal('');

    protected readonly currentPlayer = computed(() => this.players()[this.currentPlayerIndex()]);
    protected readonly startingPlayer = computed(() => this.players()[this.startingPlayerIndex()] ?? this.players()[0]);
    protected readonly canStart = computed(() => this.players().length >= 3 && this.wordWorlds.wordPool().length > 0);
    /** Keep at least two crew members so a round is still playable. */
    protected readonly imposterCountOptions = computed(() => [1, 2, 3].filter((count) => count === 1 || count <= this.players().length - 2));
    private readonly settingsTitle = viewChild<ElementRef<HTMLElement>>('settingsTitle');

    protected readonly canGuess = computed(() => this.caughtImposters().length > 0 && !this.finalGuessUsed());

    protected isImposter(playerId: number): boolean {
        return this.imposterIds().includes(playerId);
    }

    protected startImposter(): void {
        if (!this.canStart()) return;
        const pool = this.wordWorlds.wordPool();
        const fresh = pool.filter((entry) => !this.usedWords().includes(entry.word.toLowerCase()));
        const choices = fresh.length > 0 ? fresh : pool;
        if (fresh.length === 0) this.usedWords.set([]);
        const pick = choices[Math.floor(Math.random() * choices.length)];
        this.secretWord.set(pick.word);
        this.secretWorldName.set(pick.worldName);
        this.usedWords.update((used) => [...used, pick.word.toLowerCase()]);

        const count = Math.max(1, Math.min(this.imposterCount(), this.players().length - 2));
        this.imposterIds.set(shuffle(this.players()).slice(0, count).map((p) => p.id));
        this.startingPlayerIndex.set(Math.floor(Math.random() * this.players().length));
        this.currentPlayerIndex.set(0);
        this.revealOpen.set(false);
        this.resetRoundResult();
        this.editingSettings.set(false);
        this.round.update((round) => round + 1);
        this.phase.set('reveal');
    }

    protected revealCard(): void {
        this.revealOpen.set(true);
    }

    protected nextReveal(): void {
        if (this.currentPlayerIndex() < this.players().length - 1) {
            this.currentPlayerIndex.update((index) => index + 1);
            this.revealOpen.set(false);
        } else {
            this.phase.set('clues');
        }
    }

    protected beginDiscussion(): void {
        this.phase.set('discussion');
    }

    protected beginVote(): void {
        this.voteIndex.set(0);
        this.voteTarget.set(0);
        this.votes.set({});
        this.phase.set('vote');
    }

    protected submitVote(): void {
        const voter = this.players()[this.voteIndex()];
        if (!voter || this.voteTarget() === 0 || this.voteTarget() === voter.id) return;

        const allVotes = { ...this.votes(), [voter.id]: this.voteTarget() };
        this.votes.set(allVotes);
        this.voteTarget.set(0);

        if (this.voteIndex() < this.players().length - 1) {
            this.voteIndex.update((index) => index + 1);
            return;
        }

        // Only crew votes count. Each imposter earns a point for every crew member who did not vote for them.
        const crew = this.players().filter((player) => !this.isImposter(player.id));
        const votesAgainst = (imposterId: number) => crew.filter((player) => allVotes[player.id] === imposterId).length;

        const nextScores = this.players().map((player) => {
            const earned = this.isImposter(player.id)
                ? crew.length - votesAgainst(player.id)
                : this.isImposter(allVotes[player.id]) ? 1 : 0;
            return { playerId: player.id, points: scoreFor(this.scores(), player.id) + earned };
        });

        const caught = this.imposterIds()
            .map((id) => ({ id, votesAgainst: votesAgainst(id) }))
            .filter((imposter) => imposter.votesAgainst > 0);

        this.gameState.updateImposterScores(nextScores);
        this.caughtImposters.set(caught);
        this.resultMessage.set(caught.length > 0 ? 'The imposter was caught. One last guess can change everything.' : 'The imposter slipped through. Imposter wins!');
        this.phase.set('result');
    }

    /** A correct guess wins back the points each caught imposter lost to crew votes. */
    protected submitFinalGuess(): void {
        if (!this.canGuess() || !this.finalGuess().trim()) return;
        this.finalGuessUsed.set(true);

        const correct = this.finalGuess().trim().toLowerCase() === this.secretWord().trim().toLowerCase();
        if (correct) {
            const bonus = new Map(this.caughtImposters().map((imposter) => [imposter.id, imposter.votesAgainst]));
            this.gameState.updateImposterScores(
                this.scores().map((score) => ({ ...score, points: score.points + (bonus.get(score.playerId) ?? 0) })),
            );
        }
        this.resultMessage.set(correct ? 'Correct guess. The imposter wins!' : 'Wrong guess. The group wins this round!');
    }

    /** Straight into the next round with the same players, rules and word worlds. */
    protected nextRound(): void {
        this.startImposter();
    }

    protected toggleSettings(): void {
        this.editingSettings.update((open) => !open);
        if (this.editingSettings()) {
            afterNextRender(() => {
                const title = this.settingsTitle()?.nativeElement;
                title?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                title?.focus({ preventScroll: true });
            }, { injector: this.injector });
        }
    }

    protected endGame(): void {
        void this.router.navigate(['/home']);
    }

    private resetRoundResult(): void {
        this.voteTarget.set(0);
        this.votes.set({});
        this.caughtImposters.set([]);
        this.finalGuess.set('');
        this.finalGuessUsed.set(false);
        this.resultMessage.set('');
    }

    protected scoreFor(playerId: number): number {
        return scoreFor(this.scores(), playerId);
    }

    protected leader(): Player | undefined {
        return [...this.players()].sort((a, b) => this.scoreFor(b.id) - this.scoreFor(a.id))[0];
    }
}
