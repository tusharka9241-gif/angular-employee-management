import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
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
import { LoadState } from '../../../../core/models/load-state';
import { Employee, EmployeeStatusFilter } from '../../models/employee';
import { isEmployeeStatus } from '../../models/employee.mapper';
import { EmployeeService } from '../../services/employee.service';
import { RouterLink } from '@angular/router';

const loading: LoadState<Employee[]> = { status: 'loading' };
const failed: LoadState<Employee[]> = {
  status: 'error',
  message: 'Could not load employees. Is the API running?',
};

@Component({
  selector: 'app-employee-list',
  imports: [ReactiveFormsModule, AsyncPipe, RouterLink],
  templateUrl: './employee-list.html',
  styleUrl: './employee-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeList {
  private readonly service = inject(EmployeeService);

  readonly search = new FormControl('', { nonNullable: true });
  private readonly statusFilter$ = new BehaviorSubject<EmployeeStatusFilter>('all');
  private readonly refresh$ = new Subject<void>();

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
        catchError(() => of(failed)),
      ),
    ),
  );

  setStatus(value: string): void {
    if (value === 'all' || isEmployeeStatus(value)) {
      this.statusFilter$.next(value);
    }
  }

  refresh(): void {
    this.refresh$.next();
  }
}
