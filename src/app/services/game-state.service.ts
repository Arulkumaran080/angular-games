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
    readonly backtalkScores = signal<Score[]>(readArray('backtalk-scores', []));

    updateImposterScores(scores: Score[]): void {
        this.imposterScores.set(scores);
        localStorage.setItem('imposter-scores', JSON.stringify(scores));
    }

    updateDumsharadsScores(scores: Score[]): void {
        this.dumsharadsScores.set(scores);
        localStorage.setItem('dumsharads-scores', JSON.stringify(scores));
    }

    updateBacktalkScores(scores: Score[]): void {
        this.backtalkScores.set(scores);
        localStorage.setItem('backtalk-scores', JSON.stringify(scores));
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
            ...this.backtalkScores().map((s) => s.playerId),
        ];
        return Math.max(0, ...allIds) + 1;
    }

    /**
     * Removes every saved item on this device (players, scores, Rummy points, custom lists)
     * except the theme, then reloads so every game starts fresh.
     */
    clearAllData(): void {
        const keep = new Set(['party-theme']);
        for (const key of Object.keys(localStorage)) {
            if (!keep.has(key)) localStorage.removeItem(key);
        }
        location.reload();
    }
}
