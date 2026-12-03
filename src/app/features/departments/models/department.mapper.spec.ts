import { isDepartment, toDepartments } from './department.mapper';

describe('toDepartments', () => {
  it('accepts a list of valid departments', () => {
    expect(toDepartments([{ id: 1, name: 'Engineering' }])).toEqual([
      { id: 1, name: 'Engineering' },
    ]);
  });

  it('drops properties it does not know', () => {
    expect(toDepartments([{ id: 1, name: 'HR', extra: true }])).toEqual([{ id: 1, name: 'HR' }]);
  });

  it('rejects something that is not a list', () => {
    expect(() => toDepartments({})).toThrow();
  });

  it('rejects a department with a wrong type', () => {
    expect(() => toDepartments([{ id: '1', name: 'HR' }])).toThrow();
  });
});

describe('isDepartment', () => {
  it('rejects null and non-numbers', () => {
    expect(isDepartment(null)).toBe(false);
    expect(isDepartment({ id: NaN, name: 'HR' })).toBe(false);
  });
});
