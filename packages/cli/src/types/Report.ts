export type Report = {
  readonly code: 0 | 1;
  readonly lines: readonly string[];
  readonly json: object;
};
