import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import type { ScenarioRecording } from '@netops/sim-engine/replay/recorder';
import { ScenarioWidget } from '../../../learning/mission.model';
import { layoutTopology } from '../../../lab/topology-layout';
import { RichText } from '../../../shared/ui/rich-text';
import { TopologyView, cropBox } from '../lab/topology-view';
import {
  PROTOCOL_LABELS,
  ReplayMoment,
  SCENARIO_RECORDER,
  TABLE_LABELS,
  buildMoments,
  tablesAt,
} from './scenario-player';

/** Milliseconds per animation step at 1× speed. */
export const STEP_MS = 1400;
export const SPEEDS: readonly number[] = [0.5, 1, 2];

/**
 * Motion: replays a recorded scenario as packets gliding along the cables, with captions, the
 * command's terminal output and the device tables filling in as frames land.
 */
@Component({
  selector: 'app-scenario-widget',
  imports: [TopologyView, RichText],
  templateUrl: './scenario-widget.html',
  styleUrl: './scenario-widget.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScenarioWidgetView implements OnInit {
  readonly widget = input.required<ScenarioWidget>();
  readonly ready = output<void>();

  private readonly record = inject(SCENARIO_RECORDER);
  private timer: ReturnType<typeof setTimeout> | null = null;
  private announcedReady = false;

  protected readonly recording = signal<ScenarioRecording | null>(null);
  protected readonly error = signal<string | null>(null);
  /** -1 is the starting state, before the first beat. */
  protected readonly index = signal(-1);
  protected readonly playing = signal(false);
  protected readonly speed = signal(1);
  protected readonly speeds = SPEEDS;
  protected readonly reducedMotion = prefersReducedMotion();

  protected readonly moments = computed<readonly ReplayMoment[]>(() => {
    const rec = this.recording();
    return rec ? buildMoments(rec) : [];
  });
  protected readonly last = computed(() => this.moments().length - 1);
  protected readonly moment = computed(() => this.moments()[this.index()] ?? null);
  protected readonly frame = computed(() => this.moment()?.frame ?? null);
  protected readonly beatIndex = computed(() => this.moment()?.beat ?? -1);
  protected readonly beat = computed(() => {
    const i = this.beatIndex();
    return i < 0 ? null : (this.widget().beats[i] ?? null);
  });
  protected readonly beatResult = computed(() => {
    const i = this.beatIndex();
    return i < 0 ? null : (this.recording()?.beats[i] ?? null);
  });
  protected readonly frameInBeat = computed(() => {
    const frame = this.frame();
    const result = this.beatResult();
    if (!frame || !result) return null;
    return { n: result.frames.indexOf(frame) + 1, of: result.frames.length };
  });

  protected readonly tables = computed(() => {
    const rec = this.recording();
    return rec ? tablesAt(rec, this.moments(), this.index()) : [];
  });
  protected readonly positions = computed(() => {
    const rec = this.recording();
    return rec ? layoutTopology(rec.network) : new Map<string, { x: number; y: number }>();
  });
  /** Must match the topology view's cropped viewBox, or packets drift off the cables. */
  protected readonly viewBox = computed(() => cropBox([...this.positions().values()]));
  protected readonly packet = computed(() => {
    const frame = this.frame();
    if (!frame) return null;
    const from = this.positions().get(frame.from);
    const to = this.positions().get(frame.to);
    if (!from || !to) return null;
    return { key: this.index(), frame, from, to };
  });
  protected readonly legend = computed(() => {
    const seen = new Set(this.moments().flatMap((m) => (m.frame ? [m.frame.protocol] : [])));
    return [...seen].map((p) => ({ protocol: p, label: PROTOCOL_LABELS[p] }));
  });
  protected readonly stepMs = computed(() => Math.round(STEP_MS / this.speed()));
  protected readonly glideMs = computed(() => Math.round(this.stepMs() * 0.7));
  protected readonly protocolLabels = PROTOCOL_LABELS;
  protected readonly tableLabels = TABLE_LABELS;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopTimer());
  }

  ngOnInit(): void {
    const w = this.widget();
    this.record(
      w.scenario,
      w.beats.map((b) => ({ device: b.device, command: b.command })),
      w.watch ?? [],
    )
      .then((rec) => this.recording.set(rec))
      .catch((error: unknown) => {
        console.error('[ScenarioWidget] Could not record the scenario', error);
        this.error.set('This animation could not be prepared.');
      });
  }

  protected toggle(): void {
    if (this.playing()) {
      this.pause();
      return;
    }
    if (this.index() >= this.last()) this.index.set(-1);
    this.playing.set(true);
    this.tick();
  }

  protected pause(): void {
    this.playing.set(false);
    this.stopTimer();
  }

  protected step(delta: number): void {
    this.pause();
    this.go(this.index() + delta);
  }

  protected restart(): void {
    this.pause();
    this.index.set(-1);
  }

  protected setSpeed(speed: number): void {
    this.speed.set(speed);
    if (this.playing()) {
      this.stopTimer();
      this.timer = setTimeout(() => this.tick(), this.stepMs());
    }
  }

  private tick(): void {
    this.go(this.index() + 1);
    if (this.index() >= this.last()) {
      this.playing.set(false);
      this.timer = null;
      return;
    }
    this.timer = setTimeout(() => this.tick(), this.stepMs());
  }

  private go(index: number): void {
    const next = Math.max(-1, Math.min(this.last(), index));
    this.index.set(next);
    if (next === this.last() && next >= 0 && !this.announcedReady) {
      this.announcedReady = true;
      this.ready.emit();
    }
  }

  private stopTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
}

function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
