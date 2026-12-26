import { ShieldCheck } from "@phosphor-icons/react";
import type React from "react";

import { ENTITLEMENT_NAMES } from "examples/shared/lumen/constants/entitlements";
import { AccessLegend } from "src/components/Access/AccessLegend";
import { AccessRow } from "src/components/Access/AccessRow";
import { PerkStatusBadge } from "src/components/Badge/PerkStatusBadge";
import { Panel } from "src/components/Panel/Panel";

export const AccessPanel: React.FunctionComponent = () => (
  <Panel
    title="Access"
    icon={ShieldCheck}
    shows="What Perk publishes for this account. One answer from your API decides every entitlement, so they always change together."
    aside={<PerkStatusBadge />}
  >
    <ul
      aria-label="Entitlements"
      className="flex flex-col divide-y divide-stone-200/70 dark:divide-stone-800"
    >
      {ENTITLEMENT_NAMES.map((name) => (
        <AccessRow key={name} name={name} />
      ))}
    </ul>
    <AccessLegend />
  </Panel>
);
