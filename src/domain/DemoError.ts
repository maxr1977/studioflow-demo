import { demoErrorsDe } from '../content/demo-errors-de';

export type DemoErrorCode = keyof typeof demoErrorsDe;

export class DemoError extends Error {
  readonly code: DemoErrorCode;
  readonly fields: Readonly<Record<string, string>>;

  constructor(code: DemoErrorCode, fields: Record<string, string> = {}) {
    super(demoErrorsDe[code]);
    this.name = 'DemoError';
    this.code = code;
    this.fields = Object.freeze({ ...fields });
  }
}
