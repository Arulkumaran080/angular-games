import { Component, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

type Theme = 'dark' | 'light';

function readTheme(): Theme {
  try {
    return localStorage.getItem('party-theme') === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

@Component({
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
  imports: [RouterLink, RouterOutlet],
  host: { '[class.light-theme]': "theme() === 'light'" },
})
export class App {
  protected readonly theme = signal<Theme>(readTheme());

  protected toggleTheme(): void {
    const nextTheme = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(nextTheme);
    localStorage.setItem('party-theme', nextTheme);
  }
}
