import { Component, computed, inject, input } from '@angular/core';
import { IconComponent } from '../shared/icon.component';
import { BacktalkAudioService } from './backtalk-audio.service';

const BAR_COUNT = 32;

/** A play/stop button for one clip, with its waveform. */
@Component({
    selector: 'app-clip-player',
    imports: [IconComponent],
    host: { style: 'display: block' },
    styles: `
        .clip {
            display: flex;
            align-items: center;
            gap: 14px;
            width: 100%;
            min-height: 72px;
            padding: 10px 18px 10px 10px;
            border-radius: 999px;
            color: var(--text);
            text-align: left;
        }
        .clip.accent {
            border-color: rgb(255 255 255 / 0.22);
            background: var(--accent-gradient);
            color: var(--on-accent);
        }
        .clip:active { transform: scale(0.98); }
        .play {
            --icon-size: 22px;
            display: grid;
            place-items: center;
            flex: 0 0 auto;
            width: 52px;
            height: 52px;
            border-radius: 999px;
            background: var(--text);
            color: var(--bg);
        }
        .accent .play { background: #1a1408; color: #f3d68b; }
        .body { display: flex; flex-direction: column; gap: 6px; flex: 1; min-width: 0; }
        .label { font-weight: 800; font-size: 0.92rem; }
        .wave { display: flex; align-items: center; gap: 2px; height: 26px; }
        .wave span {
            flex: 1;
            min-height: 3px;
            border-radius: 2px;
            background: currentColor;
            opacity: 0.4;
        }
        .playing .wave span { animation: pulse 0.9s ease-in-out infinite alternate; }
        .playing .wave span:nth-child(3n) { animation-delay: -0.3s; }
        .playing .wave span:nth-child(3n + 1) { animation-delay: -0.6s; }
        @keyframes pulse { to { opacity: 0.95; } }
        .length { font-size: 0.8rem; font-weight: 700; opacity: 0.75; white-space: nowrap; }
    `,
    template: `
        <button type="button" class="clip glass" [class.accent]="accent()" [class.playing]="playing()"
            [attr.aria-pressed]="playing()" (click)="toggle()">
            <span class="play"><app-icon [name]="playing() ? 'stop' : 'play'" /></span>
            <span class="body">
                <span class="label">{{ playing() ? 'Stop' : 'Play' }} {{ label() }}</span>
                <span class="wave" aria-hidden="true">
                    @for (peak of peaks(); track $index) {
                        <span [style.height.%]="peak * 100"></span>
                    }
                </span>
            </span>
            <span class="length">{{ clip().duration.toFixed(1) }}s</span>
        </button>
    `,
})
export class ClipPlayerComponent {
    private readonly audio = inject(BacktalkAudioService);

    readonly clip = input.required<AudioBuffer>();
    /** Unique per clip, so only one plays at a time. */
    readonly clipId = input.required<string>();
    /** Completes "Play …" / "Stop …", e.g. "it backwards". */
    readonly label = input.required<string>();
    readonly accent = input(false);

    protected readonly playing = computed(() => this.audio.playingId() === this.clipId());
    protected readonly peaks = computed(() => this.audio.peaks(this.clip(), BAR_COUNT));

    protected toggle(): void {
        this.audio.play(this.clipId(), this.clip());
    }
}
