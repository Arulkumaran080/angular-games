import { Component, ElementRef, afterNextRender, computed, input, linkedSignal, output, viewChild } from '@angular/core';
import type { Player } from '../services/game-models';
import { ENTRY_LABELS, type EntryKind, type RummyEntry, type RummyRules, pointsFor } from './rummy-rules';

interface DraftEntry {
    kind: EntryKind;
    value: string;
}

const KINDS: EntryKind[] = ['won', 'count', 'first-drop', 'middle-drop', 'full-count', 'wrong-show'];

/** Score sheet for one deal: how each player finished and the points they take. */
@Component({
    selector: 'app-rummy-round-entry',
    host: { class: 'panel round-panel', style: 'display: block' },
    styleUrl: './rummy-round-entry.component.css',
    template: `
        <div class="panel-heading">
            <div>
                <p class="panel-index">DEAL {{ roundNumber() }}</p>
                <h2 #heading tabindex="-1">{{ editing() ? 'Edit deal ' + roundNumber() : 'Add points' }}</h2>
            </div>
        </div>
        <p class="section-blurb">Mark the winner, then each player's drop, full count or counted cards.</p>

        <form (submit)="submit($event)" novalidate>
            @for (player of players(); track player.id) {
            @let entry = draft()[player.id];
            <fieldset class="entry">
                <legend>
                    <span class="entry-name">{{ player.name }}</span>
                    <span class="entry-points">{{ previewPoints(entry) }} pts</span>
                </legend>
                <div class="kind-grid">
                    @for (kind of kinds; track kind) {
                    <label class="kind-chip">
                        <input type="radio" [name]="'kind-' + player.id" [value]="kind" [checked]="entry?.kind === kind"
                            (change)="setKind(player.id, kind)" />
                        <span>
                            {{ labels[kind] }}
                            @if (fixedPoints(kind); as fixed) {
                            <small>{{ fixed }}</small>
                            }
                        </span>
                    </label>
                    }
                </div>
                @if (entry?.kind === 'count') {
                <label class="field-label" [for]="'count-' + player.id">
                    Card points <span>· unmelded cards, capped at {{ rules().maxPoints }}</span>
                </label>
                <input type="number" inputmode="numeric" min="0" [max]="rules().maxPoints" step="1"
                    [id]="'count-' + player.id" [value]="entry.value" (input)="setValue(player.id, $event)"
                    placeholder="e.g. 34" autocomplete="off" />
                }
            </fieldset>
            }

            <p class="hint" [class.error]="problem()" aria-live="polite">
                {{ problem() || 'Ready to save deal ' + roundNumber() + '.' }}
            </p>
            <div class="form-actions">
                <button class="primary-button" type="submit" [disabled]="!!problem()">
                    {{ editing() ? 'Save changes' : 'Save deal ' + roundNumber() }}
                </button>
                <button class="text-button" type="button" (click)="cancelled.emit()">Cancel</button>
            </div>
        </form>
    `,
})
export class RummyRoundEntryComponent {
    readonly players = input.required<Player[]>();
    readonly rules = input.required<RummyRules>();
    readonly roundNumber = input.required<number>();
    /** Existing entries when editing a saved deal. */
    readonly initial = input<RummyEntry[] | null>(null);
    readonly editing = input(false);
    readonly saved = output<RummyEntry[]>();
    readonly cancelled = output<void>();

    private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

    protected readonly kinds = KINDS;
    protected readonly labels = ENTRY_LABELS;

    protected readonly draft = linkedSignal({
        source: () => ({ players: this.players(), initial: this.initial() }),
        computation: ({ players, initial }) => this.freshDraft(players, initial),
    });

    constructor() {
        // Move focus to the form when it opens, so keyboard and screen reader users land on it.
        afterNextRender(() => this.heading().nativeElement.focus());
    }

    protected readonly problem = computed(() => {
        const draft = this.draft();
        const players = this.players();
        const winnerCount = players.filter((p) => draft[p.id]?.kind === 'won').length;
        if (winnerCount !== 1) return 'Pick the one player who made a valid show.';
        const missing = players.find((p) => draft[p.id]?.kind === 'count' && !this.isWholeNumber(draft[p.id].value));
        return missing ? `Enter the card points for ${missing.name}.` : '';
    });

    protected fixedPoints(kind: EntryKind): number | null {
        return kind === 'won' || kind === 'count' ? null : pointsFor(kind, 0, this.rules());
    }

    protected previewPoints(entry: DraftEntry | undefined): number {
        return entry ? pointsFor(entry.kind, Number(entry.value) || 0, this.rules()) : 0;
    }

    protected setKind(playerId: number, kind: EntryKind): void {
        this.draft.update((draft) => {
            const next: Record<number, DraftEntry> = {};
            for (const [id, entry] of Object.entries(draft)) {
                // Only one player can win a deal.
                next[+id] = kind === 'won' && entry.kind === 'won' ? { ...entry, kind: 'count' } : entry;
            }
            next[playerId] = { ...next[playerId], kind };
            return next;
        });
    }

    protected setValue(playerId: number, event: Event): void {
        const value = (event.target as HTMLInputElement).value;
        this.draft.update((draft) => ({ ...draft, [playerId]: { ...draft[playerId], value } }));
    }

    protected submit(event: Event): void {
        event.preventDefault();
        if (this.problem()) return;
        const draft = this.draft();
        this.saved.emit(
            this.players().map((player) => {
                const { kind, value } = draft[player.id];
                return { playerId: player.id, kind, points: pointsFor(kind, Number(value), this.rules()) };
            }),
        );
    }

    private freshDraft(players: Player[], initial: RummyEntry[] | null): Record<number, DraftEntry> {
        return Object.fromEntries(
            players.map((player): [number, DraftEntry] => {
                const saved = initial?.find((e) => e.playerId === player.id);
                if (!saved) return [player.id, { kind: 'count', value: '' }];
                return [player.id, { kind: saved.kind, value: saved.kind === 'count' ? String(saved.points) : '' }];
            }),
        );
    }

    private isWholeNumber(value: string): boolean {
        return /^\d+$/.test(value.trim());
    }
}
