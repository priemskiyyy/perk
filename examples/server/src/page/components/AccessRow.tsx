import type { EntitlementAccess } from "@priemskiyyy/perk";
import { useEntitlement } from "@priemskiyyy/perk-react";
import type React from "react";

import { ACCESS_TONES } from "examples/shared/ui/constants/tones";
import { badgeStyles } from "examples/shared/ui/styles/badgeStyles";

type AccessRowProps = { name: "filters" | "hdExport"; label: string };

const LABELS: Readonly<Record<EntitlementAccess, string>> = {
  unknown: "Asking",
  granted: "Included",
  denied: "Not included",
};

export const AccessRow: React.FunctionComponent<AccessRowProps> = ({
  name,
  label,
}) => {
  const access = useEntitlement(name);

  return (
    <li
      aria-label={label}
      className="flex items-center justify-between gap-3 py-3 text-sm font-medium"
    >
      {label}
      <span className={badgeStyles({ tone: ACCESS_TONES[access] })}>
        {LABELS[access]}
      </span>
    </li>
  );
};
