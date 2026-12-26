import { useEntitlement } from "@priemskiyyy/perk-solid";
import { createSignal, Show } from "solid-js";
import type { Component } from "solid-js";

import { ACCOUNTS } from "examples/shared/lumen/constants/accounts";
import { FILTERS } from "examples/shared/lumen/constants/filters";
import { PLAN_LABELS } from "examples/shared/lumen/constants/labels";
import type { AccountId } from "examples/shared/lumen/types/AccountId";
import type { FilterId } from "examples/shared/lumen/types/FilterId";
import { ICONS } from "examples/shared/ui/constants/icons";
import { CARD_CLASS_NAME } from "examples/shared/ui/styles/cardStyles";
import { BaseIcon } from "src/components/BaseIcon/BaseIcon";
import { AccountSwitcher } from "src/components/Lumen/AccountSwitcher";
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

export const LumenApp: Component<LumenAppProps> = (props) => {
  const [filter, setFilter] = createSignal<FilterId>("original");
  const pro = useEntitlement("pro");

  const shown = (): FilterId =>
    FILTERS[filter()].requires === null || pro() === "granted"
      ? filter()
      : "original";

  const signedIn = () => {
    const { account } = props;

    return account === null ? null : ACCOUNTS[account];
  };

  return (
    <section
      aria-label="Lumen"
      class={`min-w-0 overflow-hidden ${CARD_CLASS_NAME}`}
    >
      <header class="flex flex-wrap items-center gap-3 border-b border-stone-200 px-4 py-3 dark:border-stone-800">
        <Show
          when={signedIn()}
          fallback={<span class="text-sm text-stone-500">Guest</span>}
        >
          {(account) => (
            <span class="text-sm font-semibold">
              {account().name}{" "}
              <span class="font-normal text-stone-500">
                · {PLAN_LABELS[account().plan]} plan
              </span>
            </span>
          )}
        </Show>
        <div class="ml-auto">
          <AccountSwitcher
            account={props.account}
            onAccountSelect={props.onAccountSelect}
          />
        </div>
      </header>
      <p class="flex items-center gap-2 border-b border-teal-200/70 bg-teal-50/80 px-4 py-2 text-sm text-teal-900 dark:border-teal-900/40 dark:bg-teal-950/30 dark:text-teal-200">
        <BaseIcon src={ICONS.sparkle} size="regular" />
        Every feature here asks Perk before it unlocks.
      </p>
      <div class="flex flex-col gap-4 p-4">
        <PhotoPreview filter={shown()} />
        <FilterPicker filter={shown()} onFilterSelect={setFilter} />
        <ExportActions />
        <Show when={pro() === "denied"}>
          <UpgradeCard
            onBuyPress={props.onBuyPress}
            onTrialPress={props.onTrialPress}
          />
        </Show>
      </div>
      <StatusBar />
    </section>
  );
};
