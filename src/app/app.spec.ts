import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { Component } from '@angular/core';

providers: [provideRouter([]), Router, Component];

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });
});

@Component({ template: '' })
class Stub {}

describe('App navigation focus', () => {
  it('moves focus to the main region after the user navigates', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '', component: Stub }, { path: 'a', component: Stub }])],
    });
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await fixture.whenStable();

    await router.navigateByUrl('/'); // the first navigation does not move focus
    await router.navigateByUrl('/a');

    expect(document.activeElement?.id).toBe('main');
  });
});