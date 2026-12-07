import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameStateService, SCORED_GAMES } from '../services/game-state.service';
import { scoreFor } from '../services/game-models';
import { IconComponent } from '../shared/icon.component';

@Component({
    selector: 'app-standings',
    templateUrl: './standings.component.html',
    styleUrl: './standings.component.css',
    imports: [RouterLink, IconComponent],
})
export class StandingsComponent {
    private readonly gameState = inject(GameStateService);

    protected readonly allScores = computed(() =>
        this.gameState
            .players()
            .map((player) => {
                const byGame = SCORED_GAMES.map((game) => ({
                    ...game,
                    points: scoreFor(this.gameState.scores(game.id)(), player.id),
                }));
                const total = byGame.reduce((sum, game) => sum + game.points, 0);
                const top = [...byGame].sort((a, b) => b.points - a.points)[0];
                return { player, total, topGame: top && top.points > 0 ? top.title : '–' };
            })
            .sort((a, b) => b.total - a.total),
    );

    /** Points earned in each game by players who are still at the table. */
    protected readonly gameTotals = computed(() =>
        SCORED_GAMES.map((game) => ({
            ...game,
            total: this.gameState
                .players()
                .reduce((sum, player) => sum + scoreFor(this.gameState.scores(game.id)(), player.id), 0),
        })),
    );

    protected readonly view = signal<'stats' | 'ranking'>('stats');
    protected readonly players = this.gameState.players;
    protected readonly gameCount = SCORED_GAMES.length + 2;
    protected readonly grandTotal = computed(() => this.gameTotals().reduce((sum, game) => sum + game.total, 0));

    protected initial(name: string): string {
        return name.trim().charAt(0).toUpperCase() || '?';
    }

    protected readonly leader = computed(() => {
        const top = this.allScores()[0];
        return top && top.total > 0 ? top : undefined;
    });

    protected clearStorage(): void {
        const confirmed = window.confirm(
            'Clear ALL saved game data on this device? Players, scores, Rummy points and custom lists will be removed. This cannot be undone.',
        );
        if (confirmed) this.gameState.clearAllData();
    }
}
