import { Routes } from '@angular/router';
import { Dashboard } from './feature/admin/dashboard/dashboard';
import { Layout } from './layout/layout/layout';

export const routes: Routes = [
  {
    path: '',
    component: Layout,
    data: { title: 'Dashboard' },
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./feature/admin/dashboard/dashboard').then((m) => m.Dashboard),
      },
    ],
  },
];
