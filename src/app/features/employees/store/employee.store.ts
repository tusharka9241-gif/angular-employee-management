import { computed, inject, Injectable, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  startWith,
  switchMap,
} from 'rxjs';
import { toApiError } from '../../../core/errors/to-api-error';
import { LoadState } from '../../../core/models/load-state';
import { Employee, EmployeeStatusFilter } from '../models/employee';
import { isEmployeeStatus } from '../models/employee.mapper';
import { EmployeeService } from '../services/employee.service';

const loading: LoadState<Employee[]> = { status: 'loading' };

@Injectable({
  providedIn: 'root',
})
export class EmployeeStore {
  private readonly service = inject(EmployeeService);

  // Writable state: what the user chose.
  readonly search = signal('');
  readonly status = signal<EmployeeStatusFilter>('all');
  private readonly reloadCount = signal(0);

  // RxJS stays where it is strong: waiting for typing to stop.
  private readonly debouncedSearch = toSignal(
    toObservable(this.search).pipe(
      debounceTime(300),
      map((value) => value.trim()),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );

  // Everything that should trigger a new request, as one derived value.
  private readonly query = computed(() => ({
    search: this.debouncedSearch(),
    status: this.status(),
    reload: this.reloadCount(),
  }));

  // RxJS stays here too: switchMap cancels the previous request.
  readonly state = toSignal(
    toObservable(this.query).pipe(
      switchMap(({ search, status }) =>
        this.service.getAll(search, status).pipe(
          map((data): LoadState<Employee[]> => ({ status: 'success', data })),
          startWith(loading),
          catchError((error: unknown) =>
            of<LoadState<Employee[]>>({ status: 'error', message: toApiError(error).message }),
          ),
        ),
      ),
    ),
    { initialValue: loading },
  );

  // Derived values: no extra state to keep in sync.
  readonly employees = computed(() => {
    const current = this.state();
    return current.status === 'success' ? current.data : [];
  });
  readonly count = computed(() => this.employees().length);

  setSearch(value: string): void {
    this.search.set(value);
  }

  setStatus(value: string): void {
    if (value === 'all' || isEmployeeStatus(value)) {
      this.status.set(value);
    }
  }

  reload(): void {
    this.reloadCount.update((n) => n + 1);
  }
}
