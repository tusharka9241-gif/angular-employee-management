import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { catchError, firstValueFrom, of, TimeoutError } from 'rxjs';
import { REQUEST_TIMEOUT_MS } from '../config/api-config';
import { timeoutInterceptor } from './timeout.interceptor';

describe('timeoutInterceptor', () => {
  function setup(ms: number): HttpClient {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([timeoutInterceptor])),
        provideHttpClientTesting(),
        { provide: REQUEST_TIMEOUT_MS, useValue: ms },
      ],
    });
    return TestBed.inject(HttpClient);
  }

  it('fails with a TimeoutError when the server does not answer in time', async () => {
    const client = setup(20);
    const result = await firstValueFrom(
      client.get('/slow').pipe(catchError((e: unknown) => of(e))),
    );
    expect(result).toBeInstanceOf(TimeoutError);
  });
});
