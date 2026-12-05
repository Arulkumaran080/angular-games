import { Component, ElementRef, afterNextRender, computed, input, linkedSignal, output, viewChild } from '@angular/core';
import type { Player } from '../services/game-models';
import {
    type FiveCardsEntry,
    type FiveCardsKind,
    type FiveCardsRound,
    KIND_LABELS,
    WRONG_DISCARD_PENALTY,
    pointsFor,
} from './five-cards-scoring';

interface DraftEntry {
    kind: FiveCardsKind;
    value: string;
}

const KINDS: FiveCardsKind[] = ['won', 'wrong', 'points'];

/** Score sheet for one round: Won, Wrong discard or custom points for each player. */
@Component({
    selector: 'app-five-cards-round-entry',
    host: { class: 'panel round-panel', style: 'display: block' },
    styleUrl: './five-cards-round-entry.component.css',
    template: `
        <div class="panel-heading">
            <div>
                <p class="panel-index">ROUND {{ roundNumber() }}</p>
                <h2 #heading tabindex="-1">{{ editing() ? 'Edit round ' + roundNumber() : 'Add points' }}</h2>
            </div>
        </div>
        <p class="section-blurb">Mark who won or made a wrong discard, then enter everyone else's points.</p>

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
                            @if (kind === 'won') {
                            <small>0</small>
                            } @else if (kind === 'wrong') {
                            <small>{{ penalty }}</small>
                            }
                        </span>
                    </label>
                    }
                </div>
                @if (entry?.kind === 'points') {
                @if (wrongDiscard()) {
                <p class="zero-note">0 points: {{ wrongDiscardName() }} made a wrong discard.</p>
                } @else {
                <label class="field-label" [for]="'points-' + player.id">Points <span>· total of the cards in hand</span></label>
                <input type="number" inputmode="numeric" min="0" step="1" [id]="'points-' + player.id" [value]="entry.value"
                    (input)="setValue(player.id, $event)" placeholder="e.g. 18" autocomplete="off" />
                }
                }
            </fieldset>
            }

            <p class="hint" [class.error]="!!problem()" aria-live="polite">
                {{ problem() || 'Ready to save round ' + roundNumber() + '.' }}
            </p>
            <div class="form-actions">
                <button class="primary-button" type="submit" [disabled]="!!problem()">
                    {{ editing() ? 'Save changes' : 'Save round ' + roundNumber() }}
                </button>
                <button class="text-button" type="button" (click)="cancelled.emit()">Cancel</button>
            </div>
        </form>
    `,
})
export class FiveCardsRoundEntryComponent {
    readonly players = input.required<Player[]>();
    readonly roundNumber = input.required<number>();
    /** The saved round when editing. */
    readonly initial = input<FiveCardsRound | null>(null);
    readonly editing = input(false);
    readonly saved = output<FiveCardsRound>();
    readonly cancelled = output<void>();

    protected readonly kinds = KINDS;
    protected readonly labels = KIND_LABELS;
    protected readonly penalty = WRONG_DISCARD_PENALTY;
    private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

    protected readonly draft = linkedSignal({
        source: () => ({ players: this.players(), initial: this.initial() }),
        computation: ({ players, initial }): Record<number, DraftEntry> =>
            Object.fromEntries(
                players.map((player): [number, DraftEntry] => {
                    const saved = initial?.entries.find((e) => e.playerId === player.id);
                    if (!saved) return [player.id, { kind: 'points', value: '' }];
                    return [player.id, { kind: saved.kind, value: saved.kind === 'points' ? String(saved.points) : '' }];
                }),
            ),
    });

    protected readonly wrongDiscard = computed(() => this.players().some((p) => this.draft()[p.id]?.kind === 'wrong'));
    protected readonly wrongDiscardName = computed(() => this.players().find((p) => this.draft()[p.id]?.kind === 'wrong')?.name ?? '');

    protected readonly problem = computed(() => {
        const draft = this.draft();
        const players = this.players();
        const deciders = players.filter((p) => draft[p.id]?.kind !== 'points').length;
        if (deciders !== 1) return 'Mark one player as Won or Wrong discard.';
        if (this.wrongDiscard()) return '';
        const missing = players.find((p) => draft[p.id]?.kind === 'points' && !/^\d+$/.test(draft[p.id].value.trim()));
        return missing ? `Enter the points for ${missing.name}.` : '';
    });

    constructor() {
        afterNextRender(() => this.heading().nativeElement.focus());
    }

    protected previewPoints(entry: DraftEntry | undefined): number {
        return entry ? pointsFor(entry.kind, Number(entry.value) || 0, this.wrongDiscard()) : 0;
    }

    /** Only one player can win or discard wrong in a round; picking a new one resets the previous. */
    protected setKind(playerId: number, kind: FiveCardsKind): void {
        this.draft.update((draft) => {
            const next: Record<number, DraftEntry> = {};
            for (const [id, entry] of Object.entries(draft)) {
                next[+id] = kind !== 'points' && entry.kind !== 'points' ? { ...entry, kind: 'points' } : entry;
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
        const wrong = this.wrongDiscard();
        const entries: FiveCardsEntry[] = this.players().map((player) => {
            const { kind, value } = draft[player.id];
            return { playerId: player.id, kind, points: pointsFor(kind, Number(value), wrong) };
        });
        this.saved.emit({ entries });
    }
}
