import { Component, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { IconComponent } from './icon.component';

/**
 * Shared frame for every game screen: a "‹ Back · kind" bar, then a sheet that opens with
 * the game's cover, name, tagline and a status pill. The game's own content goes inside the sheet.
 */
@Component({
    selector: 'app-game-frame',
    imports: [NgOptimizedImage, RouterLink, IconComponent],
    host: { style: 'display: contents' },
    styles: `
        .game-head {
            display: flex;
            align-items: center;
            gap: 16px;
            padding: 4px 2px 8px;
        }
        .cover {
            position: relative;
            width: 76px;
            height: 100px;
            flex: 0 0 auto;
            overflow: hidden;
            border-radius: 18px;
            border: 1px solid rgb(227 184 98 / 0.55);
            box-shadow: 0 0 0 4px var(--sheet), 0 0 0 5px rgb(227 184 98 / 0.2), 0 16px 26px -12px rgb(0 0 0 / 0.9);
        }
        .cover img { object-fit: cover; }
        .head-text {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            gap: 2px;
            min-width: 0;
        }
        h1 {
            font-family: var(--font-display);
            font-size: 2.1rem;
            font-weight: 600;
            letter-spacing: -0.01em;
            line-height: 1.1;
            overflow-wrap: anywhere;
        }
        .tagline { color: var(--muted); font-size: 0.95rem; font-weight: 300; }
        .badge { margin-top: 8px; }
        .game-sheet { display: flex; flex-direction: column; gap: 16px; }
        /* Short iPhones (SE, mini): smaller cover so the game itself starts higher up. */
        @media (max-height: 740px) {
            .game-head { gap: 12px; padding-bottom: 2px; }
            .cover { width: 58px; height: 76px; border-radius: 14px; }
            h1 { font-size: 1.7rem; }
            .badge { margin-top: 4px; }
        }
    `,
    template: `
        <header class="nav-header">
            <a class="back-link" routerLink="/home"><app-icon name="back" /> Back</a>
            <p class="nav-title">{{ kind() }}</p>
            <a class="icon-btn ghost-btn" [routerLink]="['/player-select', gameId()]" aria-label="Edit players">
                <app-icon name="users" />
            </a>
        </header>

        <div class="sheet game-sheet">
            <div class="game-head">
                <span class="cover"><img [ngSrc]="'images/covers/' + gameId() + '.svg'" fill priority alt="" /></span>
                <div class="head-text">
                    <h1>{{ name() }}</h1>
                    <p class="tagline">{{ tagline() }}</p>
                    <span class="badge" aria-live="polite">{{ status() }}</span>
                </div>
            </div>
            <ng-content />
        </div>
    `,
})
export class GameFrameComponent {
    /** Route id; also names the cover in images/covers. */
    readonly gameId = input.required<string>();
    readonly name = input.required<string>();
    readonly tagline = input.required<string>();
    readonly status = input.required<string>();
    readonly kind = input('Party game');
}
