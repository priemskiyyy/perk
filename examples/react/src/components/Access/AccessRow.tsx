import { useEntitlement, useNativeEntitlement } from "@priemskiyyy/perk-react";
import type React from "react";

import { ENTITLEMENTS } from "examples/shared/lumen/constants/entitlements";
import { formatRecord } from "examples/shared/lumen/formatting/formatRecord";
import type { EntitlementName } from "examples/shared/lumen/types/EntitlementName";
import { CODE_CLASS_NAME } from "examples/shared/ui/styles/codeStyles";
import { AccessBadge } from "src/components/Badge/AccessBadge";

type AccessRowProps = { name: EntitlementName };

export const AccessRow: React.FunctionComponent<AccessRowProps> = ({
  name,
}) => {
  const access = useEntitlement(name);
  const record = useNativeEntitlement(name);
  const { label, description, providerKey } = ENTITLEMENTS[name];

  return (
    <li
      aria-label={label}
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3"
    >
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-xs text-stone-500">{description}</span>
      </span>
      <span
        key={access}
        className="animate-flash justify-self-end rounded-full"
      >
        <AccessBadge access={access} />
      </span>
      <span className="col-span-2 flex flex-wrap items-center gap-2 text-xs text-stone-500">
        <code className={CODE_CLASS_NAME}>{providerKey}</code>
        {record === null ? "no record from your API" : formatRecord(record)}
      </span>
    </li>
  );
};
