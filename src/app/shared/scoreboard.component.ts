import { Component, computed, inject, input } from '@angular/core';
import { GameStateService, type ScoredGameId } from '../services/game-state.service';
import { scoreFor } from '../services/game-models';

/** Points table for one party game, with a link to clear that game's scores. */
@Component({
    selector: 'app-scoreboard',
    host: { style: 'display: block' },
    styles: `
        .danger-link { margin-top: 8px; }
    `,
    template: `
        <section class="scoreboard panel">
            <div class="panel-heading">
                <div>
                    <p class="panel-index">SCOREBOARD</p>
                    <h2>{{ title() }} points</h2>
                </div>
                @if (leader(); as top) {
                <strong class="leader-label">{{ top.name }} leads</strong>
                }
            </div>
            @for (row of rows(); track row.player.id) {
            <div class="score-row">
                <span>{{ row.player.name }}</span>
                <strong>{{ row.points }} pts</strong>
            </div>
            }
            <button class="danger-link" type="button" (click)="clear()">Clear {{ title() }} scores</button>
        </section>
    `,
})
export class ScoreboardComponent {
    private readonly gameState = inject(GameStateService);

    readonly gameId = input.required<ScoredGameId>();
    readonly title = input.required<string>();

    protected readonly rows = computed(() => {
        const scores = this.gameState.scores(this.gameId())();
        return this.gameState.players().map((player) => ({ player, points: scoreFor(scores, player.id) }));
    });

    protected readonly leader = computed(() => {
        const top = [...this.rows()].sort((a, b) => b.points - a.points)[0];
        return top && top.points > 0 ? top.player : undefined;
    });

    protected clear(): void {
        this.gameState.updateScores(this.gameId(), []);
    }
}
