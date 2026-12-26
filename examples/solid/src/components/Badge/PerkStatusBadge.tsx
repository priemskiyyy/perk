import { usePerkStatus } from "@priemskiyyy/perk-solid";
import type { Component } from "solid-js";

import { formatPerkStatus } from "examples/shared/lumen/formatting/formatPerkStatus";
import { PERK_STATUS_TONES } from "examples/shared/ui/constants/tones";
import { dotStyles } from "examples/shared/ui/styles/dotStyles";
import { Badge } from "src/components/Badge/Badge";

export const PerkStatusBadge: Component = () => {
  const status = usePerkStatus();
  const tone = () => PERK_STATUS_TONES[status().state];

  return (
    <Badge tone={tone()}>
      <span aria-hidden="true" class={dotStyles({ tone: tone() })} />
      {formatPerkStatus(status())}
    </Badge>
  );
};
