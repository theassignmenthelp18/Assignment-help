export class ApiError extends Error {
  constructor(message, status = 0, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export const isAbort = (error) => error?.name === 'AbortError';

// Message to show the visitor for any error thrown by the API layer.
export const errorMessage = (error, fallback = 'Something went wrong. Please try again.') =>
  error instanceof ApiError && error.message ? error.message : fallback;
