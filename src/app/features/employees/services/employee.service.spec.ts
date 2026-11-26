import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/config/api-config';
import { InvalidResponseError } from '../../../core/errors/invalid-response.error';
import { Employee } from '../models/employee';
import { EmployeeService } from './employee.service';

const employee: Employee = {
  id: 1,
  name: 'Asha Patil',
  email: 'asha@example.com',
  departmentId: 1,
  salary: 60000,
  status: 'active',
};

describe('EmployeeService', () => {
  let service: EmployeeService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'http://test' },
      ],
    });
    service = TestBed.inject(EmployeeService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('getAll sends no params by default and returns validated employees', () => {
    let result: Employee[] | undefined;
    service.getAll().subscribe((r) => (result = r));
    http.expectOne('http://test/employees').flush([employee]);
    expect(result).toEqual([employee]);
  });

  it('getAll sends search and status as query params', () => {
    service.getAll('asha', 'active').subscribe();
    const req = http.expectOne(
      (r) =>
        r.url === 'http://test/employees' &&
        r.params.get('q') === 'asha' &&
        r.params.get('status') === 'active',
    );
    req.flush([]);
  });

  it('getAll fails with InvalidResponseError when the data has the wrong shape', () => {
    let error: unknown;
    service.getAll().subscribe({ error: (e: unknown) => (error = e) });
    http.expectOne('http://test/employees').flush([{ id: 1 }]);
    expect(error).toBeInstanceOf(InvalidResponseError);
  });

  it('getById requests one employee', () => {
    let result: Employee | undefined;
    service.getById(1).subscribe((r) => (result = r));
    const req = http.expectOne('http://test/employees/1');
    expect(req.request.method).toBe('GET');
    req.flush(employee);
    expect(result).toEqual(employee);
  });

  it('create posts the dto', () => {
    const { id, ...dto } = employee;
    service.create(dto).subscribe();
    const req = http.expectOne('http://test/employees');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(dto);
    req.flush(employee);
  });

  it('update puts the dto', () => {
    const { id, ...dto } = employee;
    service.update(1, dto).subscribe();
    const req = http.expectOne('http://test/employees/1');
    expect(req.request.method).toBe('PUT');
    req.flush(employee);
  });

  it('delete sends DELETE', () => {
    service.delete(1).subscribe();
    const req = http.expectOne('http://test/employees/1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
