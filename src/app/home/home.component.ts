import { Component, computed, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { Router } from '@angular/router';
import { GameStateService, type Score } from '../services/game-state.service';

interface GameCard {
    id: string;
    title: string;
    description: string;
    badge: string;
    icon: string;
    image: string;
    route: string;
}

function highScore(scores: Score[]): number {
    return scores.length === 0 ? 0 : Math.max(...scores.map((s) => s.points));
}

@Component({
    selector: 'app-home',
    templateUrl: './home.component.html',
    styleUrl: './home.component.css',
    imports: [NgOptimizedImage],
})
export class HomeComponent {
    private readonly router = inject(Router);
    private readonly gameState = inject(GameStateService);

    protected readonly games: GameCard[] = [
        {
            id: 'imposter',
            title: 'Imposter',
            description: "Everyone knows the word. One person doesn't. Find the fake.",
            badge: '01 / MAIN EVENT',
            icon: '◉',
            image: '/images/imposter.svg',
            route: '/imposter',
        },
        {
            id: 'dumsharads',
            title: 'Dumsharads',
            description: 'Pick a title, keep quiet, and let your acting do the talking.',
            badge: '02 / ACT IT OUT',
            icon: '✦',
            image: '/images/dumsharads.svg',
            route: '/dumsharads',
        },
    ];

    protected readonly imposterHighScore = computed(() => highScore(this.gameState.imposterScores()));
    protected readonly dumsharadsHighScore = computed(() => highScore(this.gameState.dumsharadsScores()));

    protected navigateToGame(gameId: string): void {
        this.router.navigate(['/player-select', gameId]);
    }

    protected viewScoreboard(): void {
        this.router.navigate(['/standings']);
    }
}
