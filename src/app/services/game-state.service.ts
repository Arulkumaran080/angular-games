import { Service, type WritableSignal, signal } from '@angular/core';
import { type Player, type Score, readJson } from './game-models';

export type { Player, Score } from './game-models';

/** Party games that keep points; their scores add up on the Scores page. */
export const SCORED_GAMES = [
    { id: 'imposter', title: 'Imposter', short: 'Imp' },
    { id: 'dumsharads', title: 'Dumsharads', short: 'Dum' },
    { id: 'backtalk', title: 'Backtalk', short: 'Back' },
    { id: 'tilt-tales', title: 'Tilt Tales', short: 'Tilt' },
    { id: 'sketchy', title: 'Sketchy', short: 'Sket' },
    { id: 'short-fuse', title: 'Short Fuse', short: 'Fuse' },
    { id: 'liars-clock', title: "Liar's Clock", short: 'Liar' },
] as const;

export type ScoredGameId = (typeof SCORED_GAMES)[number]['id'];

const defaultPlayers: Player[] = [
    { id: 1, name: 'Player 1' },
    { id: 2, name: 'Player 2' },
    { id: 3, name: 'Player 3' },
];

function readArray<T>(key: string, fallback: T[]): T[] {
    const value = readJson<unknown>(key, fallback);
    return Array.isArray(value) ? (value as T[]) : fallback;
}

const storageKey = (gameId: ScoredGameId) => `${gameId}-scores`;

@Service()
export class GameStateService {
    readonly players = signal<Player[]>(readArray('players', defaultPlayers));

    private readonly scoreSignals = Object.fromEntries(
        SCORED_GAMES.map(({ id }) => [id, signal<Score[]>(readArray(storageKey(id), []))]),
    ) as Record<ScoredGameId, WritableSignal<Score[]>>;

    readonly imposterScores = this.scoreSignals.imposter.asReadonly();
    readonly dumsharadsScores = this.scoreSignals.dumsharads.asReadonly();
    readonly backtalkScores = this.scoreSignals.backtalk.asReadonly();

    scores(gameId: ScoredGameId) {
        return this.scoreSignals[gameId].asReadonly();
    }

    updateScores(gameId: ScoredGameId, scores: Score[]): void {
        this.scoreSignals[gameId].set(scores);
        localStorage.setItem(storageKey(gameId), JSON.stringify(scores));
    }

    /** Adds points to players; anyone not listed keeps their score. */
    addPoints(gameId: ScoredGameId, points: Record<number, number>): void {
        const current = this.scoreSignals[gameId]();
        const ids = new Set([...current.map((s) => s.playerId), ...Object.keys(points).map(Number)]);
        const next = [...ids].map((playerId) => ({
            playerId,
            points: (current.find((s) => s.playerId === playerId)?.points ?? 0) + (points[playerId] ?? 0),
        }));
        this.updateScores(gameId, next);
    }

    updateImposterScores(scores: Score[]): void {
        this.updateScores('imposter', scores);
    }

    updateDumsharadsScores(scores: Score[]): void {
        this.updateScores('dumsharads', scores);
    }

    updateBacktalkScores(scores: Score[]): void {
        this.updateScores('backtalk', scores);
    }

    updatePlayers(players: Player[]): void {
        this.players.set(players);
        localStorage.setItem('players', JSON.stringify(players));
    }

    /** Ids are never reused, so a new player can't inherit a removed player's scores. */
    nextPlayerId(): number {
        const allIds = [
            ...this.players().map((p) => p.id),
            ...SCORED_GAMES.flatMap(({ id }) => this.scoreSignals[id]().map((s) => s.playerId)),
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
