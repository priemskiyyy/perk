import type { PerkDiagnostics } from "@priemskiyyy/perk";

import { createElement } from "src/utils/common/createElement";
import { createDecisionList } from "src/utils/internal/createDecisionList";
import { getEntitlementDecisions } from "src/utils/internal/getEntitlementDecisions";
import { getLimitDecisions } from "src/utils/internal/getLimitDecisions";

export const createDecisionView = (initial: PerkDiagnostics) => {
  const search = createElement("input", "", []);

  const lists = [
    createDecisionList({
      label: "Entitlements",
      className: "entitlement",
      initial,
      getDecisions: getEntitlementDecisions,
    }),
    createDecisionList({
      label: "Limits",
      className: "entitlement limit",
      initial,
      getDecisions: getLimitDecisions,
    }),
  ].filter(({ isEmpty }) => !isEmpty);

  const element = createElement("div", "view", [
    createElement("div", "toolbar", [search]),
    createElement(
      "div",
      "lists",
      lists.map((list) => list.element),
    ),
  ]);

  search.type = "search";
  search.placeholder = "Filter by name or key";
  search.setAttribute("aria-label", "Filter by name or key");
  search.addEventListener("input", () => {
    for (const list of lists) {
      list.filter(search.value);
    }
  });

  return {
    element,
    render: (diagnostics: PerkDiagnostics) => {
      for (const list of lists) {
        list.render(diagnostics);
      }
    },
  };
};
