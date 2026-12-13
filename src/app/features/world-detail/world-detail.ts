import { PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { isMissionUnlocked, missionsForWorld } from '../../content/catalog';
import { ProgressStore } from '../../core/progress/progress.store';
import { LearningStore } from '../../learning/learning.store';
import { Mission } from '../../learning/mission.model';

interface LoopStep {
  readonly name: string;
  readonly text: string;
}

interface MissionEntry {
  readonly mission: Mission;
  readonly state: 'completed' | 'available' | 'locked';
  readonly bestScore: number;
  /** What the mission contains, in order of the learning loop. */
  readonly parts: readonly string[];
}

/** Summarises a mission's steps as the parts of the learning loop it covers. */
export function missionParts(mission: Mission): readonly string[] {
  const kinds = new Set(mission.steps.map((s) => s.kind));
  const parts: string[] = [];
  if (kinds.has('explain') || kinds.has('briefing')) parts.push('Learn');
  if (kinds.has('guided')) parts.push('Try it');
  if (kinds.has('worked-example') || kinds.has('question') || kinds.has('timeline'))
    parts.push('Check');
  if (kinds.has('debrief')) parts.push('Explain');
  if ((mission.challenges ?? []).length > 0) parts.push('Lab challenge');
  return parts;
}

@Component({
  selector: 'app-world-detail',
  imports: [RouterLink, PercentPipe],
  templateUrl: './world-detail.html',
  styleUrl: './world-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorldDetail {
  private readonly store = inject(ProgressStore);
  private readonly learning = inject(LearningStore);

  /** Bound from the `:worldId` route parameter. */
  readonly worldId = input.required<string>();

  protected readonly status = computed(() =>
    this.store.worlds().find((entry) => entry.world.id === this.worldId()),
  );

  protected readonly missions = computed<readonly MissionEntry[]>(() => {
    const status = this.status();
    if (!status) return [];
    const completed = this.learning.completedMissionIds();
    const lessons = this.learning.lessons();
    return missionsForWorld(status.world.id).map((mission) => ({
      mission,
      state: completed.has(mission.id)
        ? 'completed'
        : isMissionUnlocked(mission, completed)
          ? 'available'
          : 'locked',
      bestScore: lessons.get(mission.id)?.bestScore ?? 0,
      parts: missionParts(mission),
    }));
  });

  /** The next mission to play: highlighted on the path. */
  protected readonly currentId = computed(
    () => this.missions().find((m) => m.state === 'available')?.mission.id ?? null,
  );

  protected readonly allMissionsDone = computed(
    () => this.missions().length > 0 && this.missions().every((m) => m.state === 'completed'),
  );

  protected readonly missionLoop: readonly LoopStep[] = [
    { name: 'Learn', text: 'Short interactive cards: flip bits, slide masks, follow packets.' },
    { name: 'Try it', text: 'A coach shows each command; you run it and read the output.' },
    { name: 'Check', text: 'Questions on what you just learned.' },
    { name: 'Explain', text: 'Say in your own words why it worked.' },
    { name: 'Challenge', text: 'An unguided lab in the Labs section, to prove it.' },
    { name: 'Review', text: 'Missed concepts come back later, mixed with other topics.' },
  ];
}
