import type { EntitlementAccess } from "@priemskiyyy/perk";
import clsx from "clsx";
import type React from "react";

import { ACCESS_ICONS } from "src/utils/constants/icons";

type AccessIconProps = { access: EntitlementAccess };

export const AccessIcon: React.FunctionComponent<AccessIconProps> = ({
  access,
}) => {
  const AccessGlyph = ACCESS_ICONS[access];

  return (
    <AccessGlyph
      aria-hidden="true"
      size={12}
      weight="bold"
      className={clsx({ "animate-spin": access === "unknown" })}
    />
  );
};
