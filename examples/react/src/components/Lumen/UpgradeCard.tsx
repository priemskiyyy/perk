import { Crown, HourglassMedium, ShoppingCart } from "@phosphor-icons/react";
import type React from "react";

import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
import { IconTile } from "src/components/IconTile/IconTile";

type UpgradeCardProps = { onBuyPress: () => void; onTrialPress: () => void };

export const UpgradeCard: React.FunctionComponent<UpgradeCardProps> = ({
  onBuyPress,
  onTrialPress,
}) => (
  <div
    role="region"
    aria-label="Upgrade"
    className="flex flex-col gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-4 dark:border-teal-900/60 dark:bg-teal-950/30"
  >
    <div className="flex items-start gap-3">
      <IconTile icon={Crown} size="small" />
      <div className="flex flex-col gap-0.5">
        <p className="text-sm font-semibold">
          Unlock Film, Noir and more albums
        </p>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          Your API says this account has no Lumen Pro. Buying it or starting a
          trial changes that answer, and Perk reads it again.
        </p>
      </div>
    </div>
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={onBuyPress}
        className={buttonStyles({ variant: "primary", size: "small" })}
      >
        <ShoppingCart aria-hidden="true" size={14} weight="bold" />
        Buy Lumen Pro
      </button>
      <button
        type="button"
        onClick={onTrialPress}
        className={buttonStyles({ size: "small" })}
      >
        <HourglassMedium aria-hidden="true" size={14} weight="bold" />
        Start a 20 s trial
      </button>
    </div>
  </div>
);
