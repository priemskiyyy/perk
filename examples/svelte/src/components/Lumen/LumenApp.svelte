<script lang="ts">
  import { entitlementStore } from "@priemskiyyy/perk-svelte";
  import { ACCOUNTS } from "examples/shared/lumen/constants/accounts";
  import { FILTERS } from "examples/shared/lumen/constants/filters";
  import { PLAN_LABELS } from "examples/shared/lumen/constants/labels";
  import type { AccountId } from "examples/shared/lumen/types/AccountId";
  import type { FilterId } from "examples/shared/lumen/types/FilterId";
  import { ICONS } from "examples/shared/ui/constants/icons";
  import { CARD_CLASS_NAME } from "examples/shared/ui/styles/cardStyles";
  import BaseIcon from "src/components/BaseIcon/BaseIcon.svelte";
  import AccountSwitcher from "src/components/Lumen/AccountSwitcher.svelte";
  import ExportActions from "src/components/Lumen/ExportActions.svelte";
  import FilterPicker from "src/components/Lumen/FilterPicker.svelte";
  import PhotoPreview from "src/components/Lumen/PhotoPreview.svelte";
  import StatusBar from "src/components/Lumen/StatusBar.svelte";
  import UpgradeCard from "src/components/Lumen/UpgradeCard.svelte";

  type Props = {
    account: AccountId | null;
    onAccountSelect: (account: AccountId | null) => void;
    onBuyPress: () => void;
    onTrialPress: () => void;
  };

  let { account, onAccountSelect, onBuyPress, onTrialPress }: Props = $props();

  const pro = entitlementStore("pro");

  let filter = $state<FilterId>("original");

  const shown = $derived<FilterId>(
    FILTERS[filter].requires === null || $pro === "granted"
      ? filter
      : "original",
  );
</script>

<section
  aria-label="Lumen"
  class={["min-w-0 overflow-hidden", CARD_CLASS_NAME]}
>
  <header
    class="flex flex-wrap items-center gap-3 border-b border-stone-200 px-4 py-3 dark:border-stone-800"
  >
    {#if account === null}
      <span class="text-sm text-stone-500">Guest</span>
    {:else}
      <span class="text-sm font-semibold">
        {ACCOUNTS[account].name}
        <span class="font-normal text-stone-500">
          · {PLAN_LABELS[ACCOUNTS[account].plan]} plan
        </span>
      </span>
    {/if}
    <div class="ml-auto">
      <AccountSwitcher {account} {onAccountSelect} />
    </div>
  </header>
  <p
    class="flex items-center gap-2 border-b border-teal-200/70 bg-teal-50/80 px-4 py-2 text-sm text-teal-900 dark:border-teal-900/40 dark:bg-teal-950/30 dark:text-teal-200"
  >
    <BaseIcon src={ICONS.sparkle} size="regular" />
    Every feature here asks Perk before it unlocks.
  </p>
  <div class="flex flex-col gap-4 p-4">
    <PhotoPreview filter={shown} />
    <FilterPicker filter={shown} onFilterSelect={(next) => (filter = next)} />
    <ExportActions />
    {#if $pro === "denied"}
      <UpgradeCard {onBuyPress} {onTrialPress} />
    {/if}
  </div>
  <StatusBar />
</section>
