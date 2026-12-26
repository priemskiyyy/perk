import type { EntitlementAccess } from "@priemskiyyy/perk";
import type React from "react";

import { ACCESS_LABELS } from "examples/shared/lumen/constants/labels";
import { ACCESS_TONES } from "examples/shared/ui/constants/tones";
import { AccessIcon } from "src/components/Badge/AccessIcon";
import { Badge } from "src/components/Badge/Badge";

type AccessBadgeProps = { access: EntitlementAccess };

export const AccessBadge: React.FunctionComponent<AccessBadgeProps> = ({
  access,
}) => (
  <Badge tone={ACCESS_TONES[access]}>
    <AccessIcon access={access} />
    {ACCESS_LABELS[access]}
  </Badge>
);
