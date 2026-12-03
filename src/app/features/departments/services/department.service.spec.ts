import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/config/api-config';
import { InvalidResponseError } from '../../../core/errors/invalid-response.error';
import { DepartmentService } from './department.service';

describe('DepartmentService', () => {
  let service: DepartmentService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'http://test' },
      ],
    });
    service = TestBed.inject(DepartmentService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('fails with InvalidResponseError when a department has the wrong shape', () => {
    let error: unknown;
    service.getAll().subscribe({ error: (e: unknown) => (error = e) });

    http.expectOne('http://test/departments').flush([{ id: 'one', name: 5 }]);

    expect(error).toBeInstanceOf(InvalidResponseError);
  });
});
