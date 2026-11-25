import { AbstractControl } from '@angular/forms';

export function errorMessage(control: AbstractControl | null, label: string): string | null {
    const errors = control?.errors;
    if (!errors) return null;
    if (errors['required']) return `${label} is required.`;
    if (errors['blank']) return `${label} cannot be only spaces.`;
    if (errors['strictEmail']) return 'Enter a valid email, like name@example.com.';
    if (errors['minlength']) return `${label} must be at least ${errors['minlength'].requiredLength} characters.`;
    if (errors['maxlength']) return `${label} must be at most ${errors['maxlength'].requiredLength} characters.`;
    if (errors['min']) return `${label} must be at least ${errors['min'].min}.`;
    return `${label} is not valid.`;
}