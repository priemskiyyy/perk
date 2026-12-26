<script setup lang="ts">
import { useEntitlement } from "@priemskiyyy/perk-vue";
import { computed, ref } from "vue";

import { ACCOUNTS } from "examples/shared/lumen/constants/accounts";
import { FILTERS } from "examples/shared/lumen/constants/filters";
import { PLAN_LABELS } from "examples/shared/lumen/constants/labels";
import type { AccountId } from "examples/shared/lumen/types/AccountId";
import type { FilterId } from "examples/shared/lumen/types/FilterId";
import { ICONS } from "examples/shared/ui/constants/icons";
import { CARD_CLASS_NAME } from "examples/shared/ui/styles/cardStyles";
import BaseIcon from "src/components/BaseIcon/BaseIcon.vue";
import AccountSwitcher from "src/components/Lumen/AccountSwitcher.vue";
import ExportActions from "src/components/Lumen/ExportActions.vue";
import FilterPicker from "src/components/Lumen/FilterPicker.vue";
import PhotoPreview from "src/components/Lumen/PhotoPreview.vue";
import StatusBar from "src/components/Lumen/StatusBar.vue";
import UpgradeCard from "src/components/Lumen/UpgradeCard.vue";

defineProps<{ account: AccountId | null }>();

const emit = defineEmits<{
  accountSelect: [account: AccountId | null];
  buyPress: [];
  trialPress: [];
}>();

const filter = ref<FilterId>("original");
const pro = useEntitlement("pro");

const shown = computed<FilterId>(() =>
  FILTERS[filter.value].requires === null || pro.value === "granted"
    ? filter.value
    : "original",
);
</script>

<template>
  <section
    aria-label="Lumen"
    class="min-w-0 overflow-hidden"
    :class="CARD_CLASS_NAME"
  >
    <header
      class="flex flex-wrap items-center gap-3 border-b border-stone-200 px-4 py-3 dark:border-stone-800"
    >
      <span v-if="account === null" class="text-sm text-stone-500">Guest</span>
      <span v-else class="text-sm font-semibold">
        {{ ACCOUNTS[account].name }}
        <span class="font-normal text-stone-500">
          · {{ PLAN_LABELS[ACCOUNTS[account].plan] }} plan
        </span>
      </span>
      <div class="ml-auto">
        <AccountSwitcher
          :account="account"
          @select="emit('accountSelect', $event)"
        />
      </div>
    </header>
    <p
      class="flex items-center gap-2 border-b border-teal-200/70 bg-teal-50/80 px-4 py-2 text-sm text-teal-900 dark:border-teal-900/40 dark:bg-teal-950/30 dark:text-teal-200"
    >
      <BaseIcon :src="ICONS.sparkle" size="regular" />
      Every feature here asks Perk before it unlocks.
    </p>
    <div class="flex flex-col gap-4 p-4">
      <PhotoPreview :filter="shown" />
      <FilterPicker :filter="shown" @select="filter = $event" />
      <ExportActions />
      <UpgradeCard
        v-if="pro === 'denied'"
        @buy-press="emit('buyPress')"
        @trial-press="emit('trialPress')"
      />
    </div>
    <StatusBar />
  </section>
</template>
