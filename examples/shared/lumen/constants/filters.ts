import type { Filter } from "examples/shared/lumen/types/Filter";
import type { FilterId } from "examples/shared/lumen/types/FilterId";

export const FILTERS: Record<FilterId, Filter> = {
  original: { label: "Original", requires: null, css: "none" },
  vivid: {
    label: "Vivid",
    requires: null,
    css: "saturate(1.6) contrast(1.05)",
  },
  film: {
    label: "Film",
    requires: "pro",
    css: "sepia(0.45) contrast(1.1) saturate(1.2) hue-rotate(-10deg)",
  },
  noir: {
    label: "Noir",
    requires: "pro",
    css: "grayscale(1) contrast(1.35) brightness(0.95)",
  },
};

export const FILTER_IDS: FilterId[] = ["original", "vivid", "film", "noir"];
