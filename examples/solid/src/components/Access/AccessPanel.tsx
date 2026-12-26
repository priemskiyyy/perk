import { For } from "solid-js";
import type { Component } from "solid-js";

import { ENTITLEMENT_NAMES } from "examples/shared/lumen/constants/entitlements";
import { ICONS } from "examples/shared/ui/constants/icons";
import { CARD_CLASS_NAME } from "examples/shared/ui/styles/cardStyles";
import { AccessLegend } from "src/components/Access/AccessLegend";
import { AccessRow } from "src/components/Access/AccessRow";
import { PerkStatusBadge } from "src/components/Badge/PerkStatusBadge";
import { IconTile } from "src/components/IconTile/IconTile";

export const AccessPanel: Component = () => (
  <section
    aria-label="Access"
    class={`flex h-full min-w-0 flex-col gap-4 p-5 ${CARD_CLASS_NAME}`}
  >
    <header class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-2">
        <IconTile src={ICONS.shieldCheck} size="small" />
        <h3 class="text-base font-semibold tracking-tight text-stone-800 dark:text-stone-200">
          Access
        </h3>
        <div class="ml-auto">
          <PerkStatusBadge />
        </div>
      </div>
      <p class="text-sm text-stone-500 dark:text-stone-400">
        What Perk publishes for this account. One answer from your API decides
        every entitlement, so they always change together.
      </p>
    </header>
    <ul
      aria-label="Entitlements"
      class="flex flex-col divide-y divide-stone-200/70 dark:divide-stone-800"
    >
      <For each={ENTITLEMENT_NAMES}>{(name) => <AccessRow name={name} />}</For>
    </ul>
    <AccessLegend />
  </section>
);
