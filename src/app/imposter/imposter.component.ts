import { Component, computed, inject, signal } from '@angular/core';
import { GameStateService } from '../services/game-state.service';
import { type Player, parseValues, readCustomLists, scoreFor, shuffle } from '../services/game-models';

type ImposterPhase = 'setup' | 'reveal' | 'clues' | 'discussion' | 'vote' | 'result';

interface Category { id: string; name: string; description: string; words: string[]; }
interface CaughtImposter { id: number; votesAgainst: number; }

const imposterCategories: Category[] = [
    { id: 'everyday', name: 'Everyday Life', description: 'Familiar things with plenty of clue paths', words: ['Airport', 'Backpack', 'Bicycle', 'Breakfast', 'Candle', 'Cinema', 'Coffee', 'Computer', 'Dinner', 'Elevator', 'Festival', 'Garden', 'Guitar', 'Hospital', 'Island', 'Jacket', 'Kitchen', 'Library', 'Market', 'Mirror', 'Mountain', 'Museum', 'Newspaper', 'Ocean', 'Palace', 'Passport', 'Piano', 'Pillow', 'Pizza', 'Rainbow', 'Restaurant', 'River', 'Rocket', 'School', 'Shoes', 'Skateboard', 'Smartphone', 'Stadium', 'Sunset', 'Supermarket', 'Telephone', 'Theatre', 'Train', 'Umbrella', 'University', 'Village', 'Wallet', 'Waterfall', 'Wedding', 'Window'] },
    { id: 'food', name: 'Food & Drink', description: 'Crowd-pleasing food, snacks, and drinks', words: ['Biryani', 'Burger', 'Cake', 'Carrot', 'Cheese', 'Chocolate', 'Coconut', 'Coffee', 'Cookie', 'Curry', 'Dosa', 'Dumpling', 'Egg', 'Grapes', 'Honey', 'Ice Cream', 'Idli', 'Juice', 'Lemon', 'Mango', 'Milkshake', 'Noodles', 'Orange', 'Pancake', 'Pasta', 'Peanut', 'Pineapple', 'Popcorn', 'Rice', 'Salad', 'Samosa', 'Sandwich', 'Soup', 'Strawberry', 'Sushi', 'Tea', 'Tomato', 'Vada', 'Watermelon', 'Yogurt', 'Almond', 'Apple', 'Banana', 'Bread', 'Chips', 'Corn', 'Garlic', 'Ginger', 'Mushroom', 'Potato'] },
    { id: 'cricket', name: 'Cricket Players', description: 'Choose a player pool before the round', words: ['Virat Kohli', 'Rohit Sharma', 'Jasprit Bumrah', 'MS Dhoni', 'Sachin Tendulkar', 'Kapil Dev', 'Ravindra Jadeja', 'Hardik Pandya', 'Shubman Gill', 'Rishabh Pant', 'Yashasvi Jaiswal', 'Kuldeep Yadav', 'Mohammed Siraj', 'KL Rahul', 'Suryakumar Yadav', 'Babar Azam', 'Kane Williamson', 'Joe Root', 'Ben Stokes', 'Stuart Broad', 'Jos Buttler', 'James Anderson', 'Pat Cummins', 'Steve Smith', 'Mitchell Starc', 'David Warner', 'Travis Head', 'Glenn Maxwell', 'Quinton de Kock', 'Kagiso Rabada', 'Aiden Markram', 'Rassie van der Dussen', 'Dale Steyn', 'Shakib Al Hasan', 'Mushfiqur Rahim', 'Rashid Khan', 'Mujeeb Ur Rahman', 'Trent Boult', 'Kumar Sangakkara', 'Muttiah Muralitharan', 'Lasith Malinga', 'Mahela Jayawardene', 'AB de Villiers', 'Faf du Plessis', 'Chris Gayle', 'Andre Russell', 'Dwayne Bravo', 'Brian Lara', 'Marnus Labuschagne', 'Cameron Green'] },
    { id: 'movies', name: 'Movies & TV', description: 'Big-screen worlds and unforgettable characters', words: ['Avatar', 'Batman', 'Bridgerton', 'Dangal', 'Friends', 'Gladiator', 'Harry Potter', 'Inception', 'Joker', 'KGF', 'Leo', 'Marvel', 'Money Heist', 'Mughal-e-Azam', 'Naruto', 'Oppenheimer', 'Parasite', 'Pushpa', 'RRR', 'Rajinikanth', 'Sholay', 'Squid Game', 'Stranger Things', 'Superman', 'The Godfather', 'The Office', 'Titanic', 'Vikings', 'Wednesday', 'Witcher', 'Baahubali', 'Barbie', 'Breaking Bad', 'Chennai Express', 'Coco', 'Don', 'E.T.', 'Frozen', 'Godzilla', 'Jailer', 'Kantara', 'Lucifer', 'Memento', 'Moana', 'Pokémon', 'Rocky', 'Spider-Man', 'Terminator', 'Toy Story', 'WALL-E'] },
];

