import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';
import { GameStateService } from './services/game-state.service';
import { ImposterComponent } from './imposter/imposter.component';
import { PlayerSelectComponent } from './player-select/player-select.component';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes, withComponentInputBinding())],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders every game on home', async () => {
    const harness = await RouterTestingHarness.create('/home');
    const text = (harness.routeNativeElement as HTMLElement).textContent;
    expect(text).toContain('GameNight');
    expect(text).toContain('Arcade');
    for (const game of ['Imposter', 'Dumsharads', 'Backtalk', 'Tilt Tales', 'Sketchy', 'Short Fuse', "Liar's Clock", 'Rummy', 'Five Cards']) {
      expect(text).toContain(game);
    }
  });

  it('opens player setup from a game poster', async () => {
    const harness = await RouterTestingHarness.create('/home');
    const posters = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('.poster'));
    posters.find((poster) => poster.textContent?.includes('Imposter'))!.click();
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement!.textContent).toContain("Who's playing?");
    expect(harness.routeNativeElement!.textContent).toContain('Start Imposter');
  });

  for (const [path, heading] of [
    ['/tilt-tales', 'Start Tilt Tales'],
    ['/sketchy', 'Start Sketchy'],
    ['/short-fuse', 'Start Short Fuse'],
    ['/liars-clock', "Start Liar's Clock"],
  ]) {
    it(`opens the ${path} setup screen`, async () => {
      const harness = await RouterTestingHarness.create(path);
      expect(harness.routeNativeElement!.textContent).toContain(heading);
    });
  }

  it('adds points per game and keeps other players', () => {
    const state = TestBed.inject(GameStateService);
    state.addPoints('short-fuse', { 1: 1, 2: 1 });
    state.addPoints('short-fuse', { 2: 3 });
    expect(state.scores('short-fuse')()).toEqual([
      { playerId: 1, points: 1 },
      { playerId: 2, points: 4 },
    ]);
    expect(JSON.parse(localStorage.getItem('short-fuse-scores')!)).toEqual(state.scores('short-fuse')());
    expect(state.scores('sketchy')()).toEqual([]);
  });

  it('survives malformed saved data', () => {
    localStorage.setItem('players', '{bad');
    const service = TestBed.runInInjectionContext(() => new GameStateService());
    expect(service.players().length).toBe(3);
  });
});

describe('PlayerSelectComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('never reuses a removed player id', () => {
    const fixture = TestBed.createComponent(PlayerSelectComponent);
    const component = fixture.componentInstance as unknown as { setPlayerCount: (n: number) => void };
    const state = TestBed.inject(GameStateService);
    state.updateImposterScores([{ playerId: 4, points: 5 }]);

    component.setPlayerCount(4);
    component.setPlayerCount(3);
    component.setPlayerCount(4);

    const ids = state.players().map((p) => p.id);
    expect(new Set(ids).size).toBe(4);
    expect(ids).not.toContain(4);
  });
});

describe('ImposterComponent scoring', () => {
  type ImposterApi = {
    imposterIds: { set: (ids: number[]) => void };
    voteTarget: { set: (id: number) => void };
    beginVote: () => void;
    submitVote: () => void;
    finalGuess: { set: (v: string) => void };
    secretWord: { set: (v: string) => void };
    submitFinalGuess: () => void;
  };

  let imposter: ImposterApi;
  let state: GameStateService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    imposter = TestBed.createComponent(ImposterComponent).componentInstance as unknown as ImposterApi;
    state = TestBed.inject(GameStateService);
  });

  function vote(...targets: number[]): void {
    imposter.beginVote();
    for (const target of targets) {
      imposter.voteTarget.set(target);
      imposter.submitVote();
    }
  }

  it('scores a three-player caught imposter round', () => {
    imposter.imposterIds.set([3]);
    vote(3, 1, 2); // P1 catches P3, P2 votes P1, P3 votes P2
    expect(state.imposterScores()).toEqual([
      { playerId: 1, points: 1 },
      { playerId: 2, points: 0 },
      { playerId: 3, points: 1 },
    ]);
  });

  it('gives a correct final guess back the points lost to votes', () => {
    imposter.imposterIds.set([3]);
    imposter.secretWord.set('Pizza');
    vote(3, 3, 1);
    imposter.finalGuess.set(' pizza ');
    imposter.submitFinalGuess();
    expect(state.imposterScores().find((s) => s.playerId === 3)?.points).toBe(2);
  });

  it('does not let a vote carry over into the next round', () => {
    imposter.imposterIds.set([3]);
    vote(3, 3, 1);
    imposter.beginVote();
    imposter.submitVote(); // nothing selected: must be ignored
    expect(state.imposterScores().find((s) => s.playerId === 1)?.points).toBe(1);
  });
});
