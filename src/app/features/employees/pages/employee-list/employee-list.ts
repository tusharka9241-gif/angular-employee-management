import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  BehaviorSubject,
  Observable,
  Subject,
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  startWith,
  switchMap,
} from 'rxjs';
import { toApiError } from '../../../../core/errors/to-api-error';
import { LoadState } from '../../../../core/models/load-state';
import { Employee, EmployeeStatusFilter } from '../../models/employee';
import { isEmployeeStatus } from '../../models/employee.mapper';
import { EmployeeService } from '../../services/employee.service';

const loading: LoadState<Employee[]> = { status: 'loading' };

@Component({
  selector: 'app-employee-list',
  imports: [ReactiveFormsModule, AsyncPipe, RouterLink],
  templateUrl: './employee-list.html',
  styleUrl: './employee-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeList {
  private readonly service = inject(EmployeeService);
  private readonly destroyRef = inject(DestroyRef);

  readonly search = new FormControl('', { nonNullable: true });
  private readonly statusFilter$ = new BehaviorSubject<EmployeeStatusFilter>('all');
  private readonly refresh$ = new Subject<void>();

  protected readonly deletingId = signal<number | null>(null);
  protected readonly deleteError = signal<string | null>(null);

  readonly vm$: Observable<LoadState<Employee[]>> = combineLatest([
    this.search.valueChanges.pipe(
      debounceTime(300),
      startWith(this.search.value),
      map((value) => value.trim()),
      distinctUntilChanged(),
    ),
    this.statusFilter$,
    this.refresh$.pipe(startWith(undefined)),
  ]).pipe(
    switchMap(([query, status]) =>
      this.service.getAll(query, status).pipe(
        map((data): LoadState<Employee[]> => ({ status: 'success', data })),
        startWith(loading),
        catchError((error: unknown) =>
          of<LoadState<Employee[]>>({ status: 'error', message: toApiError(error).message }),
        ),
      ),
    ),
  );

  setStatus(value: string): void {
    if (value === 'all' || isEmployeeStatus(value)) {
      this.statusFilter$.next(value);
    }
  }

  refresh(): void {
    this.deleteError.set(null);
    this.refresh$.next();
  }

  protected remove(employee: Employee): void {
    if (this.deletingId() !== null) return;
    if (!window.confirm(`Delete ${employee.name}?`)) return;

    this.deleteError.set(null);
    this.deletingId.set(employee.id);
    this.service
      .delete(employee.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deletingId.set(null);
          this.refresh();
        },
        error: (error: unknown) => {
          const apiError = toApiError(error);
          this.deletingId.set(null);
          // Already deleted elsewhere (404): reload so the stale row disappears.
          if (apiError.status === 404) this.refresh();
          // Set the message after refresh(), because refresh() clears it.
          this.deleteError.set(apiError.message);
        },
      });
  }
}
