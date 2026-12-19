import { PercentPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { isMissionUnlocked, missionsForWorld } from '../../content/catalog';
import { MASTERY_THRESHOLD } from '../../content/worlds';
import { ProgressStore, WorldStatus } from '../../core/progress/progress.store';
import { LearningStore } from '../../learning/learning.store';
import { Mission } from '../../learning/mission.model';
import { Icon } from '../../shared/ui/icon';
import { XpBar } from '../../shared/ui/xp-bar';

export type WorldState = 'mastered' | 'current' | 'open' | 'locked';

export interface WorldRow extends WorldStatus {
  readonly state: WorldState;
  readonly missionsDone: number;
  readonly missionsTotal: number;
}

/** What the "Next up" card sends the student to: a mission, the mastery check, or the briefing. */
export type NextStep =
  | { readonly kind: 'mission'; readonly mission: Mission; readonly number: number }
  | { readonly kind: 'mastery' }
  | { readonly kind: 'briefing' };

/** How far each hop's S-curve swings (px); the road peaks about 0.3 × this off the line. */
const WAVE = 56;

/** Cards per row for a list this wide (px): 4 on desktop down to 1 on phones. */
export function columnsFor(width: number): number {
  return width >= 940 ? 4 : width >= 700 ? 3 : width >= 440 ? 2 : 1;
}

/** Board-game order: left to right, then right to left on the next row, and so on. */
export function snakeCell(index: number, cols: number): { row: number; col: number } {
  const row = Math.floor(index / cols);
  const step = index % cols;
  return { row, col: row % 2 === 0 ? step : cols - 1 - step };
}

/**
 * SVG path through the node centres, one smooth winding road. Along a row each hop is an
 * S-curve (up, then down), and every curve leaves a node at the angle the last one arrived,
 * so there are no corners. At a row's end it loops out `reach` past the last card (right on
 * even rows, left on odd) and comes back in at that same angle for the next row.
 */
export function snakePath(
  points: readonly { x: number; y: number }[],
  cols: number,
  reach: number,
  wave = 0,
): string {
  const [first, ...rest] = points;
  if (!first) return '';
  const at = (x: number, y: number): string => `${Math.round(x)} ${Math.round(y)}`;
  // Rows wave up and down; a single column wiggles sideways.
  const w = cols > 1 ? { x: 0, y: -wave } : { x: wave, y: 0 };
  let d = `M${at(first.x, first.y)}`;
  let prev = first;
  let pitch = 0; // signed distance between nodes in the row just drawn
  rest.forEach((p, i) => {
    if (cols > 1 && (i + 1) % cols === 0) {
      const side = Math.floor(i / cols) % 2 === 0 ? 1 : -1;
      const t = reach / (Math.abs(pitch) / 2 || 1); // stretch the row's tangent out to `reach`
      d += ` C${at(prev.x + side * reach, prev.y - wave * t)} ${at(p.x + side * reach, p.y + wave * t)} ${at(p.x, p.y)}`;
    } else {
      const vx = (p.x - prev.x) / 2;
      const vy = (p.y - prev.y) / 2;
      d += ` C${at(prev.x + vx + w.x, prev.y + vy + w.y)} ${at(p.x - vx - w.x, p.y - vy - w.y)} ${at(p.x, p.y)}`;
      pitch = p.x - prev.x;
    }
    prev = p;
  });
  return d;
}

@Component({
  selector: 'app-world-map',
  imports: [RouterLink, PercentPipe, XpBar, Icon],
  templateUrl: './world-map.html',
  styleUrl: './world-map.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorldMap {
  protected readonly store = inject(ProgressStore);
  protected readonly learning = inject(LearningStore);
  protected readonly threshold = MASTERY_THRESHOLD;
  private readonly destroyRef = inject(DestroyRef);
  private readonly track = viewChild<ElementRef<HTMLElement>>('track');
  /** Cards per row of the winding path; follows the list's width. */
  protected readonly cols = signal(4);
  /** The drawn path: the whole trail, and the stretch already travelled. */
  protected readonly line = signal<{
    all: string;
    done: string;
    width: number;
    height: number;
  } | null>(null);

  constructor() {
    // Redraw whenever the cards move: a new column count, or worlds changing state.
    afterRenderEffect(() => {
      this.cols();
      this.rows();
      this.draw();
    });
    afterNextRender(() => {
      const track = this.track()?.nativeElement;
      if (!track || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => {
        this.cols.set(columnsFor(track.clientWidth));
        this.draw();
      });
      observer.observe(track);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected cellOf(index: number): { row: number; col: number } {
    return snakeCell(index, this.cols());
  }

  private draw(): void {
    const track = this.track()?.nativeElement;
    const container = track?.parentElement;
    if (!track || !container) return;
    const nodes = [...track.querySelectorAll<HTMLElement>(':scope > .world > .node')];
    const points = nodes.map((node) => {
      const li = node.parentElement as HTMLElement;
      return { x: li.offsetLeft + li.offsetWidth / 2, y: li.offsetTop + node.offsetHeight / 2 };
    });
    // A cubic turn bulges out 0.75 × its reach: clear half a card plus a little.
    const reach = ((nodes[0]?.parentElement?.offsetWidth ?? 0) / 2 + 12) / 0.75;
    const cols = this.cols();
    const reached = this.rows().findIndex((row) => row.state !== 'mastered');
    const doneCount = reached === -1 ? points.length : reached + 1;
    this.line.set({
      all: snakePath(points, cols, reach, WAVE),
      done: snakePath(points.slice(0, doneCount), cols, reach, WAVE),
      width: container.clientWidth,
      height: container.clientHeight,
    });
  }

  protected readonly rows = computed<readonly WorldRow[]>(() => {
    const completed = this.learning.completedMissionIds();
    let currentFound = false;
    return this.store.worlds().map((entry) => {
      const missions = missionsForWorld(entry.world.id);
      let state: WorldState = entry.mastered ? 'mastered' : entry.unlocked ? 'open' : 'locked';
      if (state === 'open' && !currentFound) {
        state = 'current';
        currentFound = true;
      }
      return {
        ...entry,
        state,
        missionsDone: missions.filter((m) => completed.has(m.id)).length,
        missionsTotal: missions.length,
      };
    });
  });

  /** The first unlocked world that is not yet mastered: the student's current objective. */
  protected readonly objective = computed(() => this.rows().find((row) => row.state === 'current'));

  protected readonly next = computed<NextStep | null>(() => {
    const objective = this.objective();
    if (!objective) return null;
    const completed = this.learning.completedMissionIds();
    const missions = missionsForWorld(objective.world.id);
    const index = missions.findIndex(
      (m) => !completed.has(m.id) && isMissionUnlocked(m, completed),
    );
    const mission = missions[index];
    if (mission) return { kind: 'mission', mission, number: index + 1 };
    return missions.length > 0 ? { kind: 'mastery' } : { kind: 'briefing' };
  });
}
