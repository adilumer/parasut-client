import { ParasutApiError } from '../types';

describe('ParasutApiError', () => {
  it('extends Error', () => {
    const err = new ParasutApiError(422, 'Unprocessable Entity', { errors: [] });
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ParasutApiError);
  });

  it('stores status, statusText, and body', () => {
    const body = {
      errors: [{ status: '404', code: 'not_found', title: 'Not Found', detail: 'Resource not found' }],
    };
    const err = new ParasutApiError(404, 'Not Found', body);

    expect(err.status).toBe(404);
    expect(err.statusText).toBe('Not Found');
    expect(err.body).toBe(body);
    expect(err.body.errors[0].detail).toBe('Resource not found');
  });

  it('formats the message as "Request failed: {status} {statusText}"', () => {
    const err = new ParasutApiError(500, 'Internal Server Error', {});
    expect(err.message).toBe('Request failed: 500 Internal Server Error');
  });

  it('name is ParasutApiError', () => {
    const err = new ParasutApiError(400, 'Bad Request', {});
    expect(err.name).toBe('ParasutApiError');
  });

  it('can be caught in a catch block and inspected', async () => {
    const fn = async () => {
      throw new ParasutApiError(429, 'Too Many Requests', { retry_after: 10 });
    };

    try {
      await fn();
      fail('Should have thrown');
    } catch (e) {
      if (e instanceof ParasutApiError) {
        expect(e.status).toBe(429);
        expect(e.body.retry_after).toBe(10);
      } else {
        fail('Expected ParasutApiError');
      }
    }
  });

  it('works with JSON.stringify (serializable)', () => {
    const err = new ParasutApiError(422, 'Unprocessable', {
      errors: [{ title: 'Validation failed' }],
    });
    const serialized = JSON.stringify({
      name: err.name,
      status: err.status,
      body: err.body,
    });
    const parsed = JSON.parse(serialized);
    expect(parsed.status).toBe(422);
    expect(parsed.body.errors[0].title).toBe('Validation failed');
  });
});
