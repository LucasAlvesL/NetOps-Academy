import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  PendingTasks,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type {
  CliResult,
  CompletionResult,
  GradeReport,
  InspectedFrame,
  NetworkSnapshot,
} from '@netops/sim-engine';
import { CaptureEntry, LabUpdate } from '../../../lab/lab-protocol';
import { LAB_SESSION_FACTORY } from '../../../lab/lab-session';
import { LabStep } from '../../../learning/mission.model';
import { canReveal } from '../../../learning/scoring';
import { RichText } from '../../../shared/ui/rich-text';
import { CommandCompleter, CommandRunner, ConsoleView } from '../lab/console-view';
import { PacketInspector } from '../lab/packet-inspector';
import { TopologyView } from '../lab/topology-view';
import { HintLadder } from '../ui/hint-ladder';
import { StepResult } from './step-result';

type Panel = 'console' | 'packets';

/** Frames kept in the inspector; older ones scroll away, like a capture ring buffer. */
export const MAX_CAPTURED_FRAMES = 2000;

/**
 * Hands-on lab on the simulated network. The simulation runs in a Web Worker; this component
 * shows the live topology, device consoles and a packet capture. "Run checks" grades the network's
 * resulting state, and a failed run counts as an attempt.
 */
@Component({
  selector: 'app-lab-step',
  imports: [HintLadder, RichText, TopologyView, PacketInspector, ConsoleView],
  templateUrl: './lab-step.html',
  styleUrl: './lab-step.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabStepView implements OnInit {
  private readonly pendingTasks = inject(PendingTasks);
  private readonly session = inject(LAB_SESSION_FACTORY)();

  readonly step = input.required<LabStep>();
  readonly done = output<StepResult>();
  /** `step`: inside a mission. `workspace`: the labs catalog split view (brief | tools). */
  readonly layout = input<'step' | 'workspace'>('step');
  /** Every run of the checks, for progress tracking. `elapsedMs` counts from the lab's start. */
  readonly graded = output<{
    readonly passed: boolean;
    readonly hintsUsed: number;
    readonly revealed: boolean;
    readonly elapsedMs: number;
  }>();
  private readonly startedAt = Date.now();

  private readonly console = viewChild(ConsoleView);

  protected readonly snapshot = signal<NetworkSnapshot | null>(null);
  protected readonly frames = signal<readonly CaptureEntry[]>([]);
  protected readonly activeLinks = signal<readonly string[]>([]);
  protected readonly pulse = signal(0);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly panel = signal<Panel>('console');

  protected readonly selected = signal<string | null>(null);
  protected readonly report = signal<GradeReport | null>(null);
  /** Objectives as they stand right now, graded on a copy after every change; never an attempt. */
  protected readonly live = signal<GradeReport | null>(null);
  protected readonly liveMet = computed(
    () => this.live()?.results.filter((r) => r.passed).length ?? 0,
  );
  protected readonly hintsShown = signal(0);
  protected readonly wrongAttempts = signal(0);
  protected readonly revealed = signal(false);

  protected readonly passed = computed(() => this.report()?.passed === true);
  protected readonly failedCount = computed(
    () => this.report()?.results.filter((r) => !r.passed).length ?? 0,
  );
  protected readonly device = computed(() => this.selected() ?? this.step().consoles[0] ?? '');
  protected readonly prompt = computed(() => {
    const id = this.device();
    const device = this.snapshot()?.devices.find((d) => d.id === id);
    if (!device) return `${id}$`;
    return device.prompt;
  });
  protected readonly revealAllowed = computed(() =>
    canReveal({
      hintsShown: this.hintsShown(),
      wrongAttempts: this.wrongAttempts(),
      revealed: false,
    }),
  );
  protected readonly inspectFrame = (seq: number): Promise<InspectedFrame | null> =>
    this.session.request({ type: 'inspect', seq });
  protected readonly completeLine: CommandCompleter = (device, line): Promise<CompletionResult> =>
    this.session.request({ type: 'complete', device, line });
  /** Runs one command for the console; null if the simulation failed (the error is shown). */
  protected readonly execute: CommandRunner = async (device, line) => {
    let result: CliResult | null = null;
    await this.task(async () => {
      const response = await this.session.request({ type: 'command', device, line });
      this.apply(response);
      result = response.result;
      // A failed submission describes the old network; the live marks take over from here.
      if (this.report()?.passed === false) this.report.set(null);
    });
    this.refreshLive();
    return result;
  };

  constructor() {
    inject(DestroyRef).onDestroy(() => this.session.dispose());
  }

  ngOnInit(): void {
    void this.task(async () =>
      this.apply(await this.session.request({ type: 'start', lab: this.step() })),
    ).then(() => this.refreshLive());
  }

  protected select(id: string): void {
    if (!this.step().consoles.includes(id)) return;
    this.selected.set(id);
    this.panel.set('console');
    this.console()?.focus();
  }

  protected runChecks(): void {
    void this.task(async () => {
      const response = await this.session.request({ type: 'grade' });
      this.apply(response);
      this.report.set(response.report);
      if (!response.report.passed) this.wrongAttempts.update((n) => n + 1);
      this.graded.emit({
        passed: response.report.passed,
        hintsUsed: this.hintsShown(),
        revealed: this.revealed(),
        elapsedMs: Date.now() - this.startedAt,
      });
    });
  }

  /** Rebuilds the lab from its starting state. Effort counters are kept. */
  protected reset(): void {
    void this.task(async () => {
      const update = await this.session.request({ type: 'start', lab: this.step() });
      this.frames.set([]);
      this.console()?.clearAll();
      this.report.set(null);
      this.apply(update);
      this.console()?.focus();
    }).then(() => this.refreshLive());
  }

  protected reveal(): void {
    if (this.revealAllowed()) this.revealed.set(true);
  }

  protected finish(): void {
    this.done.emit({
      hintsShown: this.hintsShown(),
      wrongAttempts: this.wrongAttempts(),
      revealed: this.revealed(),
    });
  }

  /** Advisory only: if the preview fails, "Submit" still grades for real. */
  private refreshLive(): void {
    this.session.request({ type: 'preview' }).then(
      (report) => this.live.set(report),
      () => this.live.set(null),
    );
  }

  private apply(update: LabUpdate): void {
    this.snapshot.set(update.snapshot);
    if (update.frames.length > 0) {
      this.frames.update((frames) => [...frames, ...update.frames].slice(-MAX_CAPTURED_FRAMES));
    }
    this.activeLinks.set(update.activeLinks);
    this.pulse.update((n) => n + 1);
  }

  /** Runs one simulation request at a time; Angular waits for it in tests and rendering. */
  private async task(work: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    // PendingTasks.run() returns void, so track the task by hand and await the work itself:
    // the caller needs its result, and its errors must reach the catch below.
    const done = this.pendingTasks.add();
    try {
      await work();
    } catch (error) {
      console.error('[LabStep] Simulation request failed', error);
      this.error.set(error instanceof Error ? error.message : 'The simulation stopped responding.');
    } finally {
      this.busy.set(false);
      done();
    }
  }
}
