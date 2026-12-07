import { Component, computed, inject, signal } from '@angular/core';
import { GameStateService } from '../services/game-state.service';
import { IconComponent } from '../shared/icon.component';
import { GameFrameComponent } from '../shared/game-frame.component';
import { type Player, parseValues, readCustomLists, scoreFor } from '../services/game-models';

type DumsharadsSelectionType = 'movie' | 'song';

interface DumsharadsCategory { id: string; name: string; type: DumsharadsSelectionType; titles: string[]; }
interface DumsharadsPool {
    id: string;
    name: string;
    type: DumsharadsSelectionType | 'custom';
    count: number;
    customIndex?: number;
}

const dumsharadsCategories: DumsharadsCategory[] = [
    { id: 'movie-new', name: 'New Releases', type: 'movie', titles: ['Jailer', 'Leo', 'Barbie', 'Oppenheimer', 'Animal', 'Dune: Part Two', 'Kalki 2898 AD', 'Jawan'] },
    { id: 'movie-classic', name: 'Classics', type: 'movie', titles: ['Sholay', 'The Godfather', 'Titanic', 'Mouna Ragam', 'Nayakan', 'Dilwale Dulhania Le Jayenge'] },
    { id: 'movie-tamil', name: 'Tamil Cinema', type: 'movie', titles: ['Anbe Sivam', 'Baasha', 'Vikram', 'Vaaranam Aayiram', 'Kaithi', 'Enthiran'] },
    { id: 'movie-malayalam', name: 'Malayalam Cinema', type: 'movie', titles: ['Drishyam', 'Bangalore Days', 'Premam', 'Kumbalangi Nights', 'Lucifer'] },
    { id: 'movie-telugu', name: 'Telugu Cinema', type: 'movie', titles: ['RRR', 'Baahubali', 'Pushpa', 'Arjun Reddy', 'Jersey'] },
    { id: 'movie-hindi', name: 'Hindi Cinema', type: 'movie', titles: ['Dangal', '3 Idiots', 'Lagaan', 'Queen', 'Zindagi Na Milegi Dobara'] },
    { id: 'movie-hollywood', name: 'Hollywood', type: 'movie', titles: ['Avatar', 'Inception', 'The Dark Knight', 'Forrest Gump', 'Jurassic Park'] },
    { id: 'song-new', name: 'Recent Hits', type: 'song', titles: ['Kesariya', 'Arabic Kuthu', 'Naatu Naatu', 'Kaavaalaa', 'Chaleya'] },
    { id: 'song-classic', name: 'All-Time Classics', type: 'song', titles: ['Vaseegara', 'Munbe Vaa', 'Pehla Nasha', 'Hotel California', 'Imagine'] },
    { id: 'song-regional', name: 'Indian Languages', type: 'song', titles: ['Why This Kolaveri Di', 'Tum Hi Ho', 'Butta Bomma', 'Malare', 'Rowdy Baby'] },
    { id: 'song-international', name: 'International', type: 'song', titles: ['Shape of You', 'Blinding Lights', 'Perfect', 'Thriller', 'Let It Go'] },
];

@Component({
    selector: 'app-dumsharads',
    templateUrl: './dumsharads.component.html',
    styleUrl: './dumsharads.component.css',
    imports: [IconComponent, GameFrameComponent],
})
export class DumsharadsComponent {
    protected readonly gameState = inject(GameStateService);
    protected readonly players = this.gameState.players;
    protected readonly scores = this.gameState.dumsharadsScores;

    protected readonly selectedDumsharadsType = signal<DumsharadsSelectionType>('movie');
    protected readonly selectedPoolIds = signal<string[]>(['movie-new']);
    protected readonly customTitleHeading = signal(localStorage.getItem('dumsharads-custom-heading') ?? 'My custom titles');
    protected readonly customTitles = signal(localStorage.getItem('dumsharads-custom') ?? '');
    protected readonly dumsharadsCustomLists = signal(readCustomLists('dumsharads-custom-lists', 'dumsharads-custom-heading', 'dumsharads-custom', 'My custom titles'));
    protected readonly editingCustomListIndex = signal<number | null>(null);
    protected readonly dumsharadsStarted = signal(false);
    protected readonly generatedTitle = signal('');
    protected readonly actingPlayerIndex = signal(0);
    protected readonly finderId = signal(0);
    protected readonly dumsharadsResult = signal('');

    protected readonly currentActingPlayer = computed(() => this.players()[this.actingPlayerIndex()] ?? this.players()[0]);
    protected readonly availablePools = computed<DumsharadsPool[]>(() => {
        const moviePools = dumsharadsCategories
            .filter((pool) => pool.type === this.selectedDumsharadsType())
            .map((pool) => ({ id: pool.id, name: pool.name, type: pool.type, count: pool.titles.length }));

        const customPools = this.dumsharadsCustomLists().map((list, index) => ({
            id: `custom-${index}`,
            name: list.heading,
            type: 'custom' as const,
            count: parseValues(list.values).length,
            customIndex: index,
        }));

        return [...moviePools, ...customPools];
    });

