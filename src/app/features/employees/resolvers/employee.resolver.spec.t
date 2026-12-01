import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  RedirectCommand,
  Router,
  RouterStateSnapshot,
  UrlTree,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { Observable, firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../../core/config/api-config';
import { Employee } from '../models/employee';
import { employeeResolver } from './employee.resolver';

const employee: Employee = {
  id: 1,
  name: 'Asha Patil',
  email: 'asha@example.com',
  departmentId: 1,
  salary: 60000,
  status: 'active',
};

const state = {} as RouterStateSnapshot;
const routeWithId = (id: string | null) =>
  ({ paramMap: convertToParamMap(id === null ? {} : { id }) }) as ActivatedRouteSnapshot;

describe('employeeResolver', () => {
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'http://test' },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => http.verify());

  const resolve = (id: string | null) =>
    TestBed.runInInjectionContext(() => employeeResolver(routeWithId(id), state));

  // Returns the URL a RedirectCommand points to.
  const target = (command: unknown): string => {
    expect(command).toBeInstanceOf(RedirectCommand);
    return router.serializeUrl((command as RedirectCommand).redirectTo as UrlTree);
  };

  it('returns the employee for a valid id', async () => {
    const result = firstValueFrom(resolve('1') as Observable<Employee>);
    http.expectOne('http://test/employees/1').flush(employee);
    expect(await result).toEqual(employee);
  });

  it('redirects to not-found for an id that is not a positive whole number', () => {
    expect(target(resolve('abc'))).toBe('/not-found');
    expect(target(resolve('0'))).toBe('/not-found');
    expect(target(resolve('1.5'))).toBe('/not-found');
    expect(target(resolve(null))).toBe('/not-found');
    expect(target(resolve('0x1'))).toBe('/not-found');
    expect(target(resolve('1e2'))).toBe('/not-found');
    expect(target(resolve('+1'))).toBe('/not-found');
    expect(target(resolve('-1'))).toBe('/not-found');
  });

  it('redirects to not-found when the employee does not exist', async () => {
    const result = firstValueFrom(resolve('999') as Observable<unknown>);
    http.expectOne('http://test/employees/999').flush('missing', { status: 404, statusText: 'Not Found' });
    expect(target(await result)).toBe('/not-found');
  });

  it('redirects to unavailable when the server fails', async () => {
    const result = firstValueFrom(resolve('1') as Observable<unknown>);
    http.expectOne('http://test/employees/1').flush('boom', { status: 500, statusText: 'Server Error' });
    expect(target(await result)).toBe('/unavailable');
  });
});