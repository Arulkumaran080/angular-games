import { Component, Injector, afterNextRender, computed, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameStateService } from '../services/game-state.service';
import type { Player } from '../services/game-models';
import { IconComponent } from '../shared/icon.component';
import { GameFrameComponent } from '../shared/game-frame.component';
import { OutAtPickerComponent } from './out-at-picker.component';
import { RummyGameService } from './rummy-game.service';
import { RummyRoundEntryComponent } from './rummy-round-entry.component';
import { RummyRulesGuideComponent } from './rummy-rules-guide.component';
import {
    ENTRY_LABELS,
    MAX_SEATS,
    MIN_SEATS,
    type RummyEntry,
    type RummyRules,
    type RummyStanding,
    defaultRules,
    outAtLabel,
    standings,
    winner,
} from './rummy-rules';

/** The points form, open for a new deal (index null) or for editing a saved one. */
interface EntryForm {
    index: number | null;
    number: number;
    players: Player[];
    entries: RummyEntry[] | null;
}

type NumericRule = 'firstDrop' | 'middleDrop' | 'maxPoints';

@Component({
    selector: 'app-rummy',
    templateUrl: './rummy.component.html',
    styleUrl: './rummy.component.css',
    imports: [RouterLink, IconComponent, OutAtPickerComponent, RummyRoundEntryComponent, RummyRulesGuideComponent, GameFrameComponent],
})
export class RummyComponent {
    private readonly gameState = inject(GameStateService);
    private readonly rummy = inject(RummyGameService);
    private readonly injector = inject(Injector);

    protected readonly players = this.gameState.players;
    protected readonly minSeats = MIN_SEATS;
    protected readonly maxSeats = MAX_SEATS;
    protected readonly entryLabels = ENTRY_LABELS;
    protected readonly outAtLabel = outAtLabel;

    // ---------- Setup ----------

    /** Default: no limit, the points table just keeps adding up. */
    protected readonly outAt = signal<number | null>(null);
    protected readonly rules = linkedSignal<number | null, RummyRules>({
        source: this.outAt,
        computation: (outAt, previous) =>
            // Keep edited drop values unless switching to/from 201, which has its own standard drops.
            previous && outAt !== 201 && previous.source !== 201 ? { ...previous.value, outAt } : defaultRules(outAt),
    });
    protected readonly seatedIds = linkedSignal<number[]>(() => this.players().slice(0, MAX_SEATS).map((p) => p.id));
    protected readonly canStart = computed(() => this.seatedIds().length >= MIN_SEATS && this.seatedIds().length <= MAX_SEATS);

    protected toggleSeat(playerId: number): void {
        this.seatedIds.update((ids) => {
            if (ids.includes(playerId)) return ids.filter((id) => id !== playerId);
            if (ids.length >= MAX_SEATS) return ids;
            // Keep seats in the shared player order.
            return this.players().map((p) => p.id).filter((id) => id === playerId || ids.includes(id));
        });
    }

    protected setRule(rule: NumericRule, event: Event): void {
        const value = Number((event.target as HTMLInputElement).value);
        if (!Number.isFinite(value) || value < 0) return;
        this.rules.update((rules) => ({ ...rules, [rule]: Math.round(value) }));
    }

    protected start(): void {
        if (this.canStart()) this.rummy.start(this.rules(), this.seatedIds());
    }

    // ---------- Play ----------

    protected readonly game = this.rummy.game;
    protected readonly table = computed(() => {
        const game = this.game();
        return game ? standings(game, this.players()) : [];
    });
    protected readonly winner = computed(() => {
        const game = this.game();
        return game ? winner(game, this.table()) : undefined;
    });
    protected readonly hasLimit = computed(() => this.game()?.rules.outAt != null);
    protected readonly roundNumber = computed(() => (this.game()?.rounds.length ?? 0) + 1);
    protected readonly activePlayers = computed(() => this.table().filter((s) => !s.eliminated).map((s) => s.player));

    /** Lowest total among players still in, highlighted in the totals row. */
    protected readonly leaderId = computed(() => {
        if (!this.game()?.rounds.length) return undefined;
        const active = this.table().filter((s) => !s.eliminated);
        const lowest = Math.min(...active.map((s) => s.total));
        const leaders = active.filter((s) => s.total === lowest);
        return leaders.length === 1 ? leaders[0].player.id : undefined;
    });

    protected readonly lastRoundSummary = computed(() => {
        const game = this.game();
        const round = game?.rounds.at(-1);
        if (!round) return '';
        const winnerEntry = round.entries.find((e) => e.kind === 'won');
        const name = this.players().find((p) => p.id === winnerEntry?.playerId)?.name ?? 'Someone';
        return `${name} won deal ${game!.rounds.length}.`;
    });

    protected entryFor(roundIndex: number, playerId: number): RummyEntry | undefined {
        return this.game()?.rounds[roundIndex]?.entries.find((e) => e.playerId === playerId);
    }

    protected toGo(standing: RummyStanding): number {
        return (this.game()?.rules.outAt ?? 0) - standing.total;
    }

    protected changeOutAt(outAt: number | null): void {
        this.rummy.setOutAt(outAt);
    }

    protected rejoin(standing: RummyStanding): void {
        this.rummy.rejoin(standing, this.table());
    }

    protected undo(): void {
        this.rummy.undo();
    }

    protected clearPoints(): void {
        if (window.confirm('Clear all points in this game? Players and rules stay the same.')) this.rummy.clearPoints();
    }

    protected newGame(): void {
        const game = this.game();
        if (game && !this.winner() && game.rounds.length && !window.confirm('Start a new game? The current points will be cleared.')) return;
        if (game) {
            this.outAt.set(game.rules.outAt);
            this.rules.set(game.rules);
            this.seatedIds.set(game.playerIds.filter((id) => this.players().some((p) => p.id === id)));
        }
        this.entryForm.set(null);
        this.rummy.clear();
    }

    protected clearAllData(): void {
        if (window.confirm('Clear ALL saved game data on this device? Players, scores, Rummy points and custom lists will be removed.')) {
            this.gameState.clearAllData();
        }
    }

    // ---------- Add / edit points ----------

    protected readonly entryForm = signal<EntryForm | null>(null);

    protected addPoints(): void {
        this.entryForm.set({ index: null, number: this.roundNumber(), players: this.activePlayers(), entries: null });
    }

    protected editRound(index: number): void {
        const round = this.game()?.rounds[index];
        if (!round) return;
        const players = this.table()
            .map((s) => s.player)
            .filter((player) => round.entries.some((e) => e.playerId === player.id));
        this.entryForm.set({ index, number: index + 1, players, entries: round.entries });
    }

    protected saveEntry(entries: RummyEntry[]): void {
        const index = this.entryForm()?.index ?? null;
        if (index === null) this.rummy.addRound(entries);
        else this.rummy.updateRound(index, entries);
        this.closeEntry();
    }

    /** Back to the points table, with focus on its heading. */
    protected closeEntry(): void {
        this.entryForm.set(null);
        afterNextRender(() => document.getElementById('points-title')?.focus(), { injector: this.injector });
    }
}
