import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/config/api-config';
import { Employee } from '../models/employee';
import { EmployeeStore } from './employee.store';

const employee: Employee = {
  id: 1,
  name: 'Asha Patil',
  email: 'asha@example.com',
  departmentId: 1,
  salary: 60000,
  status: 'active',
};

describe('EmployeeStore', () => {
  let store: EmployeeStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'http://test' },
      ],
    });
    store = TestBed.inject(EmployeeStore);
    http = TestBed.inject(HttpTestingController);
    TestBed.tick(); // lets the signal-to-stream bridge start the first request
  });

  afterEach(() => http.verify());

  function flushInitial(body: unknown[] = []): void {
    http.expectOne('http://test/employees').flush(body);
  }

  it('starts in the loading state', () => {
    expect(store.state()).toEqual({ status: 'loading' });
    flushInitial();
  });

  it('shows employees after the first response', () => {
    flushInitial([employee]);
    expect(store.state()).toEqual({ status: 'success', data: [employee] });
    expect(store.count()).toBe(1);
  });

  it('shows a friendly message when the request fails', () => {
    http.expectOne('http://test/employees').flush('x', { status: 500, statusText: 'Server Error' });
    expect(store.state()).toEqual({
      status: 'error',
      message: 'The server had a problem. Please try again later.',
    });
  });

  it('requests again with the new status filter', () => {
    flushInitial();
    store.setStatus('inactive');
    TestBed.tick();
    http.expectOne((r) => r.params.get('status') === 'inactive').flush([]);
    expect(store.status()).toBe('inactive');
  });

  it('ignores an invalid status value', () => {
    flushInitial();
    store.setStatus('archived');
    expect(store.status()).toBe('all');
  });

  it('requests again on reload', () => {
    flushInitial();
    store.reload();
    TestBed.tick();
    http.expectOne('http://test/employees').flush([employee]);
    expect(store.count()).toBe(1);
  });

  it('waits for typing to stop before searching', async () => {
    flushInitial();
    store.setSearch('as');
    store.setSearch('asha');
    TestBed.tick();
    http.expectNone((r) => r.params.has('q'));
    await new Promise((resolve) => setTimeout(resolve, 350));
    TestBed.tick();
    http.expectOne((r) => r.params.get('q') === 'asha').flush([]);
  });
});
