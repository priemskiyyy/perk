import { SECOND } from "src/utils/constants/time";

const createDate = (value: unknown) => {
  if (typeof value === "number") {
    return new Date(value * SECOND);
  }

  if (typeof value === "string" || value instanceof Date) {
    return new Date(value);
  }

  return null;
};

export const toDate = (value: unknown): Date | null => {
  const date = createDate(value);

  if (date === null || Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
};
