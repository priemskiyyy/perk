<script lang="ts">
  import { setPerk } from "@priemskiyyy/perk-svelte";
  import { INITIAL_ACCOUNT } from "examples/shared/lumen/constants/accounts";
  import type { AccountId } from "examples/shared/lumen/types/AccountId";
  import type { EntitlementBackend } from "examples/shared/lumen/types/EntitlementBackend";
  import type { LumenRuntime } from "examples/shared/lumen/types/LumenRuntime";
  import AccessPanel from "src/components/Access/AccessPanel.svelte";
  import Devtools from "src/components/Devtools/Devtools.svelte";
  import Header from "src/components/Header/Header.svelte";
  import LumenApp from "src/components/Lumen/LumenApp.svelte";

  type Props = { backend: EntitlementBackend; runtime: LumenRuntime };

  let { backend, runtime }: Props = $props();

  let account = $state<AccountId | null>(INITIAL_ACCOUNT);

  setPerk(() => runtime.perk);

  const handleAccountSelect = (next: AccountId | null) => {
    account = next;
    runtime.switchAccount(next);
  };

  const handleBuyPress = () => {
    backend.purchase("pro");
    runtime.refresh();
  };

  const handleTrialPress = () => {
    backend.startTrial("pro");
    runtime.refresh();
  };
</script>

<Header />
<main class="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6">
  <div class="flex max-w-3xl flex-col gap-2">
    <h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">
      Lumen on Svelte
    </h2>
    <p class="text-base text-stone-600 dark:text-stone-400">
      The photo editor from the React example, written with Svelte stores.
      Switch accounts, and every gated feature reads as checking until your API
      answers for the new one. The Perk button in the corner opens the devtools
      over the same Perk.
    </p>
  </div>
  <div class="grid items-start gap-4 lg:grid-cols-2">
    <LumenApp
      {account}
      onAccountSelect={handleAccountSelect}
      onBuyPress={handleBuyPress}
      onTrialPress={handleTrialPress}
    />
    <AccessPanel />
  </div>
</main>
<Devtools perk={runtime.perk} />
