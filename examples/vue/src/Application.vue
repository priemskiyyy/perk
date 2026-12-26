<script setup lang="ts">
import { PerkDevtools } from "@priemskiyyy/perk-devtools/vue";
import { PerkProvider } from "@priemskiyyy/perk-vue";
import { ref } from "vue";

import { INITIAL_ACCOUNT } from "examples/shared/lumen/constants/accounts";
import type { AccountId } from "examples/shared/lumen/types/AccountId";
import type { EntitlementBackend } from "examples/shared/lumen/types/EntitlementBackend";
import type { LumenRuntime } from "examples/shared/lumen/types/LumenRuntime";
import AccessPanel from "src/components/Access/AccessPanel.vue";
import LumenApp from "src/components/Lumen/LumenApp.vue";
import PageHeader from "src/components/PageHeader/PageHeader.vue";

const props = defineProps<{
  backend: EntitlementBackend;
  runtime: LumenRuntime;
}>();

const account = ref<AccountId | null>(INITIAL_ACCOUNT);

const handleAccountSelect = (next: AccountId | null) => {
  account.value = next;
  props.runtime.switchAccount(next);
};

const handleBuyPress = () => {
  props.backend.purchase("pro");
  props.runtime.refresh();
};

const handleTrialPress = () => {
  props.backend.startTrial("pro");
  props.runtime.refresh();
};
</script>

<template>
  <PerkProvider :perk="runtime.perk">
    <PageHeader />
    <main class="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6">
      <div class="flex max-w-3xl flex-col gap-2">
        <h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">
          Lumen on Vue
        </h2>
        <p class="text-base text-stone-600 dark:text-stone-400">
          The photo editor from the React example, written with Vue composables.
          Switch accounts, and every gated feature reads as checking until your
          API answers for the new one. The Perk button in the corner opens the
          devtools over the same Perk.
        </p>
      </div>
      <div class="grid items-start gap-4 lg:grid-cols-2">
        <LumenApp
          :account="account"
          @account-select="handleAccountSelect"
          @buy-press="handleBuyPress"
          @trial-press="handleTrialPress"
        />
        <AccessPanel />
      </div>
    </main>
    <PerkDevtools :perk="runtime.perk" />
  </PerkProvider>
</template>
