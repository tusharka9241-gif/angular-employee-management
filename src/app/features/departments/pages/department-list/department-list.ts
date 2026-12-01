import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith } from 'rxjs';
import { toApiError } from '../../../../core/errors/to-api-error';
import { LoadState } from '../../../../core/models/load-state';
import { Department } from '../../models/department';
import { DepartmentService } from '../../services/department.service';

const loading: LoadState<Department[]> = { status: 'loading' };

@Component({
  selector: 'app-department-list',
  templateUrl: './department-list.html',
  styleUrl: './department-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartmentList {
  private readonly service = inject(DepartmentService);

  protected readonly state = toSignal(
    this.service.getAll().pipe(
      map((data): LoadState<Department[]> => ({ status: 'success', data })),
      startWith(loading),
      catchError((error: unknown) =>
        of<LoadState<Department[]>>({ status: 'error', message: toApiError(error).message }),
      ),
    ),
    { initialValue: loading },
  );
}
