import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('starts signed out', () => {
    const auth = TestBed.inject(AuthService);
    expect(auth.isLoggedIn()).toBe(false);
    expect(auth.role()).toBeNull();
  });

  it('signs in as admin', () => {
    const auth = TestBed.inject(AuthService);
    auth.signIn('admin');
    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.isAdmin()).toBe(true);
  });

  it('a viewer is signed in but not an admin', () => {
    const auth = TestBed.inject(AuthService);
    auth.signIn('viewer');
    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.isAdmin()).toBe(false);
  });

  it('signs out', () => {
    const auth = TestBed.inject(AuthService);
    auth.signIn('admin');
    auth.signOut();
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('restores the role after a page reload', () => {
    sessionStorage.setItem('mock-role', 'admin');
    expect(TestBed.inject(AuthService).isAdmin()).toBe(true);
  });

  it('ignores a stored value that is not a known role', () => {
    sessionStorage.setItem('mock-role', 'superuser');
    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(false);
  });
});
