import { Component, input, linkedSignal, model } from '@angular/core';
import { OUT_AT_PRESETS, outAtLabel } from './rummy-rules';

/** Picks the score at which a player is out: no limit, a built-in value, or a custom number. */
@Component({
    selector: 'app-out-at-picker',
    host: { style: 'display: block' },
    styles: `
        .out-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
        .out-chip {
            min-height: 52px; padding: 8px 6px; border: 1px solid var(--glass-border); border-radius: 16px;
            background: var(--surface-2); color: var(--text); font-weight: 800; font-size: 0.9rem;
        }
        .out-chip.selected { border-color: rgb(255 255 255 / 0.45); background: var(--accent-gradient); color: var(--on-accent); }
        .custom-row { display: flex; gap: 8px; margin-top: 10px; }
        .custom-row input { min-width: 0; }
        .custom-row .primary-button { width: auto; flex: 0 0 auto; min-height: 52px; }
    `,
    template: `
        <div class="out-grid" role="group" [attr.aria-label]="label()">
            @for (preset of presets; track $index) {
            <button class="out-chip" type="button" [class.selected]="!customOpen() && outAt() === preset"
                [attr.aria-pressed]="!customOpen() && outAt() === preset" (click)="choose(preset)">
                {{ preset === null ? 'No limit' : preset }}
            </button>
            }
            <button class="out-chip" type="button" [class.selected]="customOpen()" [attr.aria-pressed]="customOpen()"
                (click)="customOpen.set(true)">
                Custom
            </button>
        </div>

        @if (customOpen()) {
        <label class="field-label" [for]="inputId()">Custom limit <span>· a player is out when their total reaches it</span></label>
        <div class="custom-row">
            <input type="number" inputmode="numeric" min="1" step="1" [id]="inputId()" [value]="outAt() ?? ''"
                (input)="customValue.set($any($event.target).value)" (keydown.enter)="applyCustom(); $event.preventDefault()"
                placeholder="e.g. 151" />
            <button class="primary-button" type="button" [disabled]="!validCustom()" (click)="applyCustom()">Set</button>
        </div>
        }
        <p class="tiny-note current" aria-live="polite">{{ currentLabel() }}</p>
    `,
})
export class OutAtPickerComponent {
    readonly outAt = model.required<number | null>();
    readonly label = input('Out at');
    readonly inputId = input('out-at-custom');

    protected readonly presets = OUT_AT_PRESETS;
    protected readonly customOpen = linkedSignal(() => !OUT_AT_PRESETS.includes(this.outAt()));
    protected readonly customValue = linkedSignal(() => String(this.outAt() ?? ''));

    protected currentLabel(): string {
        const outAt = this.outAt();
        return outAt === null ? 'No limit: points keep adding up.' : `${outAtLabel(outAt)}: each player is out when their own total reaches ${outAt}.`;
    }

    protected validCustom(): boolean {
        return /^\d+$/.test(this.customValue().trim()) && Number(this.customValue()) > 0;
    }

    protected choose(preset: number | null): void {
        this.customOpen.set(false);
        this.outAt.set(preset);
    }

    protected applyCustom(): void {
        if (this.validCustom()) this.outAt.set(Number(this.customValue()));
    }
}
