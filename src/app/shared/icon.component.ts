import { Component, input } from '@angular/core';

export type IconName = 'home' | 'trophy' | 'sun' | 'moon' | 'back' | 'chevron' | 'users' | 'plus' | 'minus' | 'trash' | 'play' | 'edit' | 'restore' | 'mic' | 'stop';

/** Decorative line icon. Always pair it with visible text or an aria-label on the parent control. */
@Component({
    selector: 'app-icon',
    host: { style: 'display: contents' },
    template: `
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            @switch (name()) {
                @case ('home') {
                    <path d="M3 10.5 12 3l9 7.5" />
                    <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
                }
                @case ('trophy') {
                    <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
                    <path d="M17 6h3v2a3 3 0 0 1-3 3M7 6H4v2a3 3 0 0 0 3 3" />
                }
                @case ('sun') {
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                }
                @case ('moon') {
                    <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" />
                }
                @case ('back') {
                    <path d="M15 18 9 12l6-6" />
                }
                @case ('chevron') {
                    <path d="m9 18 6-6-6-6" />
                }
                @case ('users') {
                    <circle cx="9" cy="8" r="3.5" />
                    <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a5.5 5.5 0 0 1 3.5 6" />
                }
                @case ('plus') {
                    <path d="M12 5v14M5 12h14" />
                }
                @case ('minus') {
                    <path d="M5 12h14" />
                }
                @case ('trash') {
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                }
                @case ('play') {
                    <path d="M7 4.5v15l12-7.5-12-7.5Z" />
                }
                @case ('edit') {
                    <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" />
                    <path d="m13.5 6.5 4 4" />
                }
                @case ('mic') {
                    <rect x="9" y="3" width="6" height="11" rx="3" />
                    <path d="M5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7" />
                }
                @case ('stop') {
                    <rect x="6" y="6" width="12" height="12" rx="2.5" />
                }
                @case ('restore') {
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <path d="M3 3v5h5" />
                }
            }
        </svg>
    `,
})
export class IconComponent {
    readonly name = input.required<IconName>();
}
