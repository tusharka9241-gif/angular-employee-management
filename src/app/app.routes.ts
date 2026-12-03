import { Routes } from '@angular/router';
import { authMatchGuard } from './core/guards/auth.guard';

const statusPage = () =>
  import('./features/status/status-page/status-page').then((m) => m.StatusPage);

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'employees' },
  {
    path: 'login',
    title: 'Sign in',
    loadComponent: () => import('./features/auth/pages/login/login').then((m) => m.Login),
  },
  {
    path: 'employees',
    canMatch: [authMatchGuard],
    loadChildren: () =>
      import('./features/employees/employees.routes').then((m) => m.EMPLOYEE_ROUTES),
  },
  {
    path: 'departments',
    canMatch: [authMatchGuard],
    loadChildren: () =>
      import('./features/departments/departments.routes').then((m) => m.DEPARTMENT_ROUTES),
  },
  {
    path: 'lab',
    title: 'Performance lab',
    canMatch: [authMatchGuard],
    loadComponent: () => import('./features/lab/lab-page').then((m) => m.LabPage),
  },
  {
    path: 'forbidden',
    title: 'Access denied',
    loadComponent: statusPage,
    data: { heading: 'Access denied', message: 'You do not have permission to open this page.' },
  },
  {
    path: 'unavailable',
    title: 'Unavailable',
    loadComponent: statusPage,
    data: {
      heading: 'Service unavailable',
      message: 'We could not load this page. Check that the API is running and try again.',
    },
  },
  {
    path: 'not-found',
    title: 'Not found',
    loadComponent: statusPage,
    data: { heading: 'Page not found', message: 'We could not find what you were looking for.' },
  },
  { path: '**', redirectTo: 'not-found' },
];
