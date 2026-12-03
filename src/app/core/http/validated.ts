import { map, OperatorFunction } from 'rxjs';
import { InvalidResponseError } from '../errors/invalid-response.error';

// Checks what the server sent. A response with the wrong shape becomes one clear error type.
export function validated<T>(parse: (value: unknown) => T): OperatorFunction<unknown, T> {
  return map((value: unknown): T => {
    try {
      return parse(value);
    } catch {
      throw new InvalidResponseError();
    }
  });
}
