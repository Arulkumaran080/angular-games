import { Component } from '@angular/core';
import { MAX_CLIP_SECONDS } from './backtalk-audio.service';
import { GUESSER_POINTS, SPEAKER_POINTS } from './backtalk-scoring';

/** How to play Backtalk. */
@Component({
    selector: 'app-backtalk-rules',
    host: { style: 'display: block' },
    styles: `
        .guide { text-align: left; }
        .guide h3 { margin: 14px 4px 6px; font-size: 0.95rem; font-weight: 800; }
        .guide ol, .guide ul { margin: 0; padding-left: 22px; color: var(--muted); font-size: 0.88rem; line-height: 1.5; }
        .guide strong { color: var(--text); }
    `,
    template: `
        <details class="custom-box guide">
            <summary>How to play</summary>

            <h3>Each round</h3>
            <ol>
                <li><strong>Speaker:</strong> secretly think of a word or short phrase. Type it if you like, then
                    record yourself saying it (up to {{ maxSeconds }} seconds). Others shouldn't hear this part.</li>
                <li><strong>Play it backwards:</strong> the phone reverses your clip and plays it for the room.
                    Replay it as often as you like.</li>
                <li><strong>Copy it:</strong> each other player in turn records themselves copying the
                    backwards sound as closely as they can.</li>
                <li><strong>Flip it:</strong> the phone reverses their copy. If they copied well, it sounds a lot like
                    the original word. Each player types their guess.</li>
                <li><strong>Reveal:</strong> the word is shown and the original clip plays. Mark who got it right.</li>
            </ol>

            <h3>Points</h3>
            <ul>
                <li>Each correct guesser earns <strong>{{ guesserPoints }} points</strong>.</li>
                <li>The speaker earns <strong>{{ speakerPoints }} point</strong> for every player who gets it.</li>
                <li>The speaker role passes to the next player each round.</li>
            </ul>

            <h3>Tips</h3>
            <ul>
                <li>Words with 2 or 3 syllables work best: <strong>banana</strong>, <strong>pizza</strong>, <strong>elephant</strong>.</li>
                <li>Copy the rhythm and the vowel sounds, not just the letters.</li>
            </ul>
        </details>
    `,
})
export class BacktalkRulesComponent {
    protected readonly maxSeconds = MAX_CLIP_SECONDS;
    protected readonly guesserPoints = GUESSER_POINTS;
    protected readonly speakerPoints = SPEAKER_POINTS;
}
