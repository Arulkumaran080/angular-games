import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameStateService, type Score } from '../services/game-state.service';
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
                const imposter = scoreFor(this.gameState.imposterScores(), player.id);
                const dumsharads = scoreFor(this.gameState.dumsharadsScores(), player.id);
                const backtalk = scoreFor(this.gameState.backtalkScores(), player.id);
                return { player, imposter, dumsharads, backtalk, total: imposter + dumsharads + backtalk };
            })
            .sort((a, b) => b.total - a.total),
    );

    protected readonly view = signal<'stats' | 'ranking'>('stats');
    protected readonly players = this.gameState.players;
    protected readonly gameCount = 5;
    protected readonly grandTotal = computed(() => this.imposterTotal() + this.dumsharadsTotal() + this.backtalkTotal());

    protected initial(name: string): string {
        return name.trim().charAt(0).toUpperCase() || '?';
    }

    protected readonly leader = computed(() => {
        const top = this.allScores()[0];
        return top && top.total > 0 ? top : undefined;
    });

    protected readonly imposterTotal = computed(() => this.totalFor(this.gameState.imposterScores()));
    protected readonly dumsharadsTotal = computed(() => this.totalFor(this.gameState.dumsharadsScores()));
    protected readonly backtalkTotal = computed(() => this.totalFor(this.gameState.backtalkScores()));

    /** Total points earned by players who are still at the table. */
    private totalFor(scores: Score[]): number {
        return this.gameState.players().reduce((sum, player) => sum + scoreFor(scores, player.id), 0);
    }

    protected clearStorage(): void {
        const confirmed = window.confirm(
            'Clear ALL saved game data on this device? Players, scores, Rummy points and custom lists will be removed. This cannot be undone.',
        );
        if (confirmed) this.gameState.clearAllData();
    }
}
