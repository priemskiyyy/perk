import type { DevtoolsDecision } from "src/types/internal/DevtoolsDecision";
import { createElement } from "src/utils/common/createElement";
import { formatDateTime } from "src/utils/internal/formatDateTime";

export const createDecisionRow = (
  className: string,
  { name, key }: DevtoolsDecision,
) => {
  const access = createElement("span", "access", []);
  const recheck = createElement("span", "recheck", []);

  const element = createElement("li", className, [
    createElement("span", "entitlement-name", [name]),
    access,
    createElement("code", "entitlement-key", [key]),
    recheck,
  ]);

  element.setAttribute("aria-label", name);

  return {
    element,
    update: (decision: DevtoolsDecision) => {
      element.dataset["access"] = decision.access;
      access.dataset["access"] = decision.access;
      access.textContent = decision.text;
      recheck.textContent =
        decision.recheckAt === null
          ? ""
          : `recheck ${formatDateTime(decision.recheckAt)}`;
    },
    filter: (query: string) => {
      const needle = query.trim().toLowerCase();

      element.hidden =
        !name.toLowerCase().includes(needle) &&
        !key.toLowerCase().includes(needle);
    },
  };
};
