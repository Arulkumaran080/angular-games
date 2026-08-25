import { Component, computed, signal } from '@angular/core';

type Mode = 'home' | 'imposter' | 'dumsharads';
type ImposterPhase = 'setup' | 'reveal' | 'clues' | 'discussion' | 'vote' | 'result';
type Theme = 'dark' | 'light';

interface Player { id: number; name: string; }
interface Category { id: string; name: string; description: string; words: string[]; }
interface DumsharadsCategory { id: string; name: string; type: 'movie' | 'song'; titles: string[]; }
interface Score { playerId: number; points: number; }
interface CustomList { heading: string; values: string; }

function readCustomLists(key: string, legacyHeadingKey: string, legacyValuesKey: string, fallbackHeading: string): CustomList[] {
  const stored = localStorage.getItem(key);
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as CustomList[];
      if (Array.isArray(parsed)) return parsed.filter((list) => list.heading.trim() && list.values.trim());
    } catch { /* Ignore malformed local data and use the legacy values below. */ }
  }
  const legacyValues = localStorage.getItem(legacyValuesKey) ?? '';
  return legacyValues.trim() ? [{ heading: localStorage.getItem(legacyHeadingKey) || fallbackHeading, values: legacyValues }] : [];
}

const imposterCategories: Category[] = [
  { id: 'everyday', name: 'Everyday Life', description: 'Familiar things with plenty of clue paths', words: ['Airport', 'Backpack', 'Bicycle', 'Breakfast', 'Candle', 'Cinema', 'Coffee', 'Computer', 'Dinner', 'Elevator', 'Festival', 'Garden', 'Guitar', 'Hospital', 'Island', 'Jacket', 'Kitchen', 'Library', 'Market', 'Mirror', 'Mountain', 'Museum', 'Newspaper', 'Ocean', 'Palace', 'Passport', 'Piano', 'Pillow', 'Pizza', 'Rainbow', 'Restaurant', 'River', 'Rocket', 'School', 'Shoes', 'Skateboard', 'Smartphone', 'Stadium', 'Sunset', 'Supermarket', 'Telephone', 'Theatre', 'Train', 'Umbrella', 'University', 'Village', 'Wallet', 'Waterfall', 'Wedding', 'Window'] },
  { id: 'food', name: 'Food & Drink', description: 'Crowd-pleasing food, snacks, and drinks', words: ['Biryani', 'Burger', 'Cake', 'Carrot', 'Cheese', 'Chocolate', 'Coconut', 'Coffee', 'Cookie', 'Curry', 'Dosa', 'Dumpling', 'Egg', 'Grapes', 'Honey', 'Ice Cream', 'Idli', 'Juice', 'Lemon', 'Mango', 'Milkshake', 'Noodles', 'Orange', 'Pancake', 'Pasta', 'Peanut', 'Pineapple', 'Popcorn', 'Rice', 'Salad', 'Samosa', 'Sandwich', 'Soup', 'Strawberry', 'Sushi', 'Tea', 'Tomato', 'Vada', 'Watermelon', 'Yogurt', 'Almond', 'Apple', 'Banana', 'Bread', 'Chips', 'Corn', 'Garlic', 'Ginger', 'Mushroom', 'Potato'] },
  { id: 'cricket', name: 'Cricket Players', description: 'Choose a player pool before the round', words: ['Virat Kohli', 'Rohit Sharma', 'Jasprit Bumrah', 'MS Dhoni', 'Sachin Tendulkar', 'Kapil Dev', 'Ravindra Jadeja', 'Hardik Pandya', 'Shubman Gill', 'Rishabh Pant', 'Yashasvi Jaiswal', 'Kuldeep Yadav', 'Mohammed Siraj', 'KL Rahul', 'Suryakumar Yadav', 'Babar Azam', 'Kane Williamson', 'Joe Root', 'Ben Stokes', 'Stuart Broad', 'Jos Buttler', 'James Anderson', 'Pat Cummins', 'Steve Smith', 'Mitchell Starc', 'David Warner', 'Travis Head', 'Glenn Maxwell', 'Quinton de Kock', 'Kagiso Rabada', 'Aiden Markram', 'Rassie van der Dussen', 'Dale Steyn', 'Shakib Al Hasan', 'Mushfiqur Rahim', 'Rashid Khan', 'Mujeeb Ur Rahman', 'Trent Boult', 'Kumar Sangakkara', 'Muttiah Muralitharan', 'Lasith Malinga', 'Mahela Jayawardene', 'AB de Villiers', 'Faf du Plessis', 'Chris Gayle', 'Andre Russell', 'Dwayne Bravo', 'Brian Lara', 'Marnus Labuschagne', 'Cameron Green'] },
  { id: 'movies', name: 'Movies & TV', description: 'Big-screen worlds and unforgettable characters', words: ['Avatar', 'Batman', 'Bridgerton', 'Dangal', 'Friends', 'Gladiator', 'Harry Potter', 'Inception', 'Joker', 'KGF', 'Leo', 'Marvel', 'Money Heist', 'Mughal-e-Azam', 'Naruto', 'Oppenheimer', 'Parasite', 'Pushpa', 'RRR', 'Rajinikanth', 'Sholay', 'Squid Game', 'Stranger Things', 'Superman', 'The Godfather', 'The Office', 'Titanic', 'Vikings', 'Wednesday', 'Witcher', 'Baahubali', 'Barbie', 'Breaking Bad', 'Chennai Express', 'Coco', 'Don', 'E.T.', 'Frozen', 'Godzilla', 'Jailer', 'Kantara', 'Lucifer', 'Memento', 'Moana', 'Pokémon', 'Rocky', 'Spider-Man', 'Terminator', 'Toy Story', 'WALL-E'] },
];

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
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
  host: { '[class.light-theme]': "theme() === 'light'" },
})
export class App {
  protected readonly math = Math;
  protected readonly theme = signal<Theme>((localStorage.getItem('party-theme') as Theme) || 'dark');
  protected readonly mode = signal<Mode>('home');
  protected readonly phase = signal<ImposterPhase>('setup');
  protected readonly players = signal<Player[]>([{ id: 1, name: 'Player 1' }, { id: 2, name: 'Player 2' }, { id: 3, name: 'Player 3' }]);
  protected readonly playerCount = signal(3);
  protected readonly imposterCount = signal(1);
  protected readonly hintsEnabled = signal(true);
  protected readonly selectedCategory = signal('everyday');
  protected readonly selectedCricketPool = signal('all');
  protected readonly customWordHeading = signal(localStorage.getItem('imposter-custom-heading') ?? 'My custom words');
  protected readonly customWords = signal(localStorage.getItem('imposter-custom-values') ?? '');
  protected readonly imposterCustomLists = signal<CustomList[]>(readCustomLists('imposter-custom-lists', 'imposter-custom-heading', 'imposter-custom-values', 'My custom words'));
  protected readonly customTitles = signal(localStorage.getItem('dumsharads-custom') ?? '');
  protected readonly customTitleHeading = signal(localStorage.getItem('dumsharads-custom-heading') ?? 'My custom titles');
  protected readonly dumsharadsCustomLists = signal<CustomList[]>(readCustomLists('dumsharads-custom-lists', 'dumsharads-custom-heading', 'dumsharads-custom', 'My custom titles'));
  protected readonly selectedDumsharadsType = signal<'movie' | 'song'>('movie');
  protected readonly selectedDumsharadsCategories = signal<string[]>(['movie-new']);
  protected readonly revealOpen = signal(false);
  protected readonly currentPlayerIndex = signal(0);
  protected readonly secretWord = signal('');
  protected readonly imposterId = signal(0);
  protected readonly voteTarget = signal(0);
  protected readonly voteIndex = signal(0);
  protected readonly votes = signal<Record<number, number>>({});
  protected readonly finalGuess = signal('');
  protected readonly resultMessage = signal('');
  protected readonly scores = signal<Score[]>(JSON.parse(localStorage.getItem('party-scores') ?? '[]') as Score[]);
  protected readonly dumsharadsStarted = signal(false);
  protected readonly generatedTitle = signal('');
  protected readonly showScores = signal(false);
  protected readonly actingPlayerIndex = signal(0);
  protected readonly finderId = signal(0);
  protected readonly dumsharadsResult = signal('');

