import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Route,
  Router,
  RouterStateSnapshot,
  UrlSegment,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { AuthService } from '../services/auth.service';
import { adminGuard } from './admin.guard';
import { authMatchGuard } from './auth.guard';
import { HasUnsavedChanges, unsavedChangesGuard } from './unsaved-changes.guard';

const route = {} as Route;
const segments = [new UrlSegment('employees', {}), new UrlSegment('5', {})];
const snapshot = {} as ActivatedRouteSnapshot;
const stateAt = (url: string) => ({ url }) as RouterStateSnapshot;

describe('route guards', () => {
  let auth: AuthService;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  describe('authMatchGuard', () => {
    it('lets a signed-in user through', () => {
      auth.signIn('viewer');
      expect(TestBed.runInInjectionContext(() => authMatchGuard(route, segments))).toBe(true);
    });

    it('sends a signed-out user to login and remembers where they were going', () => {
      const result = TestBed.runInInjectionContext(() =>
        authMatchGuard(route, segments),
      ) as UrlTree;
      expect(router.serializeUrl(result)).toContain('/login');
      expect(result.queryParams['returnUrl']).toBe('/employees/5');
    });
  });

  describe('adminGuard', () => {
    const run = () =>
      TestBed.runInInjectionContext(() => adminGuard(snapshot, stateAt('/employees/new')));

    it('lets an admin through', () => {
      auth.signIn('admin');
      expect(run()).toBe(true);
    });

    it('sends a viewer to the forbidden page', () => {
      auth.signIn('viewer');
      expect(router.serializeUrl(run() as UrlTree)).toBe('/forbidden');
    });

    it('sends a signed-out user to login', () => {
      expect(router.serializeUrl(run() as UrlTree)).toContain('/login');
    });
  });

  describe('unsavedChangesGuard', () => {
    const run = (component: HasUnsavedChanges) =>
      TestBed.runInInjectionContext(() =>
        unsavedChangesGuard(
          component,
          snapshot,
          stateAt('/employees/1/edit'),
          stateAt('/employees'),
        ),
      );

    it('allows leaving when nothing changed', () => {
      expect(run({ hasUnsavedChanges: () => false })).toBe(true);
    });

    it('asks first, and stays on the page when the user says no', () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
      expect(run({ hasUnsavedChanges: () => true })).toBe(false);
      expect(confirm).toHaveBeenCalled();
      confirm.mockRestore();
    });
  });
});
