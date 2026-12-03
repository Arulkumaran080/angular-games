import { DOCUMENT, Service, effect, inject, signal } from '@angular/core';

export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'party-theme';
const THEME_COLORS: Record<Theme, string> = { dark: '#08070d', light: '#f5f0ea' };

function readTheme(): Theme {
    try {
        return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
    } catch {
        return 'dark';
    }
}

/** Owns the light/dark theme: applies it to <html> and the browser chrome colour. */
@Service()
export class ThemeService {
    private readonly document = inject(DOCUMENT);
    readonly theme = signal<Theme>(readTheme());

    constructor() {
        effect(() => {
            const theme = this.theme();
            this.document.documentElement.classList.toggle('light-theme', theme === 'light');
            this.document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
            try {
                localStorage.setItem(STORAGE_KEY, theme);
            } catch {
                /* storage unavailable (private mode) — theme still applies for this session */
            }
        });
    }

    toggle(): void {
        this.theme.update((theme) => (theme === 'dark' ? 'light' : 'dark'));
    }
}
