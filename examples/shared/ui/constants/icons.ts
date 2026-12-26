import aperture from "@phosphor-icons/core/duotone/aperture-duotone.svg?url";
import arrowCounterClockwise from "@phosphor-icons/core/bold/arrow-counter-clockwise-bold.svg?url";
import arrowsClockwise from "@phosphor-icons/core/bold/arrows-clockwise-bold.svg?url";
import checkCircle from "@phosphor-icons/core/bold/check-circle-bold.svg?url";
import circleNotch from "@phosphor-icons/core/bold/circle-notch-bold.svg?url";
import crown from "@phosphor-icons/core/duotone/crown-duotone.svg?url";
import downloadSimple from "@phosphor-icons/core/bold/download-simple-bold.svg?url";
import fingerprint from "@phosphor-icons/core/duotone/fingerprint-duotone.svg?url";
import hourglassMedium from "@phosphor-icons/core/bold/hourglass-medium-bold.svg?url";
import lockSimple from "@phosphor-icons/core/bold/lock-simple-bold.svg?url";
import question from "@phosphor-icons/core/bold/question-bold.svg?url";
import shieldCheck from "@phosphor-icons/core/duotone/shield-check-duotone.svg?url";
import shoppingCart from "@phosphor-icons/core/bold/shopping-cart-bold.svg?url";
import signOut from "@phosphor-icons/core/duotone/sign-out-duotone.svg?url";
import sparkle from "@phosphor-icons/core/duotone/sparkle-duotone.svg?url";

import type { EntitlementAccess } from "@priemskiyyy/perk";

export const ICONS = {
  aperture,
  arrowCounterClockwise,
  arrowsClockwise,
  crown,
  downloadSimple,
  fingerprint,
  hourglassMedium,
  lockSimple,
  shieldCheck,
  shoppingCart,
  signOut,
  sparkle,
};

export const ACCESS_ICONS: Record<EntitlementAccess, string> = {
  unknown: circleNotch,
  granted: checkCircle,
  denied: lockSimple,
};

export const UNKNOWN_ICON = question;