  protected readonly currentPlayer = computed(() => this.players()[this.currentPlayerIndex()]);
  protected readonly visibleCategories = computed(() => [...imposterCategories, ...this.imposterCustomLists().map((list, index) => ({ id: `custom-${index}`, name: list.heading, description: 'Your saved custom word list', words: this.parseValues(list.values) }))]);
  protected readonly dumsharadsOptions = computed(() => dumsharadsCategories);
  protected readonly canStart = computed(() => this.players().length >= 3 && this.selectedCategory() !== '');
  protected readonly cricketPools = [{ id: 'all', name: 'All Players' }, { id: 'indian', name: 'Indian Players' }, { id: 'international', name: 'International Players' }, { id: 'recent-indian', name: 'Recent Indian Players' }, { id: 'recent-international', name: 'Recent International Players' }, { id: 'recent', name: 'Recent Players' }];

  protected parseValues(values: string): string[] { return [...new Set(values.split(',').map((value) => value.trim()).filter(Boolean))]; }

  protected toggleTheme(): void { const nextTheme = this.theme() === 'dark' ? 'light' : 'dark'; this.theme.set(nextTheme); localStorage.setItem('party-theme', nextTheme); }
  protected goHome(): void { this.mode.set('home'); this.phase.set('setup'); }
  protected openMode(nextMode: 'imposter' | 'dumsharads'): void { this.mode.set(nextMode); this.phase.set('setup'); if (nextMode === 'dumsharads') this.dumsharadsStarted.set(false); }
  protected toggleScores(): void { this.showScores.update((visible) => !visible); }

