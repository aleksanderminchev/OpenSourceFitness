/** Thrown by functions whose tests exist but whose code does not yet (SPEC 8: tests first). */
export class NotImplementedError extends Error {
  constructor(name: string, spec: string) {
    super(`Not implemented: ${name} (SPEC ${spec})`);
    this.name = 'NotImplementedError';
  }
}

export function notImplemented(name: string, spec: string): never {
  throw new NotImplementedError(name, spec);
}