@Component({
    selector: 'app-imposter',
    templateUrl: './imposter.component.html',
    styleUrl: './imposter.component.css',
})
export class ImposterComponent {
    protected readonly gameState = inject(GameStateService);
    protected readonly players = this.gameState.players;
    protected readonly scores = this.gameState.imposterScores;

    protected readonly phase = signal<ImposterPhase>('setup');
    protected readonly imposterCount = signal(1);
    protected readonly hintsEnabled = signal(true);
    protected readonly selectedCategory = signal('everyday');
    protected readonly customWordHeading = signal(localStorage.getItem('imposter-custom-heading') ?? 'My custom words');
    protected readonly customWords = signal(localStorage.getItem('imposter-custom-values') ?? '');
    protected readonly imposterCustomLists = signal(readCustomLists('imposter-custom-lists', 'imposter-custom-heading', 'imposter-custom-values', 'My custom words'));
    protected readonly revealOpen = signal(false);
    protected readonly currentPlayerIndex = signal(0);
    protected readonly startingPlayerIndex = signal(0);
    protected readonly secretWord = signal('');
    protected readonly imposterIds = signal<number[]>([]);
    protected readonly voteTarget = signal(0);
    protected readonly voteIndex = signal(0);
    protected readonly votes = signal<Record<number, number>>({});
    protected readonly caughtImposters = signal<CaughtImposter[]>([]);
    protected readonly finalGuess = signal('');
    protected readonly finalGuessUsed = signal(false);
    protected readonly resultMessage = signal('');

    protected readonly currentPlayer = computed(() => this.players()[this.currentPlayerIndex()]);
    protected readonly startingPlayer = computed(() => this.players()[this.startingPlayerIndex()] ?? this.players()[0]);
    protected readonly visibleCategories = computed<Category[]>(() => [...imposterCategories, ...this.imposterCustomLists().map((list, index) => ({ id: `custom-${index}`, name: list.heading, description: 'Your saved custom word list', words: parseValues(list.values) }))]);
    protected readonly canStart = computed(() => this.players().length >= 3 && this.selectedCategory() !== '');
    /** Keep at least two crew members so a round is still playable. */
    protected readonly imposterCountOptions = computed(() => [1, 2, 3].filter((count) => count === 1 || count <= this.players().length - 2));
    protected readonly canGuess = computed(() => this.caughtImposters().length > 0 && !this.finalGuessUsed());

    protected isImposter(playerId: number): boolean {
        return this.imposterIds().includes(playerId);
    }

    protected startImposter(): void {
        if (!this.canStart()) return;
        const category = this.visibleCategories().find((item) => item.id === this.selectedCategory()) ?? imposterCategories[0];
        const words = parseValues(category.words.join(','));
        this.secretWord.set(words[Math.floor(Math.random() * words.length)]);

        const count = Math.max(1, Math.min(this.imposterCount(), this.players().length - 2));
        this.imposterIds.set(shuffle(this.players()).slice(0, count).map((p) => p.id));
        this.startingPlayerIndex.set(Math.floor(Math.random() * this.players().length));
        this.currentPlayerIndex.set(0);
        this.revealOpen.set(false);
        this.resetRoundResult();
        this.phase.set('reveal');
    }

    protected revealCard(): void {
        this.revealOpen.set(true);
    }

    protected nextReveal(): void {
        if (this.currentPlayerIndex() < this.players().length - 1) {
            this.currentPlayerIndex.update((index) => index + 1);
            this.revealOpen.set(false);
        } else {
            this.phase.set('clues');
        }
    }

