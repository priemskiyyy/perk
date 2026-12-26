import type { Level } from "src/types/internal/Level";

const toRank = (level: Level) => {
  if (level === "unlimited") {
    return Number.POSITIVE_INFINITY;
  }

  if (typeof level === "boolean") {
    return level ? 1 : 0;
  }

  return level;
};

export const isBetter = (one: Level, other: Level): boolean =>
  toRank(one) > toRank(other);
