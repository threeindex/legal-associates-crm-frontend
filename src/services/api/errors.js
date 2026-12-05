export class RepositoryError extends Error {
  constructor(message, { code = 'VALIDATION', fields = {}, details = null, status = 422 } = {}) {
    super(message);
    this.name = 'RepositoryError';
    this.code = code;
    this.fields = fields;
    this.details = details;
    this.status = status;
  }
}

export function fail(message, extra) {
  throw new RepositoryError(message, extra);
}
