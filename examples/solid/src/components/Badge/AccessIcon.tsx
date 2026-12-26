import type { EntitlementAccess } from "@priemskiyyy/perk";
import type { Component } from "solid-js";

import { ACCESS_ICONS } from "examples/shared/ui/constants/icons";
import { BaseIcon } from "src/components/BaseIcon/BaseIcon";

type AccessIconProps = { access: EntitlementAccess };

export const AccessIcon: Component<AccessIconProps> = (props) => (
  <BaseIcon
    src={ACCESS_ICONS[props.access]}
    size="xsmall"
    classList={{ "animate-spin": props.access === "unknown" }}
  />
);
