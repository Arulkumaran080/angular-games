import { Component, computed, input } from '@angular/core';
import { type RummyRules, rejoinCeiling } from './rummy-rules';

/** Quick reference of the 13-card Rummy rules the score keeper follows. */
@Component({
    selector: 'app-rummy-rules-guide',
    host: { style: 'display: block' },
    styles: `
        .guide { text-align: left; }
        .guide h3 { margin: 16px 4px 6px; font-size: 0.95rem; font-weight: 800; }
        .guide ul { margin: 0; padding-left: 22px; color: var(--muted); font-size: 0.88rem; line-height: 1.5; }
        .guide strong { color: var(--text); }
    `,
    template: `
        <details class="custom-box guide">
            <summary>Rummy rules</summary>

            <h3>Valid show</h3>
            <ul>
                <li>Meld all <strong>13 cards</strong> into sequences and sets, then discard the 14th to declare.</li>
                <li>You need at least <strong>two sequences</strong>, and one must be a <strong>pure sequence</strong> (no joker).</li>
                <li>Sets are 3 or 4 cards of the same rank in different suits. Jokers can fill impure sequences and sets.</li>
            </ul>

            <h3>Card values</h3>
            <ul>
                <li><strong>A, K, Q, J</strong> are 10 points each. Number cards are worth their number.</li>
                <li>Printed and wild jokers are <strong>0</strong>. Cards in valid melds don't count.</li>
                <li>Without a pure sequence, every card counts. Without a second sequence, all cards except the pure sequence count.</li>
            </ul>

            <h3>Points per deal</h3>
            <ul>
                <li>The winner takes <strong>0</strong>.</li>
                <li>First drop, before drawing: <strong>{{ rules().firstDrop }}</strong>. Middle drop, after drawing: <strong>{{ rules().middleDrop }}</strong>.</li>
                <li>Counted points are capped at <strong>{{ rules().maxPoints }}</strong>. Full count and a wrong show both cost <strong>{{ rules().maxPoints }}</strong>.</li>
            </ul>

            <h3>{{ rules().outAt === null ? 'No limit' : 'Out at ' + rules().outAt }}</h3>
            <ul>
                @if (rules().outAt === null) {
                <li>Points keep adding up deal after deal. The lowest total is in the lead.</li>
                } @else {
                <li>Each player is out once <strong>their own total</strong> reaches <strong>{{ rules().outAt }}</strong>. The last player left wins.</li>
                <li>An out player can <strong>rejoin</strong> while the highest score still in is {{ ceiling() }} or less,
                    starting one point above that score.</li>
                }
            </ul>
        </details>
    `,
})
export class RummyRulesGuideComponent {
    readonly rules = input.required<RummyRules>();
    protected readonly ceiling = computed(() => rejoinCeiling(this.rules()));
}
