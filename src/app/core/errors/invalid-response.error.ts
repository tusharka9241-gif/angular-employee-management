export class InvalidResponseError extends Error {
  constructor(message = 'The server sent data in an unexpected format.') {
    super(message);
    this.name = 'InvalidResponseError';
  }
}
