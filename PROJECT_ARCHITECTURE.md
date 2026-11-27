# PROJECT ARCHITECTURE — Party Night

## Overview

**Party Night** is a modular, signal-based Angular application for hosting party games on a single device. Players pass the phone between turns while playing competitive games with independent scoring systems.

**Version**: Angular 22+  
**Key Pattern**: Standalone components, signal-based state, per-game score tracking, route-based navigation

---

## Core Philosophy

1. **Modularity**: Each game is a standalone component with full encapsulation of state, logic, and UI.
2. **Independence**: Games have separate scoreboard tracking (e.g., `imposter-scores` vs `dumsharads-scores`).
3. **Shared Only What's Necessary**: Player list is shared across games; individual game scores are not.
4. **Signal-Driven Reactivity**: No NgModules, no observables for UI state—only Angular signals.
5. **Type Safety**: Strict TypeScript with typed interfaces for all significant entities.

---

## Directory Structure

```
src/
├── app/
│   ├── app.ts                    # Root app shell (theme, players, routing)
│   ├── app.html                  # Root layout with topbar and <router-outlet>
│   ├── app.css                   # Global styles, theme variables
│   ├── app.routes.ts             # Route definitions
│   │
│   ├── home/
│   │   ├── home.component.ts     # Game selection & high-score display
│   │   ├── home.component.html   # Game cards with images & stats
│   │   └── home.component.css    # Card styling & animations
│   │
│   ├── imposter/
│   │   ├── imposter.component.ts   # Game state (phase, voting, scoring)
│   │   ├── imposter.component.html # Setup, reveal, clues, vote, result phases
│   │   └── imposter.component.css  # Game-specific styling
│   │
│   ├── dumsharads/
│   │   ├── dumsharads.component.ts   # Game state (pools, titles, turns)
│   │   ├── dumsharads.component.html # Setup & play modes
│   │   └── dumsharads.component.css  # Game-specific styling
│   │
│   └── app.config.ts            # Angular config (providers)
│
├── main.ts                       # Bootstrap entry point
├── index.html                    # HTML shell
└── styles.css                    # Global theme variables

public/
├── images/
│   ├── imposter.svg             # Imposter game card image
│   └── dumsharads.svg           # Dumsharads game card image
└── ...
```

---

## Key Concepts

### 1. **App Shell** (`app.ts` / `app.html`)

The root component manages:
- **Global state**: `players` (shared), `theme`, `playerCount`
- **Routing**: `<router-outlet>` displays active game or home
- **Topbar**: Brand, theme toggle, back button (when needed)
- **Player management**: Add/remove/edit players

Does NOT manage:
- Individual game logic
- Per-game scoring
- Game-specific UI states

**Interface**:
```typescript
// From app.ts
protected readonly players = signal<Player[]>([...]);
protected readonly theme = signal<Theme>('dark');
protected readonly playerCount = signal(3);
```

### 2. **Game Component Pattern**

Each game (`ImposterComponent`, `DumsharadsComponent`) follows this pattern:

**Inputs** (from parent):
```typescript
readonly players = input<Player[]>([]);
readonly scores = input<Score[]>([]);  // Game-specific scores
```

**Outputs** (to parent):
```typescript
readonly scoresChange = output<Score[]>();  // Emit updated scores
```

**Local State**: All game-specific signals (phases, selections, results)

**Responsibilities**:
- Manage entire game lifecycle
- Own template and styling
- Emit score changes to parent
- Persist game-specific data to localStorage

**Example from ImposterComponent**:
```typescript
export class ImposterComponent {
  readonly players = input<Player[]>([]);
  readonly scores = input<Score[]>([]);
  readonly scoresChange = output<Score[]>();

  protected readonly phase = signal<ImposterPhase>('setup');
  protected readonly secretWord = signal('');
  // ... more state ...

  protected submitVote(): void {
    // ... scoring logic ...
    this.scoresChange.emit(nextScores);  // Emit to parent
  }
}
```

### 3. **Score Management**

**Per-Game Separation**:
- `imposter-scores` — localStorage key for Imposter game only
- `dumsharads-scores` — localStorage key for Dumsharads game only

**App Shell Updates**:
```typescript
// In app.ts
protected readonly imposterScores = signal<Score[]>(...);
protected readonly dumsharadsScores = signal<Score[]>(...);

protected updateImposterScores(nextScores: Score[]): void {
  this.imposterScores.set(nextScores);
  localStorage.setItem('imposter-scores', JSON.stringify(nextScores));
}

protected updateDumsharadsScores(nextScores: Score[]): void {
  this.dumsharadsScores.set(nextScores);
  localStorage.setItem('dumsharads-scores', JSON.stringify(nextScores));
}
```

