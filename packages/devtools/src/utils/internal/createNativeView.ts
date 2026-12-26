import type { ObservableValue } from "@priemskiyyy/perk";

import { createElement } from "src/utils/common/createElement";
import { formatNative } from "src/utils/internal/formatNative";

export const createNativeView = (snapshot: ObservableValue<unknown>) => {
  const json = createElement("pre", "json", []);

  const empty = createElement("p", "empty", [
    "The provider's snapshot appears here once Perk accepts a read.",
  ]);

  const element = createElement("div", "view", [json, empty]);

  let rendered: { snapshot: unknown } | null = null;

  json.setAttribute("aria-label", "Provider snapshot");

  return {
    element,
    render: () => {
      const current = snapshot.get();

      if (rendered !== null && rendered.snapshot === current) {
        return;
      }

      rendered = { snapshot: current };
      json.textContent = current === null ? "" : formatNative(current);
      json.hidden = current === null;
      empty.hidden = current !== null;
    },
  };
};
