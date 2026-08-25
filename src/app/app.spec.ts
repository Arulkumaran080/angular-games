import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the two party games', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Make a little');
    expect(compiled.textContent).toContain('Imposter');
    expect(compiled.textContent).toContain('Dumsharads');
  });

  it('opens the Imposter setup from home', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const imposterCard = fixture.nativeElement.querySelector('.primary-card') as HTMLButtonElement;
    imposterCard.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Build your table');
  });

  it('scores a three-player caught imposter round correctly', async () => {
    localStorage.removeItem('party-scores');
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance as unknown as {
      players: () => Array<{ id: number; name: string }>;
      imposterId: { set: (id: number) => void };
      voteIndex: { set: (index: number) => void };
      voteTarget: { set: (id: number) => void };
      submitVote: () => void;
      scores: () => Array<{ playerId: number; points: number }>;
    };
    app.imposterId.set(3);
    app.voteIndex.set(0);
    app.voteTarget.set(3);
    app.submitVote();
    app.voteTarget.set(2);
    app.submitVote();
    app.voteTarget.set(2);
    app.submitVote();
    expect(app.scores()).toEqual([{ playerId: 1, points: 1 }, { playerId: 2, points: 0 }, { playerId: 3, points: 1 }]);
  });
});
