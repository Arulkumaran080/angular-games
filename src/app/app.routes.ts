import { Routes } from '@angular/router';

export const routes: Routes = [
    { path: '', redirectTo: 'home', pathMatch: 'full' },
    { path: 'home', loadComponent: () => import('./home/home.component').then((m) => m.HomeComponent) },
    {
        path: 'player-select',
        loadComponent: () => import('./player-select/player-select.component').then((m) => m.PlayerSelectComponent),
    },
    {
        path: 'player-select/:gameId',
        loadComponent: () => import('./player-select/player-select.component').then((m) => m.PlayerSelectComponent),
    },
    { path: 'imposter', loadComponent: () => import('./imposter/imposter.component').then((m) => m.ImposterComponent) },
    { path: 'dumsharads', loadComponent: () => import('./dumsharads/dumsharads.component').then((m) => m.DumsharadsComponent) },
    { path: 'backtalk', loadComponent: () => import('./backtalk/backtalk.component').then((m) => m.BacktalkComponent) },
    { path: 'tilt-tales', loadComponent: () => import('./tilt-tales/tilt-tales.component').then((m) => m.TiltTalesComponent) },
    { path: 'sketchy', loadComponent: () => import('./sketchy/sketchy.component').then((m) => m.SketchyComponent) },
    { path: 'short-fuse', loadComponent: () => import('./short-fuse/short-fuse.component').then((m) => m.ShortFuseComponent) },
    { path: 'liars-clock', loadComponent: () => import('./liars-clock/liars-clock.component').then((m) => m.LiarsClockComponent) },
    { path: 'rummy', loadComponent: () => import('./rummy/rummy.component').then((m) => m.RummyComponent) },
    { path: 'five-cards', loadComponent: () => import('./five-cards/five-cards.component').then((m) => m.FiveCardsComponent) },
    { path: 'standings', loadComponent: () => import('./standings/standings.component').then((m) => m.StandingsComponent) },
    { path: '**', redirectTo: 'home' },
];
