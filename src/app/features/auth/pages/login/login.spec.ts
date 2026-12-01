import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { isSafeReturnUrl, Login } from './login';

describe('isSafeReturnUrl', () => {
  it('accepts a path inside the app', () => {
    expect(isSafeReturnUrl('/employees/5')).toBe(true);
  });
  it('rejects a full URL to another site', () => {
    expect(isSafeReturnUrl('https://evil.example')).toBe(false);
  });
  it('rejects a protocol-relative URL', () => {
    expect(isSafeReturnUrl('//evil.example')).toBe(false);
  });
  it('rejects a backslash trick', () => {
    expect(isSafeReturnUrl('/\\evil.example')).toBe(false);
  });
  it('rejects the login page itself', () => {
    expect(isSafeReturnUrl('/login')).toBe(false);
  });
  it('rejects a malformed escape', () => {
    expect(isSafeReturnUrl('/%')).toBe(false);
  });
  it('rejects the login page in any letter case', () => {
    expect(isSafeReturnUrl('/Login')).toBe(false);
    expect(isSafeReturnUrl('/login/')).toBe(false);
    expect(isSafeReturnUrl('/login?x=1')).toBe(false);
  });
  it('accepts a path that only starts like login', () => {
    expect(isSafeReturnUrl('/login-help')).toBe(true);
  });
  it('rejects spaces and control characters', () => {
    expect(isSafeReturnUrl('/a b')).toBe(false);
    expect(isSafeReturnUrl('/a\tb')).toBe(false);
  });
});

describe('Login', () => {
  it('should create', async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([])],
    }).compileComponents();
    expect(TestBed.createComponent(Login).componentInstance).toBeTruthy();
  });
});