    protected beginDiscussion(): void {
        this.phase.set('discussion');
    }

    protected beginVote(): void {
        this.voteIndex.set(0);
        this.voteTarget.set(0);
        this.votes.set({});
        this.phase.set('vote');
    }

    protected submitVote(): void {
        const voter = this.players()[this.voteIndex()];
        if (!voter || this.voteTarget() === 0 || this.voteTarget() === voter.id) return;

        const allVotes = { ...this.votes(), [voter.id]: this.voteTarget() };
        this.votes.set(allVotes);
        this.voteTarget.set(0);

        if (this.voteIndex() < this.players().length - 1) {
            this.voteIndex.update((index) => index + 1);
            return;
        }

        // Only crew votes count. Each imposter earns a point for every crew member who did not vote for them.
        const crew = this.players().filter((player) => !this.isImposter(player.id));
        const votesAgainst = (imposterId: number) => crew.filter((player) => allVotes[player.id] === imposterId).length;

        const nextScores = this.players().map((player) => {
            const earned = this.isImposter(player.id)
                ? crew.length - votesAgainst(player.id)
                : this.isImposter(allVotes[player.id]) ? 1 : 0;
            return { playerId: player.id, points: scoreFor(this.scores(), player.id) + earned };
        });

        const caught = this.imposterIds()
            .map((id) => ({ id, votesAgainst: votesAgainst(id) }))
            .filter((imposter) => imposter.votesAgainst > 0);

        this.gameState.updateImposterScores(nextScores);
        this.caughtImposters.set(caught);
        this.resultMessage.set(caught.length > 0 ? 'The imposter was caught. One last guess can change everything.' : 'The imposter slipped through. Imposter wins!');
        this.phase.set('result');
    }

    /** A correct guess wins back the points each caught imposter lost to crew votes. */
    protected submitFinalGuess(): void {
        if (!this.canGuess() || !this.finalGuess().trim()) return;
        this.finalGuessUsed.set(true);

        const correct = this.finalGuess().trim().toLowerCase() === this.secretWord().trim().toLowerCase();
        if (correct) {
            const bonus = new Map(this.caughtImposters().map((imposter) => [imposter.id, imposter.votesAgainst]));
            this.gameState.updateImposterScores(
                this.scores().map((score) => ({ ...score, points: score.points + (bonus.get(score.playerId) ?? 0) })),
            );
        }
        this.resultMessage.set(correct ? 'Correct guess. The imposter wins!' : 'Wrong guess. The group wins this round!');
    }

    protected setupAnotherRound(): void {
        this.resetRoundResult();
        this.phase.set('setup');
    }

    private resetRoundResult(): void {
        this.voteTarget.set(0);
        this.votes.set({});
        this.caughtImposters.set([]);
        this.finalGuess.set('');
        this.finalGuessUsed.set(false);
        this.resultMessage.set('');
    }

    protected saveCustomWords(event: Event): void {
        this.customWords.set((event.target as HTMLTextAreaElement).value);
    }

    protected saveCustomHeading(event: Event): void {
        this.customWordHeading.set((event.target as HTMLInputElement).value);
    }

    protected addImposterCustomList(): void {
        const list = { heading: this.customWordHeading().trim(), values: parseValues(this.customWords()).join(', ') };
        if (!list.heading || !list.values) return;
        const lists = [...this.imposterCustomLists(), list];
        this.imposterCustomLists.set(lists);
        localStorage.setItem('imposter-custom-lists', JSON.stringify(lists));
        this.selectedCategory.set(`custom-${lists.length - 1}`);
    }

    protected clearImposterCustomData(): void {
        this.customWordHeading.set('My custom words');
        this.customWords.set('');
        this.imposterCustomLists.set([]);
        if (this.selectedCategory().startsWith('custom-')) this.selectedCategory.set('everyday');
        localStorage.removeItem('imposter-custom-lists');
        localStorage.removeItem('imposter-custom-heading');
        localStorage.removeItem('imposter-custom-values');
    }

    protected scoreFor(playerId: number): number {
        return scoreFor(this.scores(), playerId);
    }

    protected leader(): Player | undefined {
        return [...this.players()].sort((a, b) => this.scoreFor(b.id) - this.scoreFor(a.id))[0];
    }
}
