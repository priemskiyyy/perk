import type { Level } from "src/types/internal/Level";
import { isBetter } from "src/utils/internal/isBetter";

export const getBest = (levels: readonly Level[], start: Level): Level =>
  levels.reduce((best, level) => (isBetter(level, best) ? level : best), start);
