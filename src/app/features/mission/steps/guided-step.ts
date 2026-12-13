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
import type { CliResult, CompletionResult, NetworkSnapshot } from '@netops/sim-engine';
import { LabUpdate } from '../../../lab/lab-protocol';
import { LAB_SESSION_FACTORY } from '../../../lab/lab-session';
import { GuidedStep, GuidedTask } from '../../../learning/mission.model';
import { RichText } from '../../../shared/ui/rich-text';
import { CommandCompleter, CommandRan, CommandRunner, ConsoleView } from '../lab/console-view';
import { TopologyView } from '../lab/topology-view';
import { completesTask, taskNudge } from './guided-step.match';
import { NO_EFFORT, StepResult } from './step-result';

/**
 * "Try it": a live network with a coach. Each task says why, shows the exact command (one click
 * puts it in the console), and explains the output once the student has run it.
 */
@Component({
  selector: 'app-guided-step',
  imports: [RichText, TopologyView, ConsoleView],
  templateUrl: './guided-step.html',
  styleUrl: './guided-step.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuidedStepView implements OnInit {
  private readonly pendingTasks = inject(PendingTasks);
  private readonly session = inject(LAB_SESSION_FACTORY)();
  private readonly console = viewChild(ConsoleView);

  readonly step = input.required<GuidedStep>();
  readonly done = output<StepResult>();

  protected readonly snapshot = signal<NetworkSnapshot | null>(null);
  protected readonly activeLinks = signal<readonly string[]>([]);
  protected readonly pulse = signal(0);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly selected = signal<string | null>(null);
  /** Number of tasks completed, in order. */
  protected readonly completed = signal(0);
  /** Why the last command did not complete the current task, when it looked like it should. */
  protected readonly nudge = signal<string | null>(null);

  protected readonly device = computed(() => this.selected() ?? this.step().consoles[0] ?? '');
  protected readonly prompt = computed(() => {
    const id = this.device();
    return this.snapshot()?.devices.find((d) => d.id === id)?.prompt ?? `${id}$`;
  });
  protected readonly current = computed<GuidedTask | undefined>(
    () => this.step().tasks[this.completed()],
  );
  protected readonly finished = computed(() => this.completed() >= this.step().tasks.length);

  protected readonly completeLine: CommandCompleter = (device, line): Promise<CompletionResult> =>
    this.session.request({ type: 'complete', device, line });
  protected readonly execute: CommandRunner = async (device, line) => {
    let result: CliResult | null = null;
    await this.task(async () => {
      const response = await this.session.request({ type: 'command', device, line });
      this.apply(response);
      result = response.result;
    });
    return result;
  };

  constructor() {
    inject(DestroyRef).onDestroy(() => this.session.dispose());
  }

  ngOnInit(): void {
    void this.task(async () =>
      this.apply(await this.session.request({ type: 'start', lab: this.step() })),
    );
  }

  protected select(id: string): void {
    if (!this.step().consoles.includes(id)) return;
    this.selected.set(id);
    this.console()?.focus();
  }

  /** Puts the current task's command in the right console. */
  protected fill(task: GuidedTask): void {
    this.select(task.device);
    this.console()?.fill(task.command);
  }

  protected onRan(ran: CommandRan): void {
    const task = this.current();
    if (!task) return;
    if (completesTask(task, ran.device, ran.line)) {
      this.completed.update((n) => n + 1);
      this.nudge.set(null);
    } else {
      this.nudge.set(taskNudge(task, ran.device, ran.line));
    }
  }

  protected finish(): void {
    if (this.finished()) this.done.emit({ ...NO_EFFORT });
  }

  private apply(update: LabUpdate): void {
    this.snapshot.set(update.snapshot);
    this.activeLinks.set(update.activeLinks);
    this.pulse.update((n) => n + 1);
  }

  private async task(work: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    // PendingTasks.run() returns void, so track the task by hand and await the work itself:
    // the caller needs its result, and its errors must reach the catch below.
    const done = this.pendingTasks.add();
    try {
      await work();
    } catch (error) {
      console.error('[GuidedStep] Simulation request failed', error);
      this.error.set(error instanceof Error ? error.message : 'The simulation stopped responding.');
    } finally {
      this.busy.set(false);
      done();
    }
  }
}