**Home Page Usage**:
```html
<!-- Imposter high score -->
<span>High Score: {{ imposterHighScore() }} pts</span>

<!-- Dumsharads high score -->
<span>High Score: {{ dumsharadsHighScore() }} pts</span>
```

### 4. **Routing**

Defined in `app.routes.ts`:
```typescript
export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', component: HomeComponent },
  { path: 'imposter', component: ImposterComponent },
  { path: 'dumsharads', component: DumsharadsComponent },
  { path: '**', redirectTo: 'home' },
];
```

Provided in `main.ts`:
```typescript
bootstrapApplication(App, {
  providers: [
    provideRouter(routes),
    // ... other providers ...
  ],
});
```

Navigation from components:
```typescript
// In home.component.ts
import { RouterLink } from '@angular/router';

// In template
<a [routerLink]="'/imposter'">Play Imposter</a>
```

---

## Adding a New Game

Follow this checklist to add a new game to the platform:

### Step 1: Create Game Component

Create folder: `src/app/my-game/`

**my-game.component.ts**:
```typescript
import { Component, input, output } from '@angular/core';

interface Player { id: number; name: string; }
interface Score { playerId: number; points: number; }

@Component({
  selector: 'app-my-game',
  templateUrl: './my-game.component.html',
  styleUrl: './my-game.component.css',
})
export class MyGameComponent {
  readonly players = input<Player[]>([]);
  readonly scores = input<Score[]>([]);
  readonly scoresChange = output<Score[]>();

  // TODO: Add game-specific state signals
  // TODO: Add game logic methods
}
```

**my-game.component.html**:
```html
<section class="game-view page-enter">
  <div class="section-heading">
    <h1>My Game</h1>
  </div>
  <!-- Game UI here -->
</section>
```

**my-game.component.css**:
```css
:host { display: block; }
/* Game-specific styles here */
```

### Step 2: Update App Shell

**Update`app.ts`**:
```typescript
import { MyGameComponent } from './my-game/my-game.component';

@Component({
  imports: [
    HomeComponent,
    ImposterComponent,
    DumsharadsComponent,
    MyGameComponent,  // Add here
  ],
  // ...
})
export class App {
  protected readonly myGameScores = signal<Score[]>(
    JSON.parse(localStorage.getItem('my-game-scores') ?? '[]')
  );

  protected updateMyGameScores(nextScores: Score[]): void {
    this.myGameScores.set(nextScores);
    localStorage.setItem('my-game-scores', JSON.stringify(nextScores));
  }
}
```

**Update `app.html`** to include the game route:
```html
<my-game
  [players]="players()"
  [scores]="myGameScores()"
  (scoresChange)="updateMyGameScores($event)"
></my-game>
```

### Step 3: Add Route

**Update `app.routes.ts`**:
```typescript
{ path: 'my-game', component: MyGameComponent },
```

### Step 4: Add Home Card

**Update `home.component.ts`**:
```typescript
protected readonly games: GameCard[] = [
  // ... existing games ...
  {
    id: 'my-game',
    title: 'My Game',
    description: 'Description of my game.',
    badge: '03 / CATEGORY',
    icon: '★',
    image: '/images/my-game.svg',
    route: '/my-game',
  },
];
```

**Add image**: `public/images/my-game.svg`

### Step 5: Test

1. Run `npm start`
2. Navigate to home page
3. Verify game card appears
4. Click card → should navigate to game
5. Play game and verify scores are saved to `localStorage` under `my-game-scores`

---

## Key Interfaces

### Player
```typescript
interface Player { 
  id: number;
  name: string;
}
```

### Score
```typescript
interface Score { 
  playerId: number;
  points: number;
}
```

### Game Card (Home Page)
```typescript
interface GameCard {
  id: string;
  title: string;
  description: string;
  badge: string;
  icon: string;
  image: string;
  route: string;
}
```

### Custom List (Imposter & Dumsharads)
```typescript
interface CustomList {
  heading: string;
  values: string;  // comma-separated
}
```

---

## Data Persistence

### localStorage Keys

| Key | Purpose | Format |
|-----|---------|--------|
| `party-theme` | Global theme preference | `'dark' \| 'light'` |
| `imposter-scores` | Imposter game scores | `Score[]` (JSON) |
| `dumsharads-scores` | Dumsharads game scores | `Score[]` (JSON) |
| `imposter-custom-lists` | Imposter custom word lists | `CustomList[]` (JSON) |
| `dumsharads-custom-lists` | Dumsharads custom title lists | `CustomList[]` (JSON) |
| `imposter-custom-*` | Legacy keys (read-only for backward compat) | string |
| `dumsharads-custom-*` | Legacy keys (read-only for backward compat) | string |

