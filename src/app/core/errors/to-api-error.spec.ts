import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';
import { InvalidResponseError } from './invalid-response.error';
import { toApiError } from './to-api-error';

describe('toApiError', () => {
  it('maps a 404 response', () => {
    expect(toApiError(new HttpErrorResponse({ status: 404 }))).toEqual({
      status: 404,
      message: 'The requested item was not found.',
    });
  });

  it('maps a network failure (status 0) before the ApiError shape', () => {
    // An HttpErrorResponse also has a numeric status and string message.
    expect(toApiError(new HttpErrorResponse({ status: 0 })).message).toContain(
      'Cannot reach the server',
    );
  });

  it('maps a server error', () => {
    expect(toApiError(new HttpErrorResponse({ status: 503 })).message).toContain(
      'server had a problem',
    );
  });

  it('keeps an ApiError unchanged', () => {
    const error = { status: 400, message: 'Bad' };
    expect(toApiError(error)).toBe(error);
  });

  it('maps a timeout', () => {
    expect(toApiError(new TimeoutError())).toEqual({
      status: 408,
      message: 'The server took too long to respond. Please try again.',
    });
  });

  it('maps an invalid response', () => {
    expect(toApiError(new InvalidResponseError()).message).toContain('unexpected format');
  });

  it('gives a generic message for anything else', () => {
    expect(toApiError('boom')).toEqual({
      status: 500,
      message: 'Something went wrong. Please try again.',
    });
  });
});
