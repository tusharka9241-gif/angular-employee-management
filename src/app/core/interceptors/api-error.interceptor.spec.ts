import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiErrorInterceptor } from './api-error.interceptor';

describe('apiErrorInterceptor', () => {
  let client: HttpClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
  });

  function failWith(respond: (req: TestRequest) => void): unknown {
    let caught: unknown;
    client.get('/x').subscribe({ error: (e: unknown) => (caught = e) });
    respond(http.expectOne('/x'));
    return caught;
  }

  it('turns a 404 into an ApiError', () => {
    const error = failWith((req) => req.flush('missing', { status: 404, statusText: 'Not Found' }));
    expect(error).toEqual({ status: 404, message: 'The requested item was not found.' });
  });

  it('turns a network failure into an ApiError with status 0', () => {
    const error = failWith((req) => req.error(new ProgressEvent('error')));
    expect(error).toMatchObject({ status: 0 });
  });

  it('turns a 500 into an ApiError', () => {
    const error = failWith((req) => req.flush('x', { status: 500, statusText: 'Server Error' }));
    expect(error).toMatchObject({ status: 500 });
  });

  it('passes successful responses through unchanged', () => {
    let body: unknown;
    client.get('/x').subscribe((b) => (body = b));
    http.expectOne('/x').flush({ ok: true });
    expect(body).toEqual({ ok: true });
  });
});
