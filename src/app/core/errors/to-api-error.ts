import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';
import { ApiError } from '../models/api-error';
import { InvalidResponseError } from './invalid-response.error';

export function isApiError(value: unknown): value is ApiError {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v['status'] === 'number' && typeof v['message'] === 'string';
}

function messageForStatus(status: number): string {
  if (status === 0)
    return 'Cannot reach the server. Check your connection and that the API is running.';
  if (status === 400 || status === 422)
    return 'The server rejected the request. Check the data and try again.';
  if (status === 404) return 'The requested item was not found.';
  if (status === 408) return 'The server took too long to respond. Please try again.';
  if (status >= 500) return 'The server had a problem. Please try again later.';
  return 'The request failed. Please try again.';
}

export function toApiError(error: unknown): ApiError {
  // HttpErrorResponse also has a numeric status and a string message,
  // so it must be checked before the ApiError shape.
  if (error instanceof HttpErrorResponse) {
    return { status: error.status, message: messageForStatus(error.status) };
  }
  if (isApiError(error)) return error;
  if (error instanceof TimeoutError) return { status: 408, message: messageForStatus(408) };
  if (error instanceof InvalidResponseError) return { status: 500, message: error.message };
  return { status: 500, message: 'Something went wrong. Please try again.' };
}
