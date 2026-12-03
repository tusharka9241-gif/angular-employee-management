import { Department } from './department';

export function isDepartment(value: unknown): value is Department {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v['id'] === 'number' && Number.isFinite(v['id']) && typeof v['name'] === 'string';
}

export function toDepartments(value: unknown): Department[] {
  if (!Array.isArray(value)) throw new TypeError('Expected an array of departments');
  return value.map((item: unknown) => {
    if (!isDepartment(item)) throw new TypeError('Invalid department data structure');
    return { id: item.id, name: item.name };
  });
}
