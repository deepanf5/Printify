import { Routes } from '@angular/router';
import { Layout } from './layout/layout/layout';
import { Register } from './auth/register/register';
import { Login } from './auth/login/login';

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
      {
        path: 'orders',
        loadComponent: () => import('./feature/orders/orders').then((c) => c.Orders),
      },
      {
        path: 'check-out',
        loadComponent: () => import('./feature/checkout/checkout').then((c) => c.Checkout),
      },
      {
        path: 'profile',
        loadComponent: () => import('./feature/profile/profile').then((c) => c.Profile),
      },
    ],
  },
  {
    path: 'register',
    component: Register,
  },
  {
    path: 'login',
    component: Login,
  },
];
