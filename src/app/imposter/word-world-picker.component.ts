import { Component, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { IconComponent } from '../shared/icon.component';
import { parseValues } from '../services/game-models';
import { ImposterWordsService, type WordWorld } from './imposter-words.service';

/** Pick any number of word worlds, and add, edit, delete or restore them. */
@Component({
    selector: 'app-word-world-picker',
    templateUrl: './word-world-picker.component.html',
    styleUrl: './word-world-picker.component.css',
    imports: [IconComponent, NgTemplateOutlet],
})
export class WordWorldPickerComponent {
    protected readonly words = inject(ImposterWordsService);
    private readonly injector = inject(Injector);

    protected readonly editorOpen = signal(false);
    protected readonly editingId = signal<string | null>(null);
    protected readonly draftName = signal('');
    protected readonly draftWords = signal('');
    protected readonly editorError = signal('');
    protected readonly pendingDeleteId = signal<string | null>(null);
    protected readonly statusMessage = signal('');

    private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');
    private readonly builtInHeading = viewChild.required<ElementRef<HTMLElement>>('builtInHeading');
    private readonly customHeading = viewChild<ElementRef<HTMLElement>>('customHeading');

    protected readonly editingWorld = computed(() => this.words.allWorlds().find((world) => world.id === this.editingId()));

    protected readonly selectionSummary = computed(() => {
        const worlds = this.words.selectedWorlds().length;
        const total = this.words.wordPool().length;
        if (worlds === 0) return 'Pick at least one word world.';
        return `${worlds} ${worlds === 1 ? 'world' : 'worlds'} selected · ${total} ${total === 1 ? 'word' : 'words'} in the mix`;
    });

    protected onEditorToggle(event: Event): void {
        const open = (event.target as HTMLDetailsElement).open;
        this.editorOpen.set(open);
        if (!open && this.editingId()) this.resetDraft();
    }

    protected startEdit(world: WordWorld): void {
        this.pendingDeleteId.set(null);
        this.editingId.set(world.id);
        this.draftName.set(world.name);
        this.draftWords.set(world.words.join(', '));
        this.editorError.set('');
        this.editorOpen.set(true);
        afterNextRender(() => {
            const input = this.nameInput().nativeElement;
            input.scrollIntoView({ block: 'center', behavior: 'smooth' });
            input.focus({ preventScroll: true });
        }, { injector: this.injector });
    }

    protected cancelEdit(): void {
        this.resetDraft();
        this.editorOpen.set(false);
    }

    protected saveDraft(): void {
        const name = this.draftName().trim();
        const values = parseValues(this.draftWords());
        if (!name) {
            this.editorError.set('Give the list a name.');
            return;
        }
        if (values.length === 0) {
            this.editorError.set('Add at least one word, separated by commas.');
            return;
        }

        const world = this.editingWorld();
        if (world && !world.custom) {
            this.words.saveBuiltIn(world.id, name, values);
        } else {
            this.words.saveCustom(world?.id ?? null, name, values);
        }

        this.statusMessage.set(world ? `Saved changes to ${name}.` : `Added ${name} and selected it.`);
        this.resetDraft();
        if (world) this.editorOpen.set(false);
    }

    protected restore(world: WordWorld): void {
        this.words.restoreBuiltIn(world.id);
        if (this.editingId() === world.id) this.cancelEdit();
        this.statusMessage.set(`Restored the original ${world.name} list.`);
    }

    /** First tap asks for confirmation; the second deletes. */
    protected deleteOrConfirm(world: WordWorld): void {
        if (this.pendingDeleteId() !== world.id) {
            this.pendingDeleteId.set(world.id);
            return;
        }
        this.pendingDeleteId.set(null);
        if (this.editingId() === world.id) this.cancelEdit();
        this.words.deleteCustom(world.id);
        this.statusMessage.set(`Deleted ${world.name}.`);
        // The focused button is gone, so move focus to the nearest list heading.
        afterNextRender(() => (this.customHeading() ?? this.builtInHeading()).nativeElement.focus(), { injector: this.injector });
    }

    /** Secondary action: "Edit", or "Keep" while a delete is awaiting confirmation. */
    protected editOrKeep(world: WordWorld): void {
        if (this.pendingDeleteId() === world.id) {
            this.pendingDeleteId.set(null);
        } else {
            this.startEdit(world);
        }
    }

    private resetDraft(): void {
        this.editingId.set(null);
        this.draftName.set('');
        this.draftWords.set('');
        this.editorError.set('');
    }
}
