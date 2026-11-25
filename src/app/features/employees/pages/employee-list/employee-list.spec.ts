import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { EmployeeList } from './employee-list';
import { provideRouter } from '@angular/router';

await TestBed.configureTestingModule({
  imports: [EmployeeList],
  providers: [provideHttpClient(), provideHttpClientTesting()],
}).compileComponents();

await TestBed.configureTestingModule({
  imports: [EmployeeList],
  providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
}).compileComponents();

describe('EmployeeList', () => {
  let component: EmployeeList;
  let fixture: ComponentFixture<EmployeeList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeList],
    }).compileComponents();

    fixture = TestBed.createComponent(EmployeeList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
