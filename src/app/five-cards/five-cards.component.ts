import { Component, Injector, afterNextRender, computed, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameStateService } from '../services/game-state.service';
import type { Player } from '../services/game-models';
import { IconComponent } from '../shared/icon.component';
import { GameFrameComponent } from '../shared/game-frame.component';
import { FiveCardsGameService } from './five-cards-game.service';
import { FiveCardsPointsTableComponent } from './five-cards-points-table.component';
import { FiveCardsRoundEntryComponent } from './five-cards-round-entry.component';
import { FiveCardsRulesComponent } from './five-cards-rules.component';
import { type FiveCardsRound, MAX_PLAYERS, MIN_PLAYERS } from './five-cards-scoring';

/** The points form, open for a new round (index null) or for editing a saved one. */
interface EntryForm {
    index: number | null;
    number: number;
    round: FiveCardsRound | null;
}

@Component({
    selector: 'app-five-cards',
    templateUrl: './five-cards.component.html',
    styleUrl: './five-cards.component.css',
    imports: [RouterLink, IconComponent, FiveCardsPointsTableComponent, FiveCardsRoundEntryComponent, FiveCardsRulesComponent, GameFrameComponent],
})
export class FiveCardsComponent {
    private readonly gameState = inject(GameStateService);
    private readonly fiveCards = inject(FiveCardsGameService);
    private readonly injector = inject(Injector);

    protected readonly players = this.gameState.players;
    protected readonly minPlayers = MIN_PLAYERS;
    protected readonly maxPlayers = MAX_PLAYERS;

    // ---------- Setup ----------

    protected readonly seatedIds = linkedSignal<number[]>(() => this.players().slice(0, MAX_PLAYERS).map((p) => p.id));
    protected readonly canStart = computed(() => this.seatedIds().length >= MIN_PLAYERS && this.seatedIds().length <= MAX_PLAYERS);

    protected toggleSeat(playerId: number): void {
        this.seatedIds.update((ids) => {
            if (ids.includes(playerId)) return ids.filter((id) => id !== playerId);
            if (ids.length >= MAX_PLAYERS) return ids;
            return this.players().map((p) => p.id).filter((id) => id === playerId || ids.includes(id));
        });
    }

    protected start(): void {
        if (this.canStart()) this.fiveCards.start(this.seatedIds());
    }

    // ---------- Points table ----------

    protected readonly game = this.fiveCards.game;
    protected readonly seated = computed<Player[]>(() =>
        (this.game()?.playerIds ?? [])
            .map((id) => this.players().find((p) => p.id === id))
            .filter((player): player is Player => !!player),
    );
    protected readonly nextRound = computed(() => (this.game()?.rounds.length ?? 0) + 1);

    protected readonly lastRoundSummary = computed(() => {
        const round = this.game()?.rounds.at(-1);
        if (!round) return '';
        const decider = round.entries.find((e) => e.kind !== 'points');
        const name = this.players().find((p) => p.id === decider?.playerId)?.name ?? 'Someone';
        const number = this.game()!.rounds.length;
        return decider?.kind === 'wrong' ? `Round ${number}: wrong discard by ${name}.` : `Round ${number}: ${name} won.`;
    });

    protected readonly entryForm = signal<EntryForm | null>(null);

    protected addPoints(): void {
        this.entryForm.set({ index: null, number: this.nextRound(), round: null });
    }

    protected editRound(index: number): void {
        const round = this.game()?.rounds[index];
        if (round) this.entryForm.set({ index, number: index + 1, round });
    }

    protected saveEntry(round: FiveCardsRound): void {
        const index = this.entryForm()?.index ?? null;
        if (index === null) this.fiveCards.addRound(round);
        else this.fiveCards.updateRound(index, round);
        this.closeEntry();
    }

    /** Back to the points table, with focus on its heading. */
    protected closeEntry(): void {
        this.entryForm.set(null);
        afterNextRender(() => document.getElementById('five-cards-points-title')?.focus(), { injector: this.injector });
    }

    protected undo(): void {
        this.fiveCards.undo();
    }

    protected clearPoints(): void {
        if (window.confirm('Clear all points in this game? The players stay the same.')) this.fiveCards.clearPoints();
    }

    protected newGame(): void {
        if (this.game()?.rounds.length && !window.confirm('Start a new game? The points table will be cleared.')) return;
        const ids = this.game()?.playerIds;
        if (ids) this.seatedIds.set(ids.filter((id) => this.players().some((p) => p.id === id)));
        this.entryForm.set(null);
        this.fiveCards.clear();
    }

    protected clearAllData(): void {
        if (window.confirm('Clear ALL saved game data on this device? Players, scores, game points and custom lists will be removed.')) {
            this.gameState.clearAllData();
        }
    }
}
