import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  PendingTasks,
  afterNextRender,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { CliResult, CompletionCandidate, CompletionResult } from '@netops/sim-engine';
import { MAX_COMMAND_LENGTH } from '@netops/sim-engine/cli/limits';

interface TermLine {
  readonly kind: 'cmd' | 'out' | 'err';
  readonly text: string;
}

export type CommandRunner = (device: string, line: string) => Promise<CliResult | null>;
export type CommandCompleter = (device: string, line: string) => Promise<CompletionResult>;

export interface CommandRan {
  readonly device: string;
  readonly line: string;
  readonly ok: boolean;
}

const MAX_LINES_PER_CONSOLE = 500;
const MAX_HISTORY = 50;
const MAX_SUGGESTIONS = 12;
let nextId = 0;

/** The word being typed: everything after the last space. */
function partialWord(line: string): string {
  return /\s$/.test(line) ? '' : (line.split(/\s+/).at(-1) ?? '');
}

function insertable(candidate: CompletionCandidate): boolean {
  return candidate.kind === 'keyword' || candidate.kind === 'value';
}

/**
 * Device consoles with history and command completion: Tab completes, a suggestion list shows
 * the next words with their full syntax, and grey ghost text previews the best match.
 * Follows the ARIA combobox pattern; Tab only completes when there is something to complete,
 * so keyboard users can always tab out.
 */
