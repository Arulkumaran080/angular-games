import { Service, signal } from '@angular/core';
import { readJson } from '../services/game-models';
import { type RummyEntry, type RummyGame, type RummyRules, type RummyStanding, defaultRules } from './rummy-rules';

export const RUMMY_STORAGE_KEY = 'rummy-game';

interface StoredRules extends Partial<RummyRules> {
    /** Older saves described the limit with a game mode. */
    mode?: string;
    poolLimit?: number;
}

function readGame(): RummyGame | null {
    const stored = readJson<(Partial<RummyGame> & { rules?: StoredRules }) | null>(RUMMY_STORAGE_KEY, null);
    if (!stored?.rules || !Array.isArray(stored.playerIds) || !Array.isArray(stored.rounds)) return null;

    const { mode, poolLimit, ...rules } = stored.rules;
    const outAt = rules.outAt !== undefined ? rules.outAt : mode?.startsWith('pool') ? (poolLimit ?? 101) : null;
    return {
        rules: { ...defaultRules(outAt), ...rules, outAt },
        playerIds: stored.playerIds,
        rounds: stored.rounds,
        rejoins: Array.isArray(stored.rejoins) ? stored.rejoins : [],
    };
}

/** The Rummy game in progress, saved on this device so a refresh doesn't lose the points. */
@Service()
export class RummyGameService {
    readonly game = signal<RummyGame | null>(readGame());

    start(rules: RummyRules, playerIds: number[]): void {
        this.save({ rules, playerIds, rounds: [], rejoins: [] });
    }

    addRound(entries: RummyEntry[]): void {
        this.change((game) => ({ ...game, rounds: [...game.rounds, { entries }] }));
    }

    updateRound(index: number, entries: RummyEntry[]): void {
        this.change((game) => ({ ...game, rounds: game.rounds.map((round, i) => (i === index ? { entries } : round)) }));
    }

    setOutAt(outAt: number | null): void {
        this.change((game) => ({ ...game, rules: { ...game.rules, outAt } }));
    }

    /** An out player buys back in one point above the highest active player. */
    rejoin(target: RummyStanding, table: RummyStanding[]): void {
        this.change((game) => {
            if (!target.canRejoin) return game;
            const highest = Math.max(0, ...table.filter((s) => !s.eliminated).map((s) => s.total));
            const rejoin = { playerId: target.player.id, afterRound: game.rounds.length, adjustment: highest + 1 - target.total };
            return { ...game, rejoins: [...game.rejoins, rejoin] };
        });
    }

    /** Undoes the latest rejoin made after the last deal, otherwise the last deal. */
    undo(): void {
        this.change((game) => {
            const lastRejoin = game.rejoins.at(-1);
            if (lastRejoin && lastRejoin.afterRound >= game.rounds.length) {
                return { ...game, rejoins: game.rejoins.slice(0, -1) };
            }
            const rounds = game.rounds.slice(0, -1);
            return { ...game, rounds, rejoins: game.rejoins.filter((r) => r.afterRound <= rounds.length) };
        });
    }

    /** Wipes the points but keeps the same players and rules. */
    clearPoints(): void {
        this.change((game) => ({ ...game, rounds: [], rejoins: [] }));
    }

    clear(): void {
        this.game.set(null);
        localStorage.removeItem(RUMMY_STORAGE_KEY);
    }

    private change(update: (game: RummyGame) => RummyGame): void {
        const game = this.game();
        if (game) this.save(update(game));
    }

    private save(game: RummyGame): void {
        this.game.set(game);
        localStorage.setItem(RUMMY_STORAGE_KEY, JSON.stringify(game));
    }
}
