import { PerkDevtools } from "@priemskiyyy/perk-devtools/solid";
import { PerkProvider } from "@priemskiyyy/perk-solid";
import { createSignal } from "solid-js";
import type { Component } from "solid-js";

import { INITIAL_ACCOUNT } from "examples/shared/lumen/constants/accounts";
import type { AccountId } from "examples/shared/lumen/types/AccountId";
import type { EntitlementBackend } from "examples/shared/lumen/types/EntitlementBackend";
import type { LumenRuntime } from "examples/shared/lumen/types/LumenRuntime";
import { AccessPanel } from "src/components/Access/AccessPanel";
import { Header } from "src/components/Header/Header";
import { LumenApp } from "src/components/Lumen/LumenApp";

type ApplicationProps = {
  backend: EntitlementBackend;
  runtime: LumenRuntime;
};

export const Application: Component<ApplicationProps> = (props) => {
  const [account, setAccount] = createSignal<AccountId | null>(INITIAL_ACCOUNT);

  const handleAccountSelect = (next: AccountId | null) => {
    setAccount(next);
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

  return (
    <PerkProvider perk={props.runtime.perk}>
      <Header />
      <main class="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6">
        <div class="flex max-w-3xl flex-col gap-2">
          <h2 class="text-2xl font-semibold tracking-tight sm:text-3xl">
            Lumen on Solid
          </h2>
          <p class="text-base leading-relaxed text-stone-600 dark:text-stone-400">
            The photo editor from the React example, written with Solid
            accessors. Switch accounts, and every gated feature reads as
            checking until your API answers for the new one. The Perk button in
            the corner opens the devtools over the same Perk.
          </p>
        </div>
        <div class="grid items-start gap-4 lg:grid-cols-2">
          <LumenApp
            account={account()}
            onAccountSelect={handleAccountSelect}
            onBuyPress={handleBuyPress}
            onTrialPress={handleTrialPress}
          />
          <AccessPanel />
        </div>
      </main>
      <PerkDevtools perk={props.runtime.perk} />
    </PerkProvider>
  );
};
