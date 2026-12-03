import { Service, computed, signal } from '@angular/core';
import { parseValues, readCustomLists, readJson } from '../services/game-models';

/** A list of secret words the imposter round can draw from. */
export interface WordWorld {
    id: string;
    name: string;
    description: string;
    words: string[];
    /** Created by the players on this device. */
    custom: boolean;
    /** A built-in list whose name or words were changed on this device. */
    edited: boolean;
}

export interface PoolWord { word: string; worldName: string; }

interface StoredCustomWorld { id: string; heading: string; values: string; }
interface WorldOverride { name: string; values: string; }

const CUSTOM_KEY = 'imposter-custom-lists';
const OVERRIDES_KEY = 'imposter-default-overrides';
const SELECTED_KEY = 'imposter-selected-worlds';

const builtInWorlds: Omit<WordWorld, 'custom' | 'edited'>[] = [
    { id: 'everyday', name: 'Everyday Life', description: 'Familiar things with plenty of clue paths', words: ['Airport', 'Backpack', 'Bicycle', 'Breakfast', 'Candle', 'Cinema', 'Coffee', 'Computer', 'Dinner', 'Elevator', 'Festival', 'Garden', 'Guitar', 'Hospital', 'Island', 'Jacket', 'Kitchen', 'Library', 'Market', 'Mirror', 'Mountain', 'Museum', 'Newspaper', 'Ocean', 'Palace', 'Passport', 'Piano', 'Pillow', 'Pizza', 'Rainbow', 'Restaurant', 'River', 'Rocket', 'School', 'Shoes', 'Skateboard', 'Smartphone', 'Stadium', 'Sunset', 'Supermarket', 'Telephone', 'Theatre', 'Train', 'Umbrella', 'University', 'Village', 'Wallet', 'Waterfall', 'Wedding', 'Window'] },
    { id: 'food', name: 'Food & Drink', description: 'Crowd-pleasing food, snacks, and drinks', words: ['Biryani', 'Burger', 'Cake', 'Carrot', 'Cheese', 'Chocolate', 'Coconut', 'Coffee', 'Cookie', 'Curry', 'Dosa', 'Dumpling', 'Egg', 'Grapes', 'Honey', 'Ice Cream', 'Idli', 'Juice', 'Lemon', 'Mango', 'Milkshake', 'Noodles', 'Orange', 'Pancake', 'Pasta', 'Peanut', 'Pineapple', 'Popcorn', 'Rice', 'Salad', 'Samosa', 'Sandwich', 'Soup', 'Strawberry', 'Sushi', 'Tea', 'Tomato', 'Vada', 'Watermelon', 'Yogurt', 'Almond', 'Apple', 'Banana', 'Bread', 'Chips', 'Corn', 'Garlic', 'Ginger', 'Mushroom', 'Potato'] },
    { id: 'cricket', name: 'Cricket Players', description: 'Famous names from around the cricket world', words: ['Virat Kohli', 'Rohit Sharma', 'Jasprit Bumrah', 'MS Dhoni', 'Sachin Tendulkar', 'Kapil Dev', 'Ravindra Jadeja', 'Hardik Pandya', 'Shubman Gill', 'Rishabh Pant', 'Yashasvi Jaiswal', 'Kuldeep Yadav', 'Mohammed Siraj', 'KL Rahul', 'Suryakumar Yadav', 'Babar Azam', 'Kane Williamson', 'Joe Root', 'Ben Stokes', 'Stuart Broad', 'Jos Buttler', 'James Anderson', 'Pat Cummins', 'Steve Smith', 'Mitchell Starc', 'David Warner', 'Travis Head', 'Glenn Maxwell', 'Quinton de Kock', 'Kagiso Rabada', 'Aiden Markram', 'Rassie van der Dussen', 'Dale Steyn', 'Shakib Al Hasan', 'Mushfiqur Rahim', 'Rashid Khan', 'Mujeeb Ur Rahman', 'Trent Boult', 'Kumar Sangakkara', 'Muttiah Muralitharan', 'Lasith Malinga', 'Mahela Jayawardene', 'AB de Villiers', 'Faf du Plessis', 'Chris Gayle', 'Andre Russell', 'Dwayne Bravo', 'Brian Lara', 'Marnus Labuschagne', 'Cameron Green'] },
    { id: 'movies', name: 'Movies & TV', description: 'Big-screen worlds and unforgettable characters', words: ['Avatar', 'Batman', 'Bridgerton', 'Dangal', 'Friends', 'Gladiator', 'Harry Potter', 'Inception', 'Joker', 'KGF', 'Leo', 'Marvel', 'Money Heist', 'Mughal-e-Azam', 'Naruto', 'Oppenheimer', 'Parasite', 'Pushpa', 'RRR', 'Rajinikanth', 'Sholay', 'Squid Game', 'Stranger Things', 'Superman', 'The Godfather', 'The Office', 'Titanic', 'Vikings', 'Wednesday', 'Witcher', 'Baahubali', 'Barbie', 'Breaking Bad', 'Chennai Express', 'Coco', 'Don', 'E.T.', 'Frozen', 'Godzilla', 'Jailer', 'Kantara', 'Lucifer', 'Memento', 'Moana', 'Pokémon', 'Rocky', 'Spider-Man', 'Terminator', 'Toy Story', 'WALL-E'] },
];

