import { useEntitlement, useNativeEntitlement } from "@priemskiyyy/perk-solid";
import type { Component } from "solid-js";

import { ENTITLEMENTS } from "examples/shared/lumen/constants/entitlements";
import { formatRecord } from "examples/shared/lumen/formatting/formatRecord";
import type { EntitlementName } from "examples/shared/lumen/types/EntitlementName";
import { CODE_CLASS_NAME } from "examples/shared/ui/styles/codeStyles";
import { AccessBadge } from "src/components/Badge/AccessBadge";

type AccessRowProps = { name: EntitlementName };

export const AccessRow: Component<AccessRowProps> = (props) => {
  const access = useEntitlement(() => props.name);
  const record = useNativeEntitlement(() => props.name);
  const info = () => ENTITLEMENTS[props.name];

  const describeRecord = () => {
    const current = record();

    return current === null ? "no record from your API" : formatRecord(current);
  };

  return (
    <li
      aria-label={info().label}
      class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3"
    >
      <span class="flex min-w-0 flex-col">
        <span class="text-sm font-semibold">{info().label}</span>
        <span class="text-xs text-stone-500">{info().description}</span>
      </span>
      <span class="justify-self-end">
        <AccessBadge access={access()} />
      </span>
      <span class="col-span-2 flex flex-wrap items-center gap-2 text-xs text-stone-500">
        <code class={CODE_CLASS_NAME}>{info().providerKey}</code>
        {describeRecord()}
      </span>
    </li>
  );
};
