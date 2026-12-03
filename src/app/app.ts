import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ThemeService } from './services/theme.service';
import { IconComponent } from './shared/icon.component';

@Component({
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, IconComponent],
})
export class App {
  protected readonly themeService = inject(ThemeService);
}
