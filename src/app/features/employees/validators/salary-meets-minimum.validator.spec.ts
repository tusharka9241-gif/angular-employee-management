import { FormControl, FormGroup } from '@angular/forms';
import { salaryMeetsMinimum } from './salary-meets-minimum.validator';

function group(departmentId: number | null, salary: number | null): FormGroup {
  return new FormGroup({
    departmentId: new FormControl(departmentId),
    salary: new FormControl(salary),
  });
}

describe('salaryMeetsMinimum', () => {
  const validator = salaryMeetsMinimum({ 1: 40000, 2: 30000 });

  it('accepts a salary equal to the minimum', () => {
    expect(validator(group(1, 40000))).toBeNull();
  });
  it('rejects a salary below the minimum', () => {
    expect(validator(group(1, 39999))).toEqual({
      salaryBelowMinimum: { min: 40000, actual: 39999 },
    });
  });
  it('ignores a department with no rule', () => {
    expect(validator(group(99, 1))).toBeNull();
  });
  it('ignores incomplete input', () => {
    expect(validator(group(null, 100))).toBeNull();
    expect(validator(group(1, null))).toBeNull();
  });
});