function nextCustomId(lists: readonly StoredCustomWorld[]): string {
    const highest = Math.max(0, ...lists.map((list) => Number(list.id.replace('custom-', '')) || 0));
    return `custom-${highest + 1}`;
}

/** Reads saved custom lists (including the older id-less format) and gives each a stable, unique id. */
function loadCustomWorlds(): StoredCustomWorld[] {
    const result: StoredCustomWorld[] = [];
    for (const list of readCustomLists(CUSTOM_KEY, 'imposter-custom-heading', 'imposter-custom-values', 'My custom words')) {
        const storedId = (list as Partial<StoredCustomWorld>).id;
        const isUsable = typeof storedId === 'string' && storedId.startsWith('custom-') && !result.some((item) => item.id === storedId);
        result.push({ id: isUsable ? storedId : nextCustomId(result), heading: list.heading, values: list.values });
    }
    return result;
}

function loadOverrides(): Record<string, WorldOverride> {
    const stored = readJson<unknown>(OVERRIDES_KEY, {});
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};

    const overrides: Record<string, WorldOverride> = {};
    for (const [id, value] of Object.entries(stored as Record<string, unknown>)) {
        const candidate = value as Partial<WorldOverride> | null;
        if (typeof candidate?.name === 'string' && typeof candidate.values === 'string' && builtInWorlds.some((world) => world.id === id)) {
            overrides[id] = { name: candidate.name, values: candidate.values };
        }
    }
    return overrides;
}

function loadSelection(): string[] {
    const stored = readJson<unknown>(SELECTED_KEY, ['everyday']);
    return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : ['everyday'];
}

/** Owns the Imposter word worlds: built-in lists, device edits to them, custom lists, and which ones are in play. */
@Service()
export class ImposterWordsService {
    private readonly customLists = signal(loadCustomWorlds());
    private readonly overrides = signal(loadOverrides());
    private readonly selection = signal(loadSelection());

    readonly customWorlds = computed<WordWorld[]>(() =>
        this.customLists().map((list) => ({
            id: list.id,
            name: list.heading,
            description: 'Your custom list',
            words: parseValues(list.values),
            custom: true,
            edited: false,
        })),
    );

    readonly builtInWorlds = computed<WordWorld[]>(() =>
        builtInWorlds.map((world) => {
            const override = this.overrides()[world.id];
            return override
                ? { ...world, name: override.name, words: parseValues(override.values), custom: false, edited: true }
                : { ...world, custom: false, edited: false };
        }),
    );

    /** Custom lists come first so they're easy to find. */
    readonly allWorlds = computed(() => [...this.customWorlds(), ...this.builtInWorlds()]);

    readonly selectedWorlds = computed(() => this.allWorlds().filter((world) => this.selection().includes(world.id)));

    /** Every unique word across the selected worlds, remembering which world it came from (for the imposter hint). */
    readonly wordPool = computed<PoolWord[]>(() => {
        const seen = new Set<string>();
        const pool: PoolWord[] = [];
        for (const world of this.selectedWorlds()) {
            for (const word of world.words) {
                const key = word.toLowerCase();
                if (seen.has(key)) continue;
                seen.add(key);
                pool.push({ word, worldName: world.name });
            }
        }
        return pool;
    });

    isSelected(id: string): boolean {
        return this.selection().includes(id);
    }

    toggle(id: string): void {
        this.setSelection(this.isSelected(id) ? this.selection().filter((item) => item !== id) : [...this.selection(), id]);
    }

    /** Creates a custom list (id null) or updates one. Returns the list's id. */
    saveCustom(id: string | null, name: string, words: string[]): string {
        const lists = this.customLists();
        const listId = id ?? nextCustomId(lists);
        const entry = { id: listId, heading: name, values: words.join(', ') };
        const next = id && lists.some((list) => list.id === id)
            ? lists.map((list) => (list.id === id ? entry : list))
            : [entry, ...lists];

        this.customLists.set(next);
        localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
        if (!this.isSelected(listId)) this.setSelection([...this.selection(), listId]);
        return listId;
    }

    deleteCustom(id: string): void {
        const next = this.customLists().filter((list) => list.id !== id);
        this.customLists.set(next);
        localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
        this.setSelection(this.selection().filter((item) => item !== id));
    }

    /** Saving a built-in list back to its original content clears the edit. */
    saveBuiltIn(id: string, name: string, words: string[]): void {
        const original = builtInWorlds.find((world) => world.id === id);
        if (!original) return;

        const isOriginal = name === original.name && words.join(', ') === original.words.join(', ');
        if (isOriginal) {
            this.restoreBuiltIn(id);
            return;
        }
        this.setOverrides({ ...this.overrides(), [id]: { name, values: words.join(', ') } });
    }

    restoreBuiltIn(id: string): void {
        const { [id]: _removed, ...rest } = this.overrides();
        this.setOverrides(rest);
    }

    private setSelection(ids: string[]): void {
        this.selection.set(ids);
        localStorage.setItem(SELECTED_KEY, JSON.stringify(ids));
    }

    private setOverrides(overrides: Record<string, WorldOverride>): void {
        this.overrides.set(overrides);
        localStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides));
    }
}
