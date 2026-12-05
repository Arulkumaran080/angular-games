import { Component, computed, input, output } from '@angular/core';
import type { Player } from '../services/game-models';
import { IconComponent } from '../shared/icon.component';
import { type FiveCardsEntry, type FiveCardsRound, KIND_LABELS } from './five-cards-scoring';

/** Points for every round, one row per round, with running totals. Lowest total leads. */
@Component({
    selector: 'app-five-cards-points-table',
    host: { class: 'panel points-panel', style: 'display: block' },
    imports: [IconComponent],
    styles: `
        :host { padding-inline: 12px; }
        .table-scroll { overflow-x: auto; border-radius: 14px; }
        table { width: 100%; border-collapse: collapse; text-align: center; font-size: 0.95rem; font-variant-numeric: tabular-nums; }
        th, td { padding: 10px 6px; border-bottom: 1px solid var(--line); white-space: nowrap; }
        thead th { max-width: 110px; overflow: hidden; text-overflow: ellipsis; color: var(--muted); font-size: 0.82rem; font-weight: 800; }
        .round-col { position: sticky; left: 0; z-index: 1; width: 1%; padding-inline: 8px 10px; background: var(--bg); color: var(--muted); font-weight: 800; text-align: left; }
        .action-col { width: 1%; }
        td small { display: block; font-size: 0.7rem; font-weight: 700; }
        .shower { font-weight: 800; color: var(--success); }
        .wrong { color: var(--danger); }
        .row-edit {
            --icon-size: 18px; display: inline-grid; place-items: center; width: 44px; height: 44px;
            border: 0; border-radius: 999px; background: var(--surface-3); color: var(--text);
        }
        tfoot th, tfoot td { border-bottom: 0; border-top: 2px solid var(--glass-border); font-size: 1.05rem; font-weight: 800; }
        .leader { display: inline-block; min-width: 40px; padding: 4px 10px; border-radius: 999px; background: var(--accent-gradient); color: var(--on-accent); }
        .empty { padding: 22px 8px; color: var(--muted); white-space: normal; }
        h2:focus { outline: none; }
    `,
    template: `
        <div class="panel-heading">
            <div>
                <p class="panel-index">POINTS TABLE</p>
                <h2 id="five-cards-points-title" tabindex="-1">{{ rounds().length }} {{ rounds().length === 1 ? 'round' : 'rounds' }}</h2>
            </div>
            <strong class="leader-label">Lowest wins</strong>
        </div>
        <div class="table-scroll" role="region" aria-labelledby="five-cards-points-title" tabindex="0">
            <table>
                <thead>
                    <tr>
                        <th scope="col" class="round-col">Round</th>
                        @for (player of players(); track player.id) {
                        <th scope="col">{{ player.name }}</th>
                        }
                        <th scope="col" class="action-col"><span class="visually-hidden">Edit</span></th>
                    </tr>
                </thead>
                <tbody>
                    @for (round of rounds(); track $index; let r = $index) {
                    <tr>
                        <th scope="row" class="round-col">{{ r + 1 }}</th>
                        @for (player of players(); track player.id) {
                        @let entry = entryFor(round, player.id);
                        <td>
                            @if (entry) {
                            <span [class.shower]="entry.kind !== 'points'">{{ entry.kind === 'won' ? 'Won' : entry.points }}</span>
                            @if (entry.kind === 'wrong') {
                            <small class="wrong">{{ labels.wrong }}</small>
                            }
                            } @else {
                            <span aria-hidden="true">–</span><span class="visually-hidden">Did not play</span>
                            }
                        </td>
                        }
                        <td class="action-col">
                            <button class="row-edit" type="button" (click)="edit.emit(r)" [attr.aria-label]="'Edit round ' + (r + 1)">
                                <app-icon name="edit" />
                            </button>
                        </td>
                    </tr>
                    } @empty {
                    <tr>
                        <td class="empty" [attr.colspan]="players().length + 2">No rounds yet. Add points after the first round.</td>
                    </tr>
                    }
                </tbody>
                <tfoot>
                    <tr>
                        <th scope="row" class="round-col">Total</th>
                        @for (player of players(); track player.id) {
                        <td><span [class.leader]="player.id === leaderId()">{{ totals()[player.id] }}</span></td>
                        }
                        <td class="action-col"></td>
                    </tr>
                </tfoot>
            </table>
        </div>
    `,
})
export class FiveCardsPointsTableComponent {
    readonly players = input.required<Player[]>();
    readonly rounds = input.required<FiveCardsRound[]>();
    readonly edit = output<number>();

    protected readonly labels = KIND_LABELS;

    protected readonly totals = computed(() =>
        Object.fromEntries(
            this.players().map((p) => [p.id, this.rounds().reduce((sum, round) => sum + (this.entryFor(round, p.id)?.points ?? 0), 0)]),
        ),
    );

    protected entryFor(round: FiveCardsRound, playerId: number): FiveCardsEntry | undefined {
        return round.entries.find((e) => e.playerId === playerId);
    }

    /** Only highlighted when one player is clearly ahead. */
    protected readonly leaderId = computed(() => {
        if (!this.rounds().length) return undefined;
        const totals = this.totals();
        const lowest = Math.min(...this.players().map((p) => totals[p.id]));
        const leaders = this.players().filter((p) => totals[p.id] === lowest);
        return leaders.length === 1 ? leaders[0].id : undefined;
    });
}