  protected setPlayerCount(count: number): void {
    this.playerCount.set(count);
    this.players.update((players) => players.slice(0, count).concat(Array.from({ length: Math.max(0, count - players.length) }, (_, index) => ({ id: players.length + index + 1, name: `Player ${players.length + index + 1}` }))));
    if (this.imposterCount() >= count) this.imposterCount.set(Math.max(1, count - 1));
  }
  protected updatePlayerName(id: number, event: Event): void { const input = event.target as HTMLInputElement; this.players.update((players) => players.map((player) => player.id === id ? { ...player, name: input.value || `Player ${id}` } : player)); }
  protected removePlayer(id: number): void { if (this.players().length <= 3) return; this.players.update((players) => players.filter((player) => player.id !== id)); this.playerCount.set(this.players().length); this.imposterCount.set(Math.min(this.imposterCount(), this.players().length - 1)); }

  protected startImposter(): void {
    if (!this.canStart()) return;
    const category = this.visibleCategories().find((item) => item.id === this.selectedCategory()) ?? imposterCategories[0];
    const words = this.parseValues(category.words.join(','));
    this.secretWord.set(words[Math.floor(Math.random() * words.length)]);
    const shuffledPlayers = [...this.players()].sort(() => Math.random() - 0.5);
    this.imposterId.set(shuffledPlayers[0].id); this.currentPlayerIndex.set(0); this.revealOpen.set(false); this.phase.set('reveal');
  }
  protected revealCard(): void { this.revealOpen.set(true); }
  protected nextReveal(): void { if (this.currentPlayerIndex() < this.players().length - 1) { this.currentPlayerIndex.update((index) => index + 1); this.revealOpen.set(false); } else { this.phase.set('clues'); } }
  protected beginDiscussion(): void { this.phase.set('discussion'); }
  protected beginVote(): void { this.voteIndex.set(0); this.votes.set({}); this.phase.set('vote'); }
  protected submitVote(): void {
    const voter = this.players()[this.voteIndex()];
    const allVotes = { ...this.votes(), [voter.id]: this.voteTarget() };
    this.votes.set(allVotes);
    if (this.voteIndex() < this.players().length - 1) { this.voteIndex.update((index) => index + 1); this.voteTarget.set(0); return; }
    const correctVoters = this.players().filter((player) => player.id !== this.imposterId() && allVotes[player.id] === this.imposterId()).length;
    const caught = correctVoters > 0;
    const imposterPoints = caught ? Math.max(0, this.players().length - 1 - correctVoters) : this.players().length - 1;
    const nextScores = this.players().map((player) => ({ playerId: player.id, points: (this.scores().find((score) => score.playerId === player.id)?.points ?? 0) + (player.id === this.imposterId() ? imposterPoints : allVotes[player.id] === this.imposterId() ? 1 : 0) }));
    this.scores.set(nextScores);
    localStorage.setItem('party-scores', JSON.stringify(this.scores()));
    this.resultMessage.set(caught ? 'The imposter was caught. One last guess can change everything.' : 'The imposter slipped through. Imposter wins!'); this.phase.set('result');
  }
  protected submitFinalGuess(): void { this.resultMessage.set(this.finalGuess().trim().toLowerCase() === this.secretWord().toLowerCase() ? 'Correct guess. The imposter wins!' : 'Wrong guess. The group wins this round!'); }
  protected saveCustomWords(event: Event): void { this.customWords.set((event.target as HTMLTextAreaElement).value); }
  protected saveCustomHeading(event: Event): void { this.customWordHeading.set((event.target as HTMLInputElement).value); }
  protected addImposterCustomList(): void { const list = { heading: this.customWordHeading().trim(), values: this.parseValues(this.customWords()).join(', ') }; if (!list.heading || !list.values) return; const lists = [...this.imposterCustomLists(), list]; this.imposterCustomLists.set(lists); localStorage.setItem('imposter-custom-lists', JSON.stringify(lists)); this.selectedCategory.set(`custom-${lists.length - 1}`); }
  protected clearPoints(): void { this.scores.set([]); localStorage.removeItem('party-scores'); }
  protected clearImposterCustomData(): void { this.customWordHeading.set('My custom words'); this.customWords.set(''); this.imposterCustomLists.set([]); localStorage.removeItem('imposter-custom-lists'); localStorage.removeItem('imposter-custom-heading'); localStorage.removeItem('imposter-custom-values'); }
  protected clearDumsharadsCustomData(): void { this.customTitleHeading.set('My custom titles'); this.customTitles.set(''); this.dumsharadsCustomLists.set([]); localStorage.removeItem('dumsharads-custom-lists'); localStorage.removeItem('dumsharads-custom-heading'); localStorage.removeItem('dumsharads-custom'); }
  protected toggleDumsharadsCategory(id: string): void { this.selectedDumsharadsCategories.update((categories) => categories.includes(id) ? categories.filter((category) => category !== id) : [...categories, id]); }
  protected changeDumsharadsType(type: 'movie' | 'song'): void { this.selectedDumsharadsType.set(type); }
  protected saveCustomTitles(event: Event): void { this.customTitles.set((event.target as HTMLTextAreaElement).value); }
  protected saveCustomTitleHeading(event: Event): void { this.customTitleHeading.set((event.target as HTMLInputElement).value); }
  protected addDumsharadsCustomList(): void { const list = { heading: this.customTitleHeading().trim(), values: this.parseValues(this.customTitles()).join(', ') }; if (!list.heading || !list.values) return; const lists = [...this.dumsharadsCustomLists(), list]; this.dumsharadsCustomLists.set(lists); localStorage.setItem('dumsharads-custom-lists', JSON.stringify(lists)); }
  protected startDumsharads(): void { this.dumsharadsStarted.set(true); this.generateDumsharadsTitle(); }
  protected generateDumsharadsTitle(): void { const selected = dumsharadsCategories.filter((category) => this.selectedDumsharadsCategories().includes(category.id)).flatMap((category) => category.titles); const custom = this.dumsharadsCustomLists().flatMap((list) => this.parseValues(list.values)); const titles = [...new Set([...selected, ...custom])]; this.generatedTitle.set(titles[Math.floor(Math.random() * titles.length)] ?? 'Add a title to begin'); this.dumsharadsResult.set(''); }
  protected scoreDumsharads(): void { const acting = this.players()[this.actingPlayerIndex()]; const nextScores = this.scores().map((score) => score.playerId === acting.id ? { ...score, points: score.points + 2 } : score.playerId === this.finderId() ? { ...score, points: score.points + 1 } : score); this.scores.set(this.players().map((player) => nextScores.find((score) => score.playerId === player.id) ?? { playerId: player.id, points: player.id === acting.id ? 2 : player.id === this.finderId() ? 1 : 0 })); localStorage.setItem('party-scores', JSON.stringify(this.scores())); this.dumsharadsResult.set(`${acting.name} earns 2 points. ${this.players().find((player) => player.id === this.finderId())?.name ?? 'The finder'} earns 1 point.`); }
  protected scoreFor(playerId: number): number { return this.scores().find((score) => score.playerId === playerId)?.points ?? 0; }
  protected leader(): Player | undefined { return [...this.players()].sort((a, b) => this.scoreFor(b.id) - this.scoreFor(a.id))[0]; }
}
