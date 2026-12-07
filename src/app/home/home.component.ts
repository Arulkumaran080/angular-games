import { Component, computed, inject, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { GameStateService, SCORED_GAMES } from '../services/game-state.service';
import { scoreFor } from '../services/game-models';
import { IconComponent } from '../shared/icon.component';

type GameKind = 'party' | 'score';
type GameFilter = 'all' | GameKind;

interface GameCard {
    id: 'imposter' | 'dumsharads' | 'backtalk' | 'tilt-tales' | 'sketchy' | 'short-fuse' | 'liars-clock' | 'rummy' | 'five-cards';
    title: string;
    description: string;
    kind: GameKind;
    players: string;
    tag?: string;
    /** Portrait cover art. */
    cover: string;
    /** Colour glow for the featured banner behind the cover. */
    tint: string;
}

const filters: { id: GameFilter; label: string }[] = [
    { id: 'all', label: 'All games' },
    { id: 'party', label: 'Party' },
    { id: 'score', label: 'Score keepers' },
];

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
            id: 'tilt-tales',
            title: 'Tilt Tales',
            description: 'Phone on your forehead. Guess fast.',
            kind: 'party',
            players: '2+',
            tag: 'New',
            cover: 'images/covers/tilt-tales.svg',
            tint: '#0f8a6a',
        },
        {
            id: 'sketchy',
            title: 'Sketchy',
            description: 'One line each. One faker.',
            kind: 'party',
            players: '3+',
            tag: 'New',
            cover: 'images/covers/sketchy.svg',
            tint: '#c2410c',
        },
        {
            id: 'short-fuse',
            title: 'Short Fuse',
            description: 'Say a word, pass the bomb.',
            kind: 'party',
            players: '2+',
            tag: 'New',
            cover: 'images/covers/short-fuse.svg',
            tint: '#b91c1c',
        },
        {
            id: 'liars-clock',
            title: "Liar's Clock",
            description: 'True story or tall tale?',
            kind: 'party',
            players: '2+',
            tag: 'New',
            cover: 'images/covers/liars-clock.svg',
            tint: '#6d28d9',
        },
        {
            id: 'backtalk',
            title: 'Backtalk',
            description: 'Say it backwards, guess it forwards.',
            kind: 'party',
            players: '2+',
            cover: 'images/covers/backtalk.svg',
            tint: '#1b6fa8',
        },
        {
            id: 'imposter',
            title: 'Imposter',
            description: 'One player is faking it.',
            kind: 'party',
            players: '3+',
            tag: 'Hot',
            cover: 'images/covers/imposter.svg',
            tint: '#8a1f4a',
        },
        {
            id: 'dumsharads',
            title: 'Dumsharads',
            description: 'Act it out, no words.',
            kind: 'party',
            players: '3+',
            cover: 'images/covers/dumsharads.svg',
            tint: '#a3341a',
        },
        {
            id: 'rummy',
            title: 'Rummy',
            description: 'Score keeper with every rule.',
            kind: 'score',
            players: '2+',
            cover: 'images/covers/rummy.svg',
            tint: '#14653f',
        },
        {
            id: 'five-cards',
            title: 'Five Cards',
            description: 'Lowest hand calls the show.',
            kind: 'score',
            players: '2+',
            cover: 'images/covers/five-cards.svg',
            tint: '#2a3a9e',
        },
    ];

    protected readonly filters = filters;
    protected readonly filter = signal<GameFilter>('all');
    protected readonly featured = this.games.filter((game) => game.tag);
    protected readonly visibleGames = computed(() => {
        const filter = this.filter();
        return filter === 'all' ? this.games : this.games.filter((game) => game.kind === filter);
    });

    protected readonly playerCount = computed(() => this.gameState.players().length);

    protected readonly leaders = computed(() =>
        this.gameState
            .players()
            .map((player) => {
                const byGame = SCORED_GAMES.map((game) => ({
                    title: game.title,
                    points: scoreFor(this.gameState.scores(game.id)(), player.id),
                }));
                const total = byGame.reduce((sum, game) => sum + game.points, 0);
                const best = byGame
                    .filter((game) => game.points > 0)
                    .sort((a, b) => b.points - a.points)
                    .slice(0, 2)
                    .map((game) => `${game.title} ${game.points}`)
                    .join(' · ');
                return { player, total, best: best || 'No points yet' };
            })
            .sort((a, b) => b.total - a.total)
            .slice(0, 3),
    );

    protected readonly hasScores = computed(() => this.leaders().some((entry) => entry.total > 0));

    protected navigateToGame(gameId: GameCard['id']): void {
        this.router.navigate(['/player-select', gameId]);
    }
}
