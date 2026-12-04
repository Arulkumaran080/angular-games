import type { Player } from '../services/game-models';

/** How a player finished a deal. */
export type EntryKind = 'won' | 'count' | 'first-drop' | 'middle-drop' | 'full-count' | 'wrong-show';

export interface RummyRules {
    /** A player whose total reaches this is out. `null` = no limit, points keep adding. */
    outAt: number | null;
    /** Drop before drawing a card. */
    firstDrop: number;
    /** Drop after drawing at least one card. */
    middleDrop: number;
    /** Cap on any one deal; also the full-count and wrong-show penalty. */
    maxPoints: number;
}

export interface RummyEntry {
    playerId: number;
    kind: EntryKind;
    points: number;
}

export interface RummyRound {
    entries: RummyEntry[];
}

export interface RummyRejoin {
    playerId: number;
    /** Number of rounds played when the player rejoined. */
    afterRound: number;
    /** Added to the player's total so it lands one above the highest active player. */
    adjustment: number;
}

export interface RummyGame {
    rules: RummyRules;
    playerIds: number[];
    rounds: RummyRound[];
    rejoins: RummyRejoin[];
}

export interface RummyStanding {
    player: Player;
    total: number;
    eliminated: boolean;
    rejoins: number;
    dealsWon: number;
    canRejoin: boolean;
}

/** Built-in "out at" limits; `null` means no limit. */
export const OUT_AT_PRESETS: (number | null)[] = [null, 101, 201, 301, 501];

export const MIN_SEATS = 2;
export const MAX_SEATS = 6;

export function defaultRules(outAt: number | null = null): RummyRules {
    // Pool 201 traditionally uses bigger drops.
    return outAt === 201
        ? { outAt, firstDrop: 25, middleDrop: 50, maxPoints: 80 }
        : { outAt, firstDrop: 20, middleDrop: 40, maxPoints: 80 };
}

export function outAtLabel(outAt: number | null): string {
    return outAt === null ? 'No limit' : `Out at ${outAt}`;
}

/** Highest active score at which an out player may still rejoin (79 for 101, 174 for 201). */
export function rejoinCeiling(rules: RummyRules): number {
    return (rules.outAt ?? 0) - rules.firstDrop - 2;
}

export function pointsFor(kind: EntryKind, counted: number, rules: RummyRules): number {
    switch (kind) {
        case 'won':
            return 0;
        case 'first-drop':
            return rules.firstDrop;
        case 'middle-drop':
            return rules.middleDrop;
        case 'full-count':
        case 'wrong-show':
            return rules.maxPoints;
        case 'count':
            return Math.max(0, Math.min(rules.maxPoints, Math.round(counted)));
    }
}

export const ENTRY_LABELS: Record<EntryKind, string> = {
    won: 'Won',
    count: 'Count',
    'first-drop': 'First drop',
    'middle-drop': 'Middle drop',
    'full-count': 'Full count',
    'wrong-show': 'Wrong show',
};

/** Scoreboard in seat order. Each player is checked against the "out at" limit on their own total. */
export function standings(game: RummyGame, players: Player[]): RummyStanding[] {
    const { outAt } = game.rules;
    const seated = game.playerIds
        .map((id) => players.find((player) => player.id === id))
        .filter((player): player is Player => !!player);

    const base = seated.map((player) => {
        let total = 0;
        let dealsWon = 0;
        for (const round of game.rounds) {
            const entry = round.entries.find((e) => e.playerId === player.id);
            if (!entry) continue;
            total += entry.points;
            if (entry.kind === 'won') dealsWon++;
        }
        const playerRejoins = game.rejoins.filter((r) => r.playerId === player.id);
        total += playerRejoins.reduce((sum, r) => sum + r.adjustment, 0);
        const eliminated = outAt !== null && total >= outAt;
        return { player, total, eliminated, rejoins: playerRejoins.length, dealsWon, canRejoin: false };
    });

    if (outAt === null) return base;

    const active = base.filter((s) => !s.eliminated);
    const highest = Math.max(0, ...active.map((s) => s.total));
    const rejoinOpen = active.length >= 2 && highest <= rejoinCeiling(game.rules);
    return base.map((s) => ({ ...s, canRejoin: s.eliminated && rejoinOpen }));
}

/** With an "out at" limit, the last player still in wins. With no limit the game never ends. */
export function winner(game: RummyGame, table: RummyStanding[]): RummyStanding | undefined {
    if (game.rules.outAt === null || table.length < 2 || !game.rounds.length) return undefined;
    const active = table.filter((s) => !s.eliminated);
    return active.length === 1 ? active[0] : undefined;
}
