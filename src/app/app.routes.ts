import { Routes } from '@angular/router';
import { Layout } from './layout/layout/layout';

export const routes: Routes = [
  {
    path: '',
    component: Layout,
    data: { title: 'Products' },
    children: [
      {
        path: '',
        redirectTo: 'products',
        pathMatch: 'full',
      },
      {
        path: 'products',
        loadComponent: () => import('./feature/products/products').then((c) => c.Products),
      },
      {
        path: 'customize',
        loadComponent: () => import('./feature/customize/customize').then((c) => c.Customize),
      },
    ],
  },
];
