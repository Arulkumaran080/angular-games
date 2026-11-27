import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { GameStateService, type Player, type Score } from '../services/game-state.service';
import { scoreFor } from '../services/game-models';

interface BoardEntry { player: Player; points: number; }

@Component({
    selector: 'app-standings',
    templateUrl: './standings.component.html',
    styleUrl: './standings.component.css',
})
export class StandingsComponent {
    private readonly router = inject(Router);
    private readonly gameState = inject(GameStateService);

    readonly players = this.gameState.players;

    protected readonly imposterBoard = computed(() => this.boardFor(this.gameState.imposterScores()));
    protected readonly dumsharadsBoard = computed(() => this.boardFor(this.gameState.dumsharadsScores()));
    protected readonly imposterLeader = computed(() => this.imposterBoard()[0]?.player);
    protected readonly dumsharadsLeader = computed(() => this.dumsharadsBoard()[0]?.player);

    protected readonly allScores = computed(() =>
        this.players()
            .map((player) => {
                const imposter = scoreFor(this.gameState.imposterScores(), player.id);
                const dumsharads = scoreFor(this.gameState.dumsharadsScores(), player.id);
                return { player, imposter, dumsharads, total: imposter + dumsharads };
            })
            .sort((a, b) => b.total - a.total),
    );

    /** Scores for current players only, highest first. */
    private boardFor(scores: Score[]): BoardEntry[] {
        return scores
            .map((score) => ({ player: this.players().find((p) => p.id === score.playerId), points: score.points }))
            .filter((entry): entry is BoardEntry => entry.player !== undefined)
            .sort((a, b) => b.points - a.points);
    }

    protected back(): void {
        this.router.navigate(['/home']);
    }

    protected clearStorage(): void {
        const confirmed = window.confirm(
            'Are you sure you want to clear all players and game scores? This action cannot be undone.'
        );
        if (confirmed) this.gameState.resetAll();
    }
}
