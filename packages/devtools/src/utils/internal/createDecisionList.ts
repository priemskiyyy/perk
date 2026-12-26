import type { PerkDiagnostics } from "@priemskiyyy/perk";

import type { DevtoolsDecision } from "src/types/internal/DevtoolsDecision";
import { createElement } from "src/utils/common/createElement";
import { createDecisionRow } from "src/utils/internal/createDecisionRow";

type DecisionListOptions = {
  label: string;
  className: string;
  initial: PerkDiagnostics;
  getDecisions: (diagnostics: PerkDiagnostics) => DevtoolsDecision[];
};

export const createDecisionList = ({
  label,
  className,
  initial,
  getDecisions,
}: DecisionListOptions) => {
  const rows = new Map(
    getDecisions(initial).map((decision) => [
      decision.name,
      createDecisionRow(className, decision),
    ]),
  );

  const element = createElement(
    "ul",
    "list",
    [...rows.values()].map((row) => row.element),
  );

  element.setAttribute("aria-label", label);

  return {
    element,
    isEmpty: rows.size === 0,
    render: (diagnostics: PerkDiagnostics) => {
      for (const decision of getDecisions(diagnostics)) {
        rows.get(decision.name)?.update(decision);
      }
    },
    filter: (query: string) => {
      for (const row of rows.values()) {
        row.filter(query);
      }
    },
  };
};
