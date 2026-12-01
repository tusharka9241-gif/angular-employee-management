import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { catchError, of } from 'rxjs';
import { toApiError } from '../../../core/errors/to-api-error';
import { Employee } from '../models/employee';
import { EmployeeService } from '../services/employee.service';

// Runs before the page opens. The page appears only once the employee is loaded, and a bad id or a
// failed request sends the user to a status page instead of an empty form.
export const employeeResolver: ResolveFn<Employee> = (route) => {
  const router = inject(Router);
  const notFound = new RedirectCommand(router.parseUrl('/not-found'));
  const unavailable = new RedirectCommand(router.parseUrl('/unavailable'));

  // Only plain whole numbers. Number() also accepts "0x1", "1e2" and "+1", which are not real ids.
  const rawId = route.paramMap.get('id');
  if (rawId === null || !/^[1-9]\d{0,8}$/.test(rawId)) return notFound;

  return inject(EmployeeService)
    .getById(Number(rawId))
    .pipe(
      catchError((error: unknown) => of(toApiError(error).status === 404 ? notFound : unavailable)),
    );
};
