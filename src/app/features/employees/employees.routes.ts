import { Routes } from '@angular/router';
import { adminGuard } from '../../core/guards/admin.guard';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';
import { employeeResolver } from './resolvers/employee.resolver';

export const EMPLOYEE_ROUTES: Routes = [
  {
    path: '',
    title: 'Employees',
    loadComponent: () => import('./pages/employee-list/employee-list').then((m) => m.EmployeeList),
  },
  {
    path: 'new',
    title: 'Add employee',
    canActivate: [adminGuard],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./pages/employee-form/employee-form').then((m) => m.EmployeeForm),
  },
  {
    path: ':id',
    title: 'Employee details',
    resolve: { employee: employeeResolver },
    loadComponent: () =>
      import('./pages/employee-detail/employee-detail').then((m) => m.EmployeeDetail),
  },
  {
    path: ':id/edit',
    title: 'Edit employee',
    canActivate: [adminGuard],
    canDeactivate: [unsavedChangesGuard],
    resolve: { employee: employeeResolver },
    loadComponent: () => import('./pages/employee-form/employee-form').then((m) => m.EmployeeForm),
  },
];
