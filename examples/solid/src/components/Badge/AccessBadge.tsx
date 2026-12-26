import type { EntitlementAccess } from "@priemskiyyy/perk";
import type { Component } from "solid-js";

import { ACCESS_LABELS } from "examples/shared/lumen/constants/labels";
import { ACCESS_TONES } from "examples/shared/ui/constants/tones";
import { AccessIcon } from "src/components/Badge/AccessIcon";
import { Badge } from "src/components/Badge/Badge";

type AccessBadgeProps = { access: EntitlementAccess };

export const AccessBadge: Component<AccessBadgeProps> = (props) => (
  <Badge tone={ACCESS_TONES[props.access]}>
    <AccessIcon access={props.access} />
    {ACCESS_LABELS[props.access]}
  </Badge>
);
