import { Component, input } from '@angular/core';
import { MAX_PLAYERS, MIN_PLAYERS, SHOW_BELOW, WRONG_DISCARD_PENALTY } from './five-cards-scoring';

/** The full Five Cards rules. */
@Component({
    selector: 'app-five-cards-rules',
    host: { style: 'display: block' },
    styles: `
        .guide { text-align: left; }
        .guide h3 { margin: 14px 4px 6px; font-size: 0.95rem; font-weight: 800; }
        .guide ol, .guide ul { margin: 0; padding-left: 22px; color: var(--muted); font-size: 0.88rem; line-height: 1.5; }
        .guide strong { color: var(--text); }
    `,
    template: `
        <details class="custom-box guide" [open]="open()">
            <summary>Five Cards rules</summary>

            <h3>Setup</h3>
            <ul>
                <li>{{ minPlayers }} to {{ maxPlayers }} players, one 52-card deck.</li>
                <li>Everyone is dealt <strong>5 cards</strong>. The rest form the deck, and one card is turned face up to start the discard.</li>
            </ul>

            <h3>Card values</h3>
            <ul>
                <li><strong>Ace = 1</strong>, number cards are worth their number, <strong>J, Q, K = 10</strong>.</li>
                <li>Your hand points are the total of the cards you hold.</li>
            </ul>

            <h3>Your turn</h3>
            <ol>
                <li><strong>Draw one card:</strong> from the deck, or take the previous player's discard.</li>
                <li><strong>Play:</strong> discard one card, or two cards of the <strong>same rank</strong> together.</li>
                <li>Play passes to the next player.</li>
            </ol>

            <h3>Discard (show)</h3>
            <ul>
                <li>When your hand is under <strong>{{ showBelow }} points</strong>, you may <strong>discard</strong> (call a show)
                    at the start of your turn. Everyone reveals their cards and counts their hand.</li>
                <li><strong>Won:</strong> every other player has more points than you. You take 0, and everyone else takes their hand's points.</li>
                <li><strong>Wrong discard:</strong> any other player has <strong>equal or fewer</strong> points than you.
                    You take a <strong>{{ penalty }}-point penalty</strong>, and everyone else takes 0 for the round.</li>
            </ul>

            <h3>Points table</h3>
            <ul>
                <li>After each round, tap <strong>Add points</strong>: mark the player who <strong>Won</strong> or made a
                    <strong>Wrong discard</strong>, and enter everyone else's points.</li>
                <li>Round points add up. The <strong>lowest total</strong> leads. Use the edit button on any row to fix it.</li>
            </ul>
        </details>
    `,
})
export class FiveCardsRulesComponent {
    readonly open = input(false);

    protected readonly showBelow = SHOW_BELOW;
    protected readonly penalty = WRONG_DISCARD_PENALTY;
    protected readonly minPlayers = MIN_PLAYERS;
    protected readonly maxPlayers = MAX_PLAYERS;
}
