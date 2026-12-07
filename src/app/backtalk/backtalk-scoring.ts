import type { Score } from '../services/game-models';
import { scoreFor } from '../services/game-models';

export const GUESSER_POINTS = 2;
export const SPEAKER_POINTS = 1;

/** Lowercase, no punctuation or extra spaces, so "Ice-cream!" matches "ice cream". */
export function normalizeGuess(text: string): string {
    return text
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();
}

export function guessMatches(guess: string, word: string): boolean {
    const target = normalizeGuess(word);
    return !!target && normalizeGuess(guess) === target;
}

/** Adds one round's points: each correct guesser gets GUESSER_POINTS, the speaker SPEAKER_POINTS per correct guesser. */
export function awardRound(scores: Score[], playerIds: number[], speakerId: number, correctIds: number[]): Score[] {
    return playerIds.map((playerId) => {
        let points = scoreFor(scores, playerId);
        if (playerId === speakerId) points += SPEAKER_POINTS * correctIds.length;
        else if (correctIds.includes(playerId)) points += GUESSER_POINTS;
        return { playerId, points };
    });
}
