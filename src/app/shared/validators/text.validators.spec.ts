import { FormControl, Validators } from '@angular/forms';
import { notBlank, strictEmail, trimmedMinLength } from './text.validators';
import { errorMessage } from './validation-messages';

describe('notBlank', () => {
  it('accepts normal text', () => {
    expect(notBlank(new FormControl('Asha'))).toBeNull();
  });
  it('ignores empty text (required handles it)', () => {
    expect(notBlank(new FormControl(''))).toBeNull();
  });
  it('rejects spaces only', () => {
    expect(notBlank(new FormControl('   '))).toEqual({ blank: true });
  });
});

describe('strictEmail', () => {
  it('accepts a normal email', () => {
    expect(strictEmail(new FormControl('asha@example.com'))).toBeNull();
  });
  it('rejects an email without a dot in the domain', () => {
    expect(strictEmail(new FormControl('asha@example'))).toEqual({ strictEmail: true });
  });
  it('rejects an email with spaces', () => {
    expect(strictEmail(new FormControl('as ha@example.com'))).toEqual({ strictEmail: true });
  });
  it('ignores empty text', () => {
    expect(strictEmail(new FormControl(''))).toBeNull();
  });
});

describe('errorMessage', () => {
  it('returns null for a valid control', () => {
    expect(errorMessage(new FormControl('ok', Validators.required), 'Name')).toBeNull();
  });
  it('explains a required error', () => {
    expect(errorMessage(new FormControl('', Validators.required), 'Name')).toBe(
      'Name is required.',
    );
  });
  it('explains a minlength error', () => {
    expect(errorMessage(new FormControl('a', Validators.minLength(2)), 'Name')).toBe(
      'Name must be at least 2 characters.',
    );
  });
});

describe('trimmedMinLength', () => {
  const validator = trimmedMinLength(2);
  it('accepts two real characters', () => {
    expect(validator(new FormControl('ab'))).toBeNull();
  });
  it('rejects one character padded with a space', () => {
    expect(validator(new FormControl(' a'))).toEqual({
      minlength: { requiredLength: 2, actualLength: 1 },
    });
  });
  it('ignores empty text', () => {
    expect(validator(new FormControl(''))).toBeNull();
  });
});

describe('strictEmail (tightened)', () => {
  it('rejects a numeric ending', () => {
    expect(strictEmail(new FormControl('user@example.123'))).toEqual({ strictEmail: true });
  });
  it('rejects empty domain labels', () => {
    expect(strictEmail(new FormControl('user@..com'))).toEqual({ strictEmail: true });
  });
  it('accepts a pasted email with surrounding spaces', () => {
    expect(strictEmail(new FormControl(' asha@example.com '))).toBeNull();
  });
});
