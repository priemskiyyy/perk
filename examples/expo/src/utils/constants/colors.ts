import type { FilterId } from "examples/shared/lumen/types/FilterId";
import type { Tone } from "examples/shared/ui/types/Tone";

export const COLORS = {
  background: "#fafaf9",
  surface: "#ffffff",
  sunken: "#f5f5f4",
  border: "#e7e5e4",
  text: "#1c1917",
  body: "#44403c",
  muted: "#78716c",
  faint: "#a8a29e",
  accent: "#0d9488",
  accentSoft: "#f0fdfa",
  accentBorder: "#99f6e4",
  accentText: "#115e59",
  onAccent: "#ffffff",
  mountain: "#115e59",
  valley: "#042f2e",
  sun: "#fffbeb",
};

export const TONE_COLORS: Record<Tone, string> = {
  neutral: "#a8a29e",
  positive: "#10b981",
  warning: "#eab308",
  danger: "#f43f5e",
  accent: "#14b8a6",
  info: "#0ea5e9",
};

export const FILTER_SKIES: Record<FilterId, string> = {
  original: "#7dd3fc",
  vivid: "#38bdf8",
  film: "#d6b48c",
  noir: "#a8a29e",
};
