import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, ResolveFn, Router } from '@angular/router';
import { findWorld } from '../../content/worlds';
import { ProgressStore } from '../progress/progress.store';

/** Campaign routes need a profile; otherwise send the student to onboarding. */
export const requireProfile: CanMatchFn = () =>
  inject(ProgressStore).hasProfile() || inject(Router).createUrlTree(['/onboarding']);

/** Onboarding is only for students without a profile. */
export const requireNoProfile: CanMatchFn = () =>
  !inject(ProgressStore).hasProfile() || inject(Router).createUrlTree(['/']);

/** Locked or unknown worlds redirect to the campaign map — no skipping the mastery gate by URL. */
export const requireUnlockedWorld: CanActivateFn = (route) => {
  const worldId = route.paramMap.get('worldId');
  const status = inject(ProgressStore)
    .worlds()
    .find((entry) => entry.world.id === worldId);
  return status?.unlocked === true || inject(Router).createUrlTree(['/']);
};

export const worldTitle: ResolveFn<string> = (route) =>
  findWorld(route.paramMap.get('worldId'))?.title ?? 'World';

/** Loads the catalog lazily, so lesson content stays out of the initial bundle. */
export const missionTitle: ResolveFn<string> = async (route) => {
  const { findMission } = await import('../../content/catalog');
  return findMission(route.paramMap.get('missionId'))?.title ?? 'Mission';
};

export const labTitle: ResolveFn<string> = async (route) => {
  const { findLab } = await import('../../content/catalog');
  return findLab(route.paramMap.get('labId'))?.lab.title ?? 'Lab';
};
