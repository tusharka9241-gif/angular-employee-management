import { inject } from '@angular/core';
import { CanMatchFn, Router, UrlSegment } from '@angular/router';
import { AuthService } from '../services/auth.service';

// canMatch runs BEFORE a lazy route's code is downloaded, so a signed-out user never fetches the
// employees or departments code. (canActivate runs after the code has already been loaded.)
export const authMatchGuard: CanMatchFn = (_route, segments: UrlSegment[]) => {
  if (inject(AuthService).isLoggedIn()) return true;
  const returnUrl = '/' + segments.map((segment) => segment.path).join('/');
  // Return a UrlTree to redirect. Returning false would make the router try the next matching
  // route (the ** route) and show "not found" instead of the login page.
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl } });
};
