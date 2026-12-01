import { Employee } from '../employees/models/employee';
import { perfCounter } from './perf-counter';

const FIRST = ['Asha', 'Rohan', 'Neha', 'Aman', 'Priya', 'Karan', 'Sneha', 'Vikram'];
const LAST = ['Patil', 'Mehta', 'Kulkarni', 'Sharma', 'Joshi', 'Desai', 'Rao', 'Nair'];

// Same ids and values every time, but NEW objects: this is what a re-fetch from an API looks like.
export function generateEmployees(count: number): Employee[] {
  return Array.from({ length: count }, (_, index): Employee => {
    const id = index + 1;
    const first = FIRST[index % FIRST.length];
    const last = LAST[Math.floor(index / FIRST.length) % LAST.length];
    return {
      id,
      name: `${first} ${last} ${id}`,
      email: `${first}.${last}.${id}@example.com`.toLowerCase(),
      departmentId: (index % 3) + 1,
      salary: 40_000 + ((index * 7_919) % 50_000),
      status: index % 5 === 0 ? 'inactive' : 'active',
    };
  });
}

// Deliberately wasteful, so the cost of running it too often is visible.
// If the lab feels too slow or too fast on your machine, change 5_000.
export function salaryBand(salary: number): string {
  perfCounter.expensiveCalls++;
  let total = 0;
  for (let i = 0; i < 5_000; i++) total += Math.sqrt(salary + i);
  if (Number.isNaN(total)) return 'n/a';
  return salary >= 70_000 ? 'High' : salary >= 50_000 ? 'Mid' : 'Low';
}
