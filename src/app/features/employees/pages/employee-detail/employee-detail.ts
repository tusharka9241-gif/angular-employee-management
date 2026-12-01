import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { isEmployee } from '../../models/employee.mapper';

@Component({
  selector: 'app-employee-detail',
  imports: [RouterLink],
  templateUrl: './employee-detail.html',
  styleUrl: './employee-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeDetail {
  protected readonly auth = inject(AuthService);

  // Loaded by employeeResolver before this page opens.
  private readonly resolved: unknown = inject(ActivatedRoute).snapshot.data['employee'];
  protected readonly employee = isEmployee(this.resolved) ? this.resolved : null;
}
