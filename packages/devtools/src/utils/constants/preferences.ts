import type { PanelPosition } from "src/types/internal/PanelPosition";

export const OPEN_PREFERENCE_KEY = "perk-devtools:open";

export const TAB_PREFERENCE_KEY = "perk-devtools:tab";

export const POSITION_PREFERENCE_KEY = "perk-devtools:position";

export const SIZE_PREFERENCE_KEYS: Record<PanelPosition, string> = {
  BOTTOM: "perk-devtools:size:bottom",
  RIGHT: "perk-devtools:size:right",
};
