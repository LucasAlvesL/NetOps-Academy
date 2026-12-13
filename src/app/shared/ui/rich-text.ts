import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { GLOSSARY_BY_TERM, GLOSSARY_LINK, glossaryKey } from '../../content/glossary';
import { GlossaryEntry } from '../../learning/mission.model';

export interface Segment {
  readonly kind: 'text' | 'code' | 'bold' | 'term';
  readonly text: string;
  /** For `term` segments: the glossary key the link points to. */
  readonly term?: string;
}

/** Splits plain (non-code) text into text, **bold** and [[glossary link]] segments. */
function parseProse(part: string): Segment[] {
  const segments: Segment[] = [];
  let last = 0;
  for (const match of part.matchAll(GLOSSARY_LINK)) {
    segments.push(...parseBold(part.slice(last, match.index)));
    const shown = match[1] ?? '';
    segments.push({ kind: 'term', text: shown, term: glossaryKey(match[2] ?? shown) });
    last = match.index + match[0].length;
  }
  segments.push(...parseBold(part.slice(last)));
  return segments;
}

function parseBold(part: string): Segment[] {
  return part.split('**').map((t, i) => ({ kind: i % 2 === 1 ? 'bold' : 'text', text: t }));
}

/**
 * Splits lesson text: `backticks` mark code, **double asterisks** mark key terms and
 * [[term]] or [[shown text|term]] link to the glossary (none of these apply inside code).
 */
export function parseRichText(text: string): Segment[] {
  return text
    .split('`')
    .flatMap((part, index): Segment[] =>
      index % 2 === 1 ? [{ kind: 'code', text: part }] : parseProse(part),
    )
    .filter((segment) => segment.text !== '');
}

let nextId = 0;

/**
 * Renders lesson text where `backticks` mark commands, as <code>, **key terms** as <strong>, and
 * glossary links as buttons that open a short definition. Text is always bound as text, never as
 * HTML, so content can never inject markup.
 */
@Component({
  selector: 'app-rich-text',
  template: `@for (segment of segments(); track $index) {
    @switch (segment.kind) {
      @case ('code') {
        <code>{{ segment.text }}</code>
      }
      @case ('bold') {
        <strong>{{ segment.text }}</strong>
      }
      @case ('term') {
        @let entry = plain() ? undefined : definition(segment.term);
        @if (entry) {
          <button
            type="button"
            class="term"
            [attr.popovertarget]="id + '-' + $index"
            [style.anchor-name]="'--' + id + '-' + $index"
          >
            <ng-container>{{ segment.text }}</ng-container>
          </button>
          <span
            class="definition"
            popover
            role="note"
            [id]="id + '-' + $index"
            [style.position-anchor]="'--' + id + '-' + $index"
          >
            <strong class="definition-term">{{ entry.term }}</strong>
            <span class="definition-short">{{ entry.short }}</span>
            @if (entry.analogy) {
              <span class="definition-analogy">{{ entry.analogy }}</span>
            }
          </span>
        } @else {
          <ng-container>{{ segment.text }}</ng-container>
        }
      }
      @default {
        <ng-container>{{ segment.text }}</ng-container>
      }
    }
  }`,
  styles: `
    code {
      padding: 0.05rem 0.35rem;
      border-radius: var(--radius-sm);
      background: var(--color-surface-2);
      color: var(--color-accent);
      font-size: 0.92em;
      white-space: nowrap;
    }

    .term {
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      text-decoration: underline dotted var(--color-link);
      text-decoration-thickness: 2px;
      text-underline-offset: 0.2em;
      cursor: help;
    }

    .term:hover {
      color: var(--color-link);
    }

    .term:focus-visible {
      outline: 2px solid var(--color-link);
      outline-offset: 2px;
      border-radius: 2px;
    }

    .definition {
      max-width: min(22rem, calc(100vw - 2rem));
      margin: 0.4rem 0;
      padding: 0.75rem 0.9rem;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
      background: var(--color-surface);
      color: var(--color-text);
      box-shadow: 0 8px 24px rgb(0 0 0 / 0.14);
      font-size: 0.92rem;
      line-height: 1.45;
      text-align: left;
      position-area: block-end span-inline-end;
      position-try-fallbacks: flip-block, flip-inline;
    }

    .definition:popover-open {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .definition-term {
      text-transform: capitalize;
    }

    .definition-analogy {
      color: var(--color-text-muted);
      font-style: italic;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RichText {
  readonly text = input.required<string>();
  /** Show glossary links as plain text: for text inside a <label> or other control. */
  readonly plain = input(false, { transform: booleanAttribute });

  protected readonly id = `gl${nextId++}`;
  protected readonly segments = computed(() => parseRichText(this.text()));

  protected definition(term: string | undefined): GlossaryEntry | undefined {
    return term === undefined ? undefined : GLOSSARY_BY_TERM.get(term);
  }
}
