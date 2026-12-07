import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { GameStateService } from '../services/game-state.service';
import { IconComponent } from '../shared/icon.component';

type GameId = 'imposter' | 'dumsharads' | 'backtalk' | 'tilt-tales' | 'sketchy' | 'short-fuse' | 'liars-clock' | 'rummy' | 'five-cards';

const gameTitles: Record<GameId, string> = {
    imposter: 'Imposter',
    dumsharads: 'Dumsharads',
    backtalk: 'Backtalk',
    'tilt-tales': 'Tilt Tales',
    sketchy: 'Sketchy',
    'short-fuse': 'Short Fuse',
    'liars-clock': "Liar's Clock",
    rummy: 'Rummy',
    'five-cards': 'Five Cards',
};
/** Most games work with two; Imposter, Dumsharads and Sketchy need a third player. */
const minPlayersFor: Record<GameId, number> = {
    imposter: 3,
    dumsharads: 3,
    backtalk: 2,
    'tilt-tales': 2,
    sketchy: 3,
    'short-fuse': 2,
    'liars-clock': 2,
    rummy: 2,
    'five-cards': 2,
};
const MAX_PLAYERS = 12;

@Component({
    selector: 'app-player-select',
    templateUrl: './player-select.component.html',
    styleUrl: './player-select.component.css',
    imports: [IconComponent],
})
export class PlayerSelectComponent {
    private readonly router = inject(Router);
    protected readonly gameState = inject(GameStateService);

    /** Bound from the `:gameId` route param via `withComponentInputBinding()`; absent when editing players from the tab bar. */
    readonly gameId = input<string>();

    protected readonly validGameId = computed<GameId | null>(() => {
        const id = this.gameId();
        return id && id in gameTitles ? (id as GameId) : null;
    });
    protected readonly gameTitle = computed(() => {
        const id = this.validGameId();
        return id ? gameTitles[id] : null;
    });
    /** Without a game picked, allow the smallest table any game supports. */
    protected readonly minPlayers = computed(() => {
        const id = this.validGameId();
        return id ? minPlayersFor[id] : Math.min(...Object.values(minPlayersFor));
    });
    protected readonly maxPlayers = MAX_PLAYERS;

    protected setPlayerCount(count: number): void {
        const newCount = Math.max(this.minPlayers(), Math.min(MAX_PLAYERS, count));
        const newPlayers = [...this.gameState.players()];

        while (newPlayers.length < newCount) {
            const id = Math.max(this.gameState.nextPlayerId(), ...newPlayers.map((p) => p.id + 1));
            newPlayers.push({ id, name: `Player ${newPlayers.length + 1}` });
        }
        newPlayers.length = newCount;

        this.gameState.updatePlayers(newPlayers);
    }

    /** Allows an empty field while typing; the fallback name is applied on blur. */
    protected updatePlayerName(index: number, event: Event): void {
        this.renamePlayer(index, (event.target as HTMLInputElement).value);
    }

    protected commitPlayerName(index: number, event: Event): void {
        const input = event.target as HTMLInputElement;
        if (!input.value.trim()) {
            input.value = `Player ${index + 1}`;
            this.renamePlayer(index, input.value);
        }
    }

    private renamePlayer(index: number, name: string): void {
        const currentPlayers = this.gameState.players();
        if (!currentPlayers[index]) return;
        const newPlayers = [...currentPlayers];
        newPlayers[index] = { ...newPlayers[index], name };
        this.gameState.updatePlayers(newPlayers);
    }

    protected startGame(): void {
        const id = this.validGameId();
        this.router.navigate([id ? `/${id}` : '/home']);
    }

    protected back(): void {
        this.router.navigate(['/home']);
    }
}
