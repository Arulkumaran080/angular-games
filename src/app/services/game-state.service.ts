import { Service, signal } from '@angular/core';
import { type Player, type Score, readJson } from './game-models';

export type { Player, Score } from './game-models';

const defaultPlayers: Player[] = [
    { id: 1, name: 'Player 1' },
    { id: 2, name: 'Player 2' },
    { id: 3, name: 'Player 3' },
];

function readArray<T>(key: string, fallback: T[]): T[] {
    const value = readJson<unknown>(key, fallback);
    return Array.isArray(value) ? (value as T[]) : fallback;
}

@Service()
export class GameStateService {
    readonly players = signal<Player[]>(readArray('players', defaultPlayers));
    readonly imposterScores = signal<Score[]>(readArray('imposter-scores', []));
    readonly dumsharadsScores = signal<Score[]>(readArray('dumsharads-scores', []));

    updateImposterScores(scores: Score[]): void {
        this.imposterScores.set(scores);
        localStorage.setItem('imposter-scores', JSON.stringify(scores));
    }

    updateDumsharadsScores(scores: Score[]): void {
        this.dumsharadsScores.set(scores);
        localStorage.setItem('dumsharads-scores', JSON.stringify(scores));
    }

    updatePlayers(players: Player[]): void {
        this.players.set(players);
        localStorage.setItem('players', JSON.stringify(players));
    }

    /** Ids are never reused, so a new player can't inherit a removed player's scores. */
    nextPlayerId(): number {
        const allIds = [
            ...this.players().map((p) => p.id),
            ...this.imposterScores().map((s) => s.playerId),
            ...this.dumsharadsScores().map((s) => s.playerId),
        ];
        return Math.max(0, ...allIds) + 1;
    }

    resetAll(): void {
        localStorage.removeItem('players');
        localStorage.removeItem('imposter-scores');
        localStorage.removeItem('dumsharads-scores');
        this.players.set(defaultPlayers);
        this.imposterScores.set([]);
        this.dumsharadsScores.set([]);
    }
}
