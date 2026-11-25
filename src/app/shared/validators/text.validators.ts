import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Empty values are left to Validators.required, so each rule has one job.
export const notBlank: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    if (typeof value !== 'string' || value.length === 0) return null;
    return value.trim().length === 0 ? { blank: true } : null;
};

// Counts the length after trimming, so " a" does not pass a minimum of 2.
// Uses the same error key as Validators.minLength, so errorMessage() works unchanged.
export function trimmedMinLength(min: number): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
        const value: unknown = control.value;
        if (typeof value !== 'string' || value.length === 0) return null;
        const actualLength = value.trim().length;
        return actualLength < min ? { minlength: { requiredLength: min, actualLength } } : null;
    };
}

// name@host.tld : one or more dot-separated labels, then a letters-only ending of 2+.
const EMAIL_PATTERN = /^[^\s@]+@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}$/;

// Angular's built-in Validators.email accepts "a@b". The form trims on save, so we test the trimmed value.
export const strictEmail: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    if (typeof value !== 'string' || value.length === 0) return null;
    return EMAIL_PATTERN.test(value.trim()) ? null : { strictEmail: true };
};