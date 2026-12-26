import { Sparkle } from "@phosphor-icons/react";
import { useEntitlement } from "@priemskiyyy/perk-react";
import clsx from "clsx";
import type React from "react";
import { useState } from "react";

import { ACCOUNTS } from "examples/shared/lumen/constants/accounts";
import { FILTERS } from "examples/shared/lumen/constants/filters";
import { PLAN_LABELS } from "examples/shared/lumen/constants/labels";
import type { AccountId } from "examples/shared/lumen/types/AccountId";
import type { FilterId } from "examples/shared/lumen/types/FilterId";
import { CARD_CLASS_NAME } from "examples/shared/ui/styles/cardStyles";
import { AccountSwitcher } from "src/components/Lumen/AccountSwitcher";
import { AlbumActions } from "src/components/Lumen/AlbumActions";
import { ExportActions } from "src/components/Lumen/ExportActions";
import { FilterPicker } from "src/components/Lumen/FilterPicker";
import { PhotoPreview } from "src/components/Lumen/PhotoPreview";
import { StatusBar } from "src/components/Lumen/StatusBar";
import { UpgradeCard } from "src/components/Lumen/UpgradeCard";

type LumenAppProps = {
  account: AccountId | null;
  onAccountSelect: (account: AccountId | null) => void;
  onBuyPress: () => void;
  onTrialPress: () => void;
};

const AccountName: React.FunctionComponent<{ account: AccountId | null }> = ({
  account,
}) => {
  if (account === null) {
    return <span className="text-sm text-stone-500">Guest</span>;
  }

  const { name, plan } = ACCOUNTS[account];

  return (
    <span className="text-sm font-semibold">
      {name}{" "}
      <span className="font-normal text-stone-500">
        · {PLAN_LABELS[plan]} plan
      </span>
    </span>
  );
};

export const LumenApp: React.FunctionComponent<LumenAppProps> = ({
  account,
  onAccountSelect,
  onBuyPress,
  onTrialPress,
}) => {
  const [filter, setFilter] = useState<FilterId>("original");
  const pro = useEntitlement("pro");

  const shown =
    FILTERS[filter].requires === null || pro === "granted"
      ? filter
      : "original";

  return (
    <section
      aria-label="Lumen"
      className={clsx("min-w-0 overflow-hidden", CARD_CLASS_NAME)}
    >
      <header className="flex flex-wrap items-center gap-3 border-b border-stone-200 px-4 py-3 dark:border-stone-800">
        <AccountName account={account} />
        <div className="ml-auto">
          <AccountSwitcher
            account={account}
            onAccountSelect={onAccountSelect}
          />
        </div>
      </header>
      <p className="flex items-center gap-2 border-b border-teal-200/70 bg-teal-50/80 px-4 py-2 text-sm text-teal-900 dark:border-teal-900/40 dark:bg-teal-950/30 dark:text-teal-200">
        <Sparkle
          aria-hidden="true"
          size={16}
          weight="duotone"
          className="shrink-0"
        />
        Every feature here asks Perk before it unlocks.
      </p>
      <div className="flex flex-col gap-4 p-4">
        <PhotoPreview filter={shown} />
        <FilterPicker filter={shown} onFilterSelect={setFilter} />
        <ExportActions />
        <AlbumActions />
        {pro === "denied" ? (
          <UpgradeCard onBuyPress={onBuyPress} onTrialPress={onTrialPress} />
        ) : null}
      </div>
      <StatusBar />
    </section>
  );
};
