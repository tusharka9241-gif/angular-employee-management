import { computed, Injectable, signal } from '@angular/core';

export type Role = 'admin' | 'viewer';

const STORAGE_KEY = 'mock-role';

function readStoredRole(): Role | null {
  try {
    const value = sessionStorage.getItem(STORAGE_KEY);
    return value === 'admin' || value === 'viewer' ? value : null;
  } catch {
    return null;
  }
}

function storeRole(role: Role | null): void {
  try {
    if (role === null) sessionStorage.removeItem(STORAGE_KEY);
    else sessionStorage.setItem(STORAGE_KEY, role);
  } catch {
    // Storage can be blocked. The mock still works until the page is reloaded.
  }
}

// MOCK for learning only (real sign-in is Day 16). Anyone can edit sessionStorage in the browser,
// so none of this is security. The server must enforce who may do what.
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly currentRole = signal<Role | null>(readStoredRole());

  readonly role = this.currentRole.asReadonly();
  readonly isLoggedIn = computed(() => this.currentRole() !== null);
  readonly isAdmin = computed(() => this.currentRole() === 'admin');

  signIn(role: Role): void {
    this.currentRole.set(role);
    storeRole(role);
  }

  signOut(): void {
    this.currentRole.set(null);
    storeRole(null);
  }
}