### Backward Compatibility

The `readCustomLists()` utility (used in both game components) handles migration:
1. Tries to parse new JSON format first
2. Falls back to legacy comma-separated string format if JSON missing
3. Auto-converts to new format on next save

---

## Styling & Theme

### Global Theme Variables (app.css)

```css
:root {
  --bg: #11100f;
  --surface: #1a1817;
  --surface-2: #24201f;
  --text: #f5f0e9;
  --muted: #a9a29b;
  --line: #3b3531;
  --accent: #ec4b35;
  --accent-soft: #ffb39f;
}

:root.light-theme {
  --bg: #f5f1eb;
  --surface: #fffdfa;
  /* ... light mode overrides ... */
}
```

**Usage in Components**:
```css
.my-element {
  background: var(--surface, #1a1817);
  color: var(--text, #f5f0e9);
  border: 1px solid var(--line, #3b3531);
}
```

**Theme Toggle**:
```typescript
protected toggleTheme(): void {
  const nextTheme = this.theme() === 'dark' ? 'light' : 'dark';
  this.theme.set(nextTheme);
  localStorage.setItem('party-theme', nextTheme);
}
```

---

## Best Practices

1. **Keep Games Isolated**: Don't import other game components; all communication goes through parent inputs/outputs.
2. **Emit Score Changes**: Always call `scoresChange.emit()` after scoring changes, never try to update parent signals directly.
3. **Persist State Locally**: Use localStorage for custom lists and preferences within each game.
4. **Use Computed Signals**: Derive state from other signals using `computed()` to maintain reactivity.
5. **Type All Inputs**: Import and use clear TypeScript interfaces; avoid `any`.
6. **Keep Templates Simple**: Use `@if`, `@for`, `@switch` instead of `*ngIf`, `*ngFor`; use async pipe for observables.
7. **CSS Encapsulation**: Put game-specific styles in game `.css` file; use `:host` to style the component itself.
8. **Accessibility**: Include `aria-label`, `role` attributes; test with AXE checker.

---

## Common Tasks

### Modify a Game's Scoring Logic

Edit the game component's scoring method. For example:
```typescript
// imposter/imposter.component.ts
protected submitVote(): void {
  // ... voting logic ...
  const nextScores = this.updateScoresWithNewLogic();
  this.scoresChange.emit(nextScores);  // Emit to parent
}
```

### Add a New Setup Option (e.g., Game Mode)

Add a new signal to the game component and bind it in the template:
```typescript
protected readonly gameMode = signal('easy');

protected changeMode(mode: string): void {
  this.gameMode.set(mode);
}
```

```html
<button (click)="changeMode('easy')" [class.active]="gameMode() === 'easy'">
  Easy
</button>
```

### Adjust Home Page High Score Calculation

Edit `home.component.ts`:
```typescript
protected readonly myGameHighScore = computed(() => {
  const scores = this.myGameScores();
  if (scores.length === 0) return 0;
  return Math.max(...scores.map((s) => s.points));
});
```

### Change Theme Colors

Edit `app.css` CSS variables or add per-game overrides in component CSS:
```css
:host { --accent: #your-color; }
```

---

## Debugging

### Check Score Persistence

Open browser DevTools → Application tab → LocalStorage and search for `imposter-scores` or `dumsharads-scores`.

### Check Component Communication

Add debug logs to game components:
```typescript
protected submitVote(): void {
  console.log('Submitting vote. Current scores:', this.scores());
  this.scoresChange.emit(nextScores);
  console.log('Emitted scores:', nextScores);
}
```

### Test Routing

Navigate directly: `http://localhost:4200/imposter` or `/home`

---

## Future Enhancements

- **Multiplayer/Online**: Replace Signals+localStorage with backend API
- **Leaderboard**: Aggregate scores across multiple play sessions
- **Custom Themes**: Let users save theme preferences
- **More Games**: Follow the "Adding a New Game" checklist
- **Animations**: Add transition animations between game phases
- **Sound Effects**: Integrate audio feedback for game events

---

## Questions?

Refer to the source files directly:
- Routing logic: `app.routes.ts`
- Root shell: `app.ts` / `app.html`
- Game patterns: `imposter/`, `dumsharads/`
- Home page: `home/`
