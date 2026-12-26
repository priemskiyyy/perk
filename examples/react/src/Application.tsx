import { PerkDevtools } from "@priemskiyyy/perk-devtools/react";
import { PerkProvider } from "@priemskiyyy/perk-react";
import type React from "react";
import { useState } from "react";

import { createLumenRuntime } from "examples/shared/lumen/runtime/createLumenRuntime";
import type { AccountId } from "examples/shared/lumen/types/AccountId";
import type { EntitlementBackend } from "examples/shared/lumen/types/EntitlementBackend";
import type { LumenRuntime } from "examples/shared/lumen/types/LumenRuntime";
import { getRapidSwitches } from "examples/shared/lumen/utils/getRapidSwitches";
import { AccessPanel } from "src/components/Access/AccessPanel";
import { SubjectPanel } from "src/components/Accounts/SubjectPanel";
import { SwitchesPanel } from "src/components/Accounts/SwitchesPanel";
import { EvidencePanel } from "src/components/Evidence/EvidencePanel";
import { GrantsPanel } from "src/components/Evidence/GrantsPanel";
import { Footer } from "src/components/Footer/Footer";
import { Header } from "src/components/Header/Header";
import { Hero } from "src/components/Hero/Hero";
import { LabPanel } from "src/components/Lab/LabPanel";
import { NetworkPanel } from "src/components/Lab/NetworkPanel";
import { LumenApp } from "src/components/Lumen/LumenApp";
import { Section } from "src/components/Section/Section";
import { TimelinePanel } from "src/components/Timeline/TimelinePanel";

type ApplicationProps = {
  account: AccountId | null;
  backend: EntitlementBackend;
  runtime: LumenRuntime;
};

export const Application: React.FunctionComponent<ApplicationProps> = ({
  account: initialAccount,
  backend,
  runtime: initialRuntime,
}) => {
  const [account, setAccount] = useState(initialAccount);
  const [runtime, setRuntime] = useState(initialRuntime);

  const handleAccountSelect = (next: AccountId | null) => {
    setAccount(next);
    runtime.switchAccount(next);
  };

  const handleRapidSwitchPress = () => {
    for (const next of getRapidSwitches(account)) {
      handleAccountSelect(next);
    }
  };

  const handleBuyPress = () => {
    backend.purchase("pro");
    runtime.refresh();
  };

  const handleTrialPress = () => {
    backend.startTrial("pro");
    runtime.refresh();
  };

  const handleRestartPress = () => {
    runtime.dispose();

    const next = createLumenRuntime({ backend });

    next.start(account);
    setRuntime(next);
  };

  return (
    <PerkProvider perk={runtime.perk}>
      <Header />
      <main className="mx-auto flex max-w-7xl flex-col gap-16 px-4 py-8 sm:px-6">
        <Hero />
        <Section
          id="app"
          hint="Switch from Ada to Grace. Film, Noir and HD read as checking while the switch runs, never as locked, then show Grace's free plan. Buy Lumen Pro as Grace, and it unlocks once your API says so."
        >
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <LumenApp
              account={account}
              onAccountSelect={handleAccountSelect}
              onBuyPress={handleBuyPress}
              onTrialPress={handleTrialPress}
            />
            <AccessPanel />
          </div>
        </Section>
        <Section
          id="accounts"
          hint="Press Switch three times fast. Only the last switch reaches your API; the first two end as Superseded, and none of their access is ever shown."
        >
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <SubjectPanel backend={backend} account={account} />
            <SwitchesPanel
              runtime={runtime}
              onRapidSwitchPress={handleRapidSwitchPress}
            />
          </div>
        </Section>
        <Section
          id="evidence"
          hint="Sign in as Grace and start the 20 second trial. Perk schedules one read for when it ends, and Lumen Pro turns back to denied only when your API says it has."
        >
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <EvidencePanel now={runtime.now} onRefreshPress={runtime.refresh} />
            <GrantsPanel
              backend={backend}
              now={runtime.now}
              onTrialPress={handleTrialPress}
            />
          </div>
        </Section>
        <Section
          id="lab"
          hint="Take your API offline, then refresh. The refresh fails and the access you had stays. Reload the page: Lumen opens with the last answer, and the evidence says cache. Then switch its session behind Perk's back and refresh: the answer is another account's, so access turns unknown."
        >
          <div className="grid gap-3 xl:grid-cols-2">
            <LabPanel backend={backend} />
            <NetworkPanel backend={backend} />
          </div>
        </Section>
        <Section
          id="timeline"
          hint="Sign out, then sign in as Ada. The timeline shows access cleared before your API is called, and the new answer arriving in one commit."
        >
          <TimelinePanel
            runtime={runtime}
            onRefreshPress={runtime.refresh}
            onRestartPress={handleRestartPress}
            onDisposePress={runtime.dispose}
          />
        </Section>
      </main>
      <Footer />
      <PerkDevtools perk={runtime.perk} />
    </PerkProvider>
  );
};
