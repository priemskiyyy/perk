import { isDate } from "src/utils/common/isDate";

export const isMaybeDate = (value: unknown): value is Date | null =>
  value === null || isDate(value);