@Component({
  selector: 'app-console-view',
  templateUrl: './console-view.html',
  styleUrl: './console-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsoleView {
  private readonly injector = inject(Injector);
  private readonly pendingTasks = inject(PendingTasks);

  readonly consoles = input.required<readonly string[]>();
  /** The device whose console is shown. */
  readonly device = model.required<string>();
  readonly prompt = input.required<string>();
  readonly busy = input(false);
  readonly execute = input.required<CommandRunner>();
  readonly complete = input.required<CommandCompleter>();
  /** Fired after each command finishes (not for `clear` or empty lines). */
  readonly ran = output<CommandRan>();

  private readonly screen = viewChild<ElementRef<HTMLElement>>('screen');
  private readonly commandInput = viewChild<ElementRef<HTMLInputElement>>('commandInput');

  /** Id of the command input (one console per page, so the default is stable). */
  readonly inputId = input('lab-command');
  private readonly uid = nextId++;
  protected readonly ids = {
    list: `console-suggestions-${this.uid}`,
    hint: `console-hint-${this.uid}`,
  };
  protected readonly maxLength = MAX_COMMAND_LENGTH;
  protected readonly command = signal('');
  private readonly logs = signal<ReadonlyMap<string, readonly TermLine[]>>(new Map());
  protected readonly lines = computed(() => this.logs().get(this.device()) ?? []);

  private history: string[] = [];
  private historyIndex = 0;

  protected readonly completion = signal<CompletionResult | null>(null);
  /** Index into `options()` of the highlighted suggestion, or -1. */
  protected readonly active = signal(-1);
  /** Escape hides the list until the line changes. */
  private readonly dismissed = signal(false);
  private requestSeq = 0;

  protected readonly options = computed(() =>
    (this.completion()?.candidates ?? []).slice(0, MAX_SUGGESTIONS),
  );
  protected readonly open = computed(
    () => !this.dismissed() && this.command().trim() !== '' && this.options().length > 0,
  );
  protected readonly ghost = computed(() => {
    const partial = partialWord(this.command());
    if (partial === '') return '';
    const best = this.options().find(
      (c) => insertable(c) && c.text.toLowerCase().startsWith(partial.toLowerCase()),
    );
    return best ? best.text.slice(partial.length) : '';
  });
  protected readonly activeId = computed(() =>
    this.open() && this.active() >= 0 ? `${this.ids.list}-${this.active()}` : null,
  );
  protected readonly announcement = computed(() => {
    if (!this.open()) return '';
    const count = this.options().filter(insertable).length;
    return count === 0
      ? `Next: ${this.options()[0]?.usage ?? ''}`
      : `${count} suggestion${count === 1 ? '' : 's'}. Tab to complete.`;
  });

  /** Puts a command in the prompt (e.g. from a guided task) and focuses it. */
  fill(line: string): void {
    this.command.set(line);
    this.dismissed.set(true);
    this.focus();
  }

  focus(): void {
    afterNextRender(() => this.commandInput()?.nativeElement.focus(), { injector: this.injector });
  }

  /** Clears every console's output, e.g. when the lab is reset. */
  clearAll(): void {
    this.logs.set(new Map());
  }

  protected select(id: string): void {
    this.device.set(id);
    this.completion.set(null);
    this.focus();
  }

  protected onInput(event: Event): void {
    this.setLine((event.target as HTMLInputElement).value);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const options = this.options();
    switch (event.key) {
      case 'Tab': {
        if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
        const common = this.completion()?.common ?? '';
        if (common !== '' && !this.dismissed()) {
          event.preventDefault();
          this.setLine(this.command() + common);
        } else if (this.open() && options.some(insertable)) {
          event.preventDefault();
          this.move(1);
        }
        return;
      }
      case 'ArrowDown':
        event.preventDefault();
        if (this.open() && options.some(insertable)) this.move(1);
        else this.browseHistory(1);
        return;
      case 'ArrowUp':
        event.preventDefault();
        if (this.open() && this.active() >= 0) this.move(-1);
        else this.browseHistory(-1);
        return;
      case 'Escape':
        if (this.open()) {
          event.preventDefault();
          this.dismissed.set(true);
          this.active.set(-1);
        }
        return;
      case 'Enter': {
        const chosen = this.open() ? options[this.active()] : undefined;
        if (chosen && insertable(chosen)) {
          event.preventDefault();
          this.accept(chosen);
        }
        return;
      }
    }
  }

  protected choose(index: number): void {
    const chosen = this.options()[index];
    if (chosen && insertable(chosen)) this.accept(chosen);
    this.focus();
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.busy()) return;
    const line = this.command().trim();
    const device = this.device();
    const prompt = this.prompt();
    this.command.set('');
    this.completion.set(null);
    this.active.set(-1);
    if (line === '') {
      this.append(device, [{ kind: 'cmd', text: prompt }]);
      return;
    }
    this.history = [...this.history.filter((h) => h !== line), line].slice(-MAX_HISTORY);
    this.historyIndex = this.history.length;
    if (line === 'clear') {
      this.logs.update((logs) => new Map(logs).set(device, []));
      return;
    }
    this.append(device, [{ kind: 'cmd', text: `${prompt} ${line}` }]);
    void this.execute()(device, line).then((result) => {
      if (!result) return;
      this.append(
        device,
        result.output.map((text): TermLine => ({ kind: result.ok ? 'out' : 'err', text })),
      );
      this.ran.emit({ device, line, ok: result.ok });
    });
  }

  private accept(candidate: CompletionCandidate): void {
    const line = this.command();
    const partial = partialWord(line);
    this.setLine(`${line.slice(0, line.length - partial.length)}${candidate.text} `);
  }

  private move(delta: number): void {
    const options = this.options();
    const selectable = options.map((c, i) => (insertable(c) ? i : -1)).filter((i) => i >= 0);
    if (selectable.length === 0) return;
    const next = selectable.indexOf(this.active()) + delta;
    // Moving up from the first suggestion goes back to the typed line.
    this.active.set(next < 0 ? -1 : (selectable[next % selectable.length] ?? -1));
  }

  private browseHistory(delta: number): void {
    if (this.history.length === 0) return;
    this.historyIndex = Math.min(this.history.length, Math.max(0, this.historyIndex + delta));
    this.command.set(this.history[this.historyIndex] ?? '');
    this.completion.set(null);
  }

  private setLine(line: string): void {
    this.command.set(line);
    this.dismissed.set(false);
    this.active.set(-1);
    this.requestCompletion(line);
  }

  private requestCompletion(line: string): void {
    const seq = ++this.requestSeq;
    if (line.trim() === '') {
      this.completion.set(null);
      return;
    }
    const device = this.device();
    // Tracked so rendering and tests wait for the suggestions.
    const done = this.pendingTasks.add();
    this.complete()(device, line)
      .then((result) => {
        if (seq === this.requestSeq) this.completion.set(result);
      })
      .catch((error: unknown) => {
        // Completion is a convenience: a failure only hides the suggestions.
        console.error('[Console] Completion failed', error);
        if (seq === this.requestSeq) this.completion.set(null);
      })
      .finally(done);
  }

  private append(device: string, lines: readonly TermLine[]): void {
    if (lines.length === 0) return;
    this.logs.update((logs) => {
      const next = [...(logs.get(device) ?? []), ...lines].slice(-MAX_LINES_PER_CONSOLE);
      return new Map(logs).set(device, next);
    });
    afterNextRender(
      () => {
        const el = this.screen()?.nativeElement;
        if (el) el.scrollTop = el.scrollHeight;
      },
      { injector: this.injector },
    );
  }
}
