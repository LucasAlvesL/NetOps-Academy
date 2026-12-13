import { Routes } from '@angular/router';
import {
  labTitle,
  missionTitle,
  requireNoProfile,
  requireProfile,
  requireUnlockedWorld,
  worldTitle,
} from './core/routing/route-guards';

export const routes: Routes = [
  {
    path: 'onboarding',
    canMatch: [requireNoProfile],
    title: 'Enlist',
    loadComponent: () => import('./features/onboarding/onboarding').then((m) => m.Onboarding),
  },
  {
    path: '',
    canMatch: [requireProfile],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Campaign',
        loadComponent: () => import('./features/world-map/world-map').then((m) => m.WorldMap),
      },
      {
        path: 'world/:worldId',
        canActivate: [requireUnlockedWorld],
        title: worldTitle,
        loadComponent: () =>
          import('./features/world-detail/world-detail').then((m) => m.WorldDetail),
      },
      {
        path: 'world/:worldId/mission/:missionId',
        canActivate: [requireUnlockedWorld],
        title: missionTitle,
        loadComponent: () =>
          import('./features/mission/mission-player').then((m) => m.MissionPlayer),
      },
      {
        path: 'world/:worldId/mastery',
        canActivate: [requireUnlockedWorld],
        title: 'Mastery check',
        loadComponent: () => import('./features/mastery/mastery-check').then((m) => m.MasteryCheck),
      },
      {
        path: 'labs',
        title: 'Labs',
        loadComponent: () => import('./features/labs/labs-catalog').then((m) => m.LabsCatalog),
      },
      {
        path: 'labs/:labId',
        title: labTitle,
        loadComponent: () => import('./features/labs/lab-workspace').then((m) => m.LabWorkspace),
      },
      {
        path: 'review',
        title: 'Review',
        loadComponent: () => import('./features/review/review').then((m) => m.ReviewPage),
      },
      {
        path: 'profile',
        title: 'Profile',
        loadComponent: () => import('./features/profile/profile').then((m) => m.ProfilePage),
      },
    ],
  },
  {
    path: '**',
    title: 'Host unreachable',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
];