    protected readonly availableTitles = computed(() => {
        const selectedCategoryTitles = dumsharadsCategories
            .filter((category) => this.selectedPoolIds().includes(category.id))
            .flatMap((category) => category.titles);

        const selectedCustomTitles = this.dumsharadsCustomLists()
            .filter((_, index) => this.selectedPoolIds().includes(`custom-${index}`))
            .flatMap((list) => parseValues(list.values));

        return [...new Set([...selectedCategoryTitles, ...selectedCustomTitles])];
    });

    protected readonly hasSelectedTitles = computed(() => this.availableTitles().length > 0);

    protected readonly hasActiveTitle = computed(() => this.availableTitles().includes(this.generatedTitle()));

    protected scoreFor(playerId: number): number {
        return scoreFor(this.scores(), playerId);
    }

    protected leader(): Player | undefined {
        return [...this.players()].sort((a, b) => this.scoreFor(b.id) - this.scoreFor(a.id))[0];
    }

    protected changeDumsharadsType(type: DumsharadsSelectionType): void {
        this.selectedDumsharadsType.set(type);
    }

    protected togglePoolSelection(poolId: string): void {
        this.selectedPoolIds.update((selected) =>
            selected.includes(poolId) ? selected.filter((id) => id !== poolId) : [...selected, poolId],
        );
    }

    protected saveCustomTitles(event: Event): void {
        this.customTitles.set((event.target as HTMLTextAreaElement).value);
    }

    protected saveCustomTitleHeading(event: Event): void {
        this.customTitleHeading.set((event.target as HTMLInputElement).value);
    }

    protected editCustomList(index: number): void {
        const list = this.dumsharadsCustomLists()[index];
        if (!list) return;

        this.editingCustomListIndex.set(index);
        this.customTitleHeading.set(list.heading);
        this.customTitles.set(list.values);
    }

    protected cancelCustomListEdit(): void {
        this.editingCustomListIndex.set(null);
        this.customTitleHeading.set('My custom titles');
        this.customTitles.set('');
    }

    protected addDumsharadsCustomList(): void {
        const heading = this.customTitleHeading().trim();
        const values = parseValues(this.customTitles()).join(', ');
        if (!heading || !values) return;

        const list = { heading, values };
        const nextLists = [...this.dumsharadsCustomLists()];
        const editIndex = this.editingCustomListIndex();

        if (editIndex !== null) {
            nextLists[editIndex] = list;
        } else {
            nextLists.push(list);
        }

        this.dumsharadsCustomLists.set(nextLists);
        localStorage.setItem('dumsharads-custom-lists', JSON.stringify(nextLists));

        const poolId = `custom-${editIndex ?? nextLists.length - 1}`;
        this.selectedPoolIds.update((selected) => (selected.includes(poolId) ? selected : [...selected, poolId]));

        this.editingCustomListIndex.set(null);
        this.customTitleHeading.set('My custom titles');
        this.customTitles.set('');
    }

    protected clearDumsharadsCustomData(): void {
        this.customTitleHeading.set('My custom titles');
        this.customTitles.set('');
        this.editingCustomListIndex.set(null);
        this.dumsharadsCustomLists.set([]);
        this.selectedPoolIds.update((selected) => selected.filter((id) => !id.startsWith('custom-')));
        localStorage.removeItem('dumsharads-custom-lists');
        localStorage.removeItem('dumsharads-custom-heading');
        localStorage.removeItem('dumsharads-custom');
    }

    protected startDumsharads(): void {
        if (!this.hasSelectedTitles()) return;
        this.dumsharadsStarted.set(true);
        this.generateDumsharadsTitle();
    }

    protected generateDumsharadsTitle(): void {
        const titles = this.availableTitles();
        if (!titles.length) {
            this.generatedTitle.set('Add a title to begin');
            this.dumsharadsResult.set('');
            return;
        }

        this.generatedTitle.set(titles[Math.floor(Math.random() * titles.length)] ?? 'Add a title to begin');
        this.dumsharadsResult.set('');
    }

    protected scoreDumsharads(): void {
        const actingPlayer = this.currentActingPlayer();
        const finder = this.players().find((player) => player.id === this.finderId());
        if (!actingPlayer || !finder || finder.id === actingPlayer.id || !this.hasActiveTitle()) return;

        const nextScores = this.players().map((player) => {
            const currentScore = this.scores().find((score) => score.playerId === player.id)?.points ?? 0;
            if (player.id === actingPlayer.id) return { playerId: player.id, points: currentScore + 2 };
            if (player.id === finder.id) return { playerId: player.id, points: currentScore + 1 };
            return { playerId: player.id, points: currentScore };
        });

        this.gameState.updateDumsharadsScores(nextScores);
        this.dumsharadsResult.set(`${actingPlayer.name} earns 2 points. ${finder.name} earns 1 point.`);
        this.actingPlayerIndex.update((index) => (index + 1) % Math.max(this.players().length, 1));
        this.finderId.set(0);
        this.generatedTitle.set('');
    }

    protected backToSetup(): void {
        this.dumsharadsStarted.set(false);
        this.finderId.set(0);
        this.generatedTitle.set('');
        this.dumsharadsResult.set('');
    }

    protected clearScores(): void {
        this.gameState.updateDumsharadsScores([]);
    }
}
