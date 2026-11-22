import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Employee, EmployeeStatusFilter } from '../models/employee';

@Injectable({
  providedIn: 'root',
})
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/employees`;

  getAll(search = '', status: EmployeeStatusFilter = 'all'): Observable<Employee[]> {
    let params = new HttpParams();
    if (search) params = params.set('q', search);
    if (status !== 'all') params = params.set('status', status);
    return this.http.get<Employee[]>(this.baseUrl, { params });
  }
}
