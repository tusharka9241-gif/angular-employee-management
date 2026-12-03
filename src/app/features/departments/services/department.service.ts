import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../../core/config/api-config';
import { validated } from '../../../core/http/validated';
import { Department } from '../models/department';
import { toDepartments } from '../models/department.mapper';

@Injectable({
  providedIn: 'root',
})
export class DepartmentService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_BASE_URL)}/departments`;

  getAll(): Observable<Department[]> {
    return this.http.get<unknown>(this.baseUrl).pipe(validated(toDepartments));
  }
}
