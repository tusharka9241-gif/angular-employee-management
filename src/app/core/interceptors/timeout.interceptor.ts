import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { timeout } from 'rxjs';
import { REQUEST_TIMEOUT_MS } from '../config/api-config';

// Without this, an API that never answers leaves the page on "Loading…" forever.
export const timeoutInterceptor: HttpInterceptorFn = (req, next) => {
  const ms = inject(REQUEST_TIMEOUT_MS);
  return next(req).pipe(timeout(ms));
};
