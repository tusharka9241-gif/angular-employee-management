import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function salaryMeetsMinimum(minimums: Readonly<Record<number, number>>): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
        const departmentId: unknown = group.get('departmentId')?.value;
        const salary: unknown = group.get('salary')?.value;
        if (typeof departmentId !== 'number' || typeof salary !== 'number') return null;
        const min = minimums[departmentId];
        if (min === undefined || salary >= min) return null;
        return { salaryBelowMinimum: { min, actual: salary } };
    };
}