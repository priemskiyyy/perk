import type { PerkDiagnostics } from "@priemskiyyy/perk";

import { createElement } from "src/utils/common/createElement";
import { createFact } from "src/utils/internal/createFact";
import { formatDateTime } from "src/utils/internal/formatDateTime";
import { getEvidence } from "src/utils/internal/getEvidence";

export const createOverview = () => {
  const subject = createFact("Subject");
  const source = createFact("Source");
  const integrity = createFact("Integrity");
  const observed = createFact("Observed");
  const issued = createFact("Issued");
  const revalidated = createFact("Revalidated");
  const recheck = createFact("Next recheck");

  const element = createElement("dl", "facts overview", [
    ...subject.elements,
    ...source.elements,
    ...integrity.elements,
    ...observed.elements,
    ...issued.elements,
    ...revalidated.elements,
    ...recheck.elements,
  ]);

  element.setAttribute("aria-label", "Snapshot");

  return {
    element,
    render: ({ status, identity, recheckAt }: PerkDiagnostics) => {
      const evidence = getEvidence(status);

      subject.value.textContent = identity?.kind ?? "none";
      source.value.textContent = evidence?.source ?? "none";
      integrity.value.textContent = evidence?.integrity ?? "none";
      observed.value.textContent = formatDateTime(evidence?.observedAt ?? null);
      issued.value.textContent = formatDateTime(evidence?.issuedAt ?? null);
      revalidated.value.textContent = formatDateTime(
        evidence?.revalidatedAt ?? null,
      );
      recheck.value.textContent = formatDateTime(recheckAt);
    },
  };
};
