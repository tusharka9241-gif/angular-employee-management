import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, OperatorFunction } from 'rxjs';
import { API_BASE_URL } from '../../../core/config/api-config';
import { InvalidResponseError } from '../../../core/errors/invalid-response.error';
import { CreateEmployeeDto, Employee, EmployeeStatusFilter } from '../models/employee';
import { toEmployee, toEmployees } from '../models/employee.mapper';

// Checks what the server sent. A bad shape becomes one clear error type.
function validated<T>(parse: (value: unknown) => T): OperatorFunction<unknown, T> {
  return map((value: unknown): T => {
    try {
      return parse(value);
    } catch {
      throw new InvalidResponseError();
    }
  });
}

@Injectable({
  providedIn: 'root',
})
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_BASE_URL)}/employees`;

  getAll(search = '', status: EmployeeStatusFilter = 'all'): Observable<Employee[]> {
    let params = new HttpParams();
    if (search) params = params.set('q', search);
    if (status !== 'all') params = params.set('status', status);
    return this.http.get<unknown>(this.baseUrl, { params }).pipe(validated(toEmployees));
  }

  getById(id: number): Observable<Employee> {
    return this.http.get<unknown>(`${this.baseUrl}/${id}`).pipe(validated(toEmployee));
  }

  create(dto: CreateEmployeeDto): Observable<Employee> {
    return this.http.post<unknown>(this.baseUrl, dto).pipe(validated(toEmployee));
  }

  update(id: number, dto: CreateEmployeeDto): Observable<Employee> {
    return this.http.put<unknown>(`${this.baseUrl}/${id}`, dto).pipe(validated(toEmployee));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
