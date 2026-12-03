import { firstValueFrom, of } from 'rxjs';
import { InvalidResponseError } from '../errors/invalid-response.error';
import { validated } from './validated';

describe('validated', () => {
  it('passes the parsed value on', async () => {
    const result = await firstValueFrom(of('5').pipe(validated((value) => Number(value))));
    expect(result).toBe(5);
  });

  it('turns any parse failure into an InvalidResponseError', async () => {
    const failing = of('x').pipe(
      validated(() => {
        throw new TypeError('bad');
      }),
    );
    await expect(firstValueFrom(failing)).rejects.toBeInstanceOf(InvalidResponseError);
  });
});
