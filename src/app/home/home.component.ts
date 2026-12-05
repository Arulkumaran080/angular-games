import { Component, computed, inject } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { GameStateService } from '../services/game-state.service';
import { scoreFor } from '../services/game-models';
import { IconComponent } from '../shared/icon.component';

interface GameCard {
    id: 'imposter' | 'dumsharads' | 'rummy' | 'five-cards';
    title: string;
    description: string;
    tag?: string;
    image: string;
}

@Component({
    selector: 'app-home',
    templateUrl: './home.component.html',
    styleUrl: './home.component.css',
    imports: [NgOptimizedImage, RouterLink, IconComponent],
})
export class HomeComponent {
    private readonly router = inject(Router);
    private readonly gameState = inject(GameStateService);

    protected readonly games: GameCard[] = [
        {
            id: 'imposter',
            title: 'Imposter',
            description: 'One player is faking it.',
            tag: 'Hot',
            image: 'images/imposter.svg',
        },
        {
            id: 'dumsharads',
            title: 'Dumsharads',
            description: 'Act it out, no words.',
            image: 'images/dumsharads.svg',
        },
        {
            id: 'rummy',
            title: 'Rummy',
            description: 'Score keeper with every rule.',
            image: 'images/rummy.svg',
        },
        {
            id: 'five-cards',
            title: 'Five Cards',
            description: 'Lowest hand calls the show.',
            tag: 'New',
            image: 'images/five-cards.svg',
        },
    ];

    protected readonly playerCount = computed(() => this.gameState.players().length);

    protected readonly leaders = computed(() =>
        this.gameState
            .players()
            .map((player) => {
                const imposter = scoreFor(this.gameState.imposterScores(), player.id);
                const dumsharads = scoreFor(this.gameState.dumsharadsScores(), player.id);
                return { player, imposter, dumsharads, total: imposter + dumsharads };
            })
            .sort((a, b) => b.total - a.total)
            .slice(0, 3),
    );

    protected readonly hasScores = computed(() => this.leaders().some((entry) => entry.total > 0));

    protected navigateToGame(gameId: GameCard['id']): void {
        this.router.navigate(['/player-select', gameId]);
    }
}
