import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';

export type ThemeChoice = 'light' | 'dark' | 'system';

/** localStorage key; index.html reads it before the app boots so the first paint has the right theme. */
export const THEME_KEY = 'netops-theme';

/** Page background per theme, for the browser UI colour (keep in step with --color-bg). */
const THEME_COLOR = { light: '#f6f7f9', dark: '#0f1115' } as const;

/**
 * Light, dark or follow the system. An explicit choice is stored in this browser and set as
 * `data-theme` on <html>; "system" removes both, so the CSS media query decides.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  private readonly media = this.doc.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media?.matches ?? false);

  readonly choice = signal<ThemeChoice>(readChoice(this.doc));
  readonly dark = computed(
    () => this.choice() === 'dark' || (this.choice() === 'system' && this.systemDark()),
  );

  constructor() {
    this.media?.addEventListener('change', (event) => this.systemDark.set(event.matches));
    effect(() => {
      const choice = this.choice();
      const root = this.doc.documentElement;
      if (choice === 'system') delete root.dataset['theme'];
      else root.dataset['theme'] = choice;
      this.doc
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', THEME_COLOR[this.dark() ? 'dark' : 'light']);
      writeChoice(this.doc, choice);
    });
  }

  set(choice: ThemeChoice): void {
    this.choice.set(choice);
  }

  /** The top-bar switch: flips what is on screen now, as an explicit choice. */
  toggle(): void {
    this.choice.set(this.dark() ? 'light' : 'dark');
  }
}

function readChoice(doc: Document): ThemeChoice {
  try {
    const stored = doc.defaultView?.localStorage.getItem(THEME_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch {
    return 'system'; // storage blocked (privacy mode): fall back to the system setting
  }
}

function writeChoice(doc: Document, choice: ThemeChoice): void {
  try {
    const storage = doc.defaultView?.localStorage;
    if (choice === 'system') storage?.removeItem(THEME_KEY);
    else storage?.setItem(THEME_KEY, choice);
  } catch {
    // Storage blocked: the choice still applies for this visit.
  }
}
