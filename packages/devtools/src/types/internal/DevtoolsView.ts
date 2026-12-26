import type { PerkDiagnostics } from "@priemskiyyy/perk";

import type { DevtoolsTab } from "src/types/internal/DevtoolsTab";

export type DevtoolsView = {
  tab: DevtoolsTab;
  button: HTMLButtonElement;
  element: HTMLElement;
  render: (diagnostics: PerkDiagnostics) => void;
};
