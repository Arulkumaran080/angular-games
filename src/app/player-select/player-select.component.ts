import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { GameStateService } from '../services/game-state.service';
import { IconComponent } from '../shared/icon.component';

type GameId = 'imposter' | 'dumsharads' | 'rummy' | 'five-cards';

const gameTitles: Record<GameId, string> = { imposter: 'Imposter', dumsharads: 'Dumsharads', rummy: 'Rummy', 'five-cards': 'Five Cards' };
/** The card games can be played heads-up; the party games need at least three. */
const minPlayersFor: Record<GameId, number> = { imposter: 3, dumsharads: 3, rummy: 2, 'five-cards': 2 };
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

    /** Bound from the `:gameId` route param via `withComponentInputBinding()`. */
    readonly gameId = input<string>('imposter');

    protected readonly validGameId = computed<GameId>(() => {
        const id = this.gameId();
        return id === 'dumsharads' || id === 'rummy' || id === 'five-cards' ? id : 'imposter';
    });
    protected readonly gameTitle = computed(() => gameTitles[this.validGameId()]);
    protected readonly minPlayers = computed(() => minPlayersFor[this.validGameId()]);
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
        this.router.navigate([`/${this.validGameId()}`]);
    }

    protected back(): void {
        this.router.navigate(['/home']);
    }
}
