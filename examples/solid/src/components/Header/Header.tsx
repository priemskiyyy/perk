import type { Component } from "solid-js";

import { ICONS } from "examples/shared/ui/constants/icons";
import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
import { Badge } from "src/components/Badge/Badge";
import { PerkStatusBadge } from "src/components/Badge/PerkStatusBadge";
import { BaseIcon } from "src/components/BaseIcon/BaseIcon";
import { IconTile } from "src/components/IconTile/IconTile";

const handleResetPress = () => {
  window.location.reload();
};

export const Header: Component = () => (
  <header class="sticky top-0 z-20 border-b border-stone-200/70 bg-stone-50/80 backdrop-blur dark:border-stone-800 dark:bg-stone-950/70">
    <div class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
      <div class="mr-auto flex min-w-0 items-center gap-2">
        <IconTile src={ICONS.aperture} size="small" />
        <h1 class="text-lg font-semibold">Lumen</h1>
        <PerkStatusBadge />
        <Badge tone="neutral">Solid</Badge>
      </div>
      <button
        type="button"
        onClick={handleResetPress}
        class={buttonStyles({ variant: "ghost", size: "small" })}
      >
        <BaseIcon src={ICONS.arrowCounterClockwise} size="small" />
        Reset demo
      </button>
    </div>
  </header>
);
