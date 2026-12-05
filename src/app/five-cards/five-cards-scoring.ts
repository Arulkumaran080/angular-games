/** A player may discard (call a show) only when their hand is worth less than this. */
export const SHOW_BELOW = 10;
export const WRONG_DISCARD_PENALTY = 80;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;

/** How a player finished a round. */
export type FiveCardsKind = 'won' | 'wrong' | 'points';

export interface FiveCardsEntry {
    playerId: number;
    kind: FiveCardsKind;
    points: number;
}

export interface FiveCardsRound {
    entries: FiveCardsEntry[];
}

export const KIND_LABELS: Record<FiveCardsKind, string> = {
    won: 'Won',
    wrong: 'Wrong discard',
    points: 'Points',
};

/**
 * Points a player takes. A winner takes 0. A wrong discard takes the 80 penalty and, by the
 * rules, everyone else takes 0 that round. Otherwise players take the points entered.
 */
export function pointsFor(kind: FiveCardsKind, entered: number, someoneDiscardedWrong: boolean): number {
    if (kind === 'won') return 0;
    if (kind === 'wrong') return WRONG_DISCARD_PENALTY;
    return someoneDiscardedWrong ? 0 : Math.max(0, Math.round(entered));
}
