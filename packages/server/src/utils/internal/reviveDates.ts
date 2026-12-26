const DATES: ReadonlySet<string> = new Set(["at", "since", "returns"]);

const isDateText = (value: unknown): value is string =>
  typeof value === "string" && /^[+-]?\d{4,6}-\d\d-\d\dT/.test(value);

export const reviveDates = (key: string, value: unknown): unknown => {
  if (!DATES.has(key) || !isDateText(value)) {
    return value;
  }

  return new Date(value);
};
