import { Component, input, model } from '@angular/core';

/** Imposter round rules: how many imposters, and whether they get a hint. */
@Component({
    selector: 'app-imposter-rules',
    host: { style: 'display: block' },
    template: `
        <label class="field-label" for="imposter-count">Imposters</label>
        <select id="imposter-count" (change)="imposterCount.set(+$any($event.target).value)">
            @for (count of countOptions(); track count) {
            <option [value]="count" [selected]="count === imposterCount()">
                {{ count }} {{ count === 1 ? 'imposter' : 'imposters' }}
            </option>
            }
        </select>

        <label class="switch-row">
            <span>
                <strong>Give a hint</strong>
                <small>Show the word's world to the imposter</small>
            </span>
            <input type="checkbox" [checked]="hintsEnabled()" (change)="hintsEnabled.set($any($event.target).checked)" />
            <span class="switch" aria-hidden="true"></span>
        </label>
    `,
})
export class ImposterRulesComponent {
    readonly imposterCount = model.required<number>();
    readonly hintsEnabled = model.required<boolean>();
    readonly countOptions = input.required<number[]>();
}
