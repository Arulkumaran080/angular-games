import { Service, signal } from '@angular/core';
import { readJson } from '../services/game-models';
import type { FiveCardsRound } from './five-cards-scoring';

const STORAGE_KEY = 'five-cards-game';

export interface FiveCardsGame {
    playerIds: number[];
    rounds: FiveCardsRound[];
}

function readGame(): FiveCardsGame | null {
    const stored = readJson<Partial<FiveCardsGame> | null>(STORAGE_KEY, null);
    if (!stored || !Array.isArray(stored.playerIds) || !Array.isArray(stored.rounds)) return null;
    // Ignore rounds saved in an older format.
    const rounds = stored.rounds.filter((r): r is FiveCardsRound => Array.isArray(r?.entries));
    return { playerIds: stored.playerIds, rounds };
}

/** The Five Cards points table, saved on this device. */
@Service()
export class FiveCardsGameService {
    readonly game = signal<FiveCardsGame | null>(readGame());

    start(playerIds: number[]): void {
        this.save({ playerIds, rounds: [] });
    }

    addRound(round: FiveCardsRound): void {
        this.change((game) => ({ ...game, rounds: [...game.rounds, round] }));
    }

    updateRound(index: number, round: FiveCardsRound): void {
        this.change((game) => ({ ...game, rounds: game.rounds.map((r, i) => (i === index ? round : r)) }));
    }

    undo(): void {
        this.change((game) => ({ ...game, rounds: game.rounds.slice(0, -1) }));
    }

    /** Wipes the points but keeps the same players. */
    clearPoints(): void {
        this.change((game) => ({ ...game, rounds: [] }));
    }

    clear(): void {
        this.game.set(null);
        localStorage.removeItem(STORAGE_KEY);
    }

    private change(update: (game: FiveCardsGame) => FiveCardsGame): void {
        const game = this.game();
        if (game) this.save(update(game));
    }

    private save(game: FiveCardsGame): void {
        this.game.set(game);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
    }
}
