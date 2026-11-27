export interface Player { id: number; name: string; }
export interface Score { playerId: number; points: number; }
export interface CustomList { heading: string; values: string; }

export function readJson<T>(key: string, fallback: T): T {
    try {
        const stored = localStorage.getItem(key);
        return stored === null ? fallback : (JSON.parse(stored) as T);
    } catch {
        return fallback;
    }
}

export function parseValues(values: string): string[] {
    return [...new Set(values.split(',').map((value) => value.trim()).filter(Boolean))];
}

export function readCustomLists(key: string, legacyHeadingKey: string, legacyValuesKey: string, fallbackHeading: string): CustomList[] {
    const parsed = readJson<unknown>(key, null);
    if (Array.isArray(parsed)) {
        return parsed.filter(
            (list): list is CustomList =>
                typeof list?.heading === 'string' && typeof list?.values === 'string' && !!list.heading.trim() && !!list.values.trim(),
        );
    }

    const legacyValues = localStorage.getItem(legacyValuesKey) ?? '';
    if (!legacyValues.trim()) return [];

    return [{ heading: localStorage.getItem(legacyHeadingKey) || fallbackHeading, values: legacyValues }];
}

/** Unbiased Fisher–Yates shuffle; returns a new array. */
export function shuffle<T>(items: readonly T[]): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

export function scoreFor(scores: Score[], playerId: number): number {
    return scores.find((score) => score.playerId === playerId)?.points ?? 0;
}
