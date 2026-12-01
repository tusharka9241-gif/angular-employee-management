import { generateEmployees, salaryBand } from './lab-data';
import { perfCounter } from './perf-counter';

describe('generateEmployees', () => {
  it('creates the requested number of employees with unique ids', () => {
    const employees = generateEmployees(50);
    expect(employees).toHaveLength(50);
    expect(new Set(employees.map((e) => e.id)).size).toBe(50);
  });

  it('gives the same values every time, but new objects', () => {
    const first = generateEmployees(3);
    const second = generateEmployees(3);
    expect(second).toEqual(first);
    expect(second[0]).not.toBe(first[0]);
  });
});

describe('salaryBand', () => {
  it('maps salaries to bands', () => {
    expect(salaryBand(80_000)).toBe('High');
    expect(salaryBand(55_000)).toBe('Mid');
    expect(salaryBand(45_000)).toBe('Low');
  });

  it('counts its calls', () => {
    perfCounter.expensiveCalls = 0;
    salaryBand(1);
    salaryBand(2);
    expect(perfCounter.expensiveCalls).toBe(2);
  });
});
