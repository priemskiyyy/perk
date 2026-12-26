import { Fingerprint } from "@phosphor-icons/react";
import { usePerk } from "@priemskiyyy/perk-react";
import type React from "react";

import { formatAccount } from "examples/shared/lumen/formatting/formatAccount";
import { formatSubject } from "examples/shared/lumen/formatting/formatSubject";
import type { AccountId } from "examples/shared/lumen/types/AccountId";
import type { EntitlementBackend } from "examples/shared/lumen/types/EntitlementBackend";
import { Badge } from "src/components/Badge/Badge";
import { PerkStatusBadge } from "src/components/Badge/PerkStatusBadge";
import { Fact } from "src/components/Fact/Fact";
import { Panel } from "src/components/Panel/Panel";
import { useObservable } from "src/hooks/useObservable";

type SubjectPanelProps = {
  backend: EntitlementBackend;
  account: AccountId | null;
};

export const SubjectPanel: React.FunctionComponent<SubjectPanelProps> = ({
  backend,
  account,
}) => {
  const perk = usePerk();
  const session = useObservable(backend.session);
  const diagnostics = useObservable(perk.diagnostics);
  const inStep = session.id === account;

  return (
    <Panel
      title="Subject"
      icon={Fingerprint}
      shows="Who each side thinks is signed in. Perk publishes access only for the subject its last read proved."
      aside={
        <Badge tone={inStep ? "positive" : "warning"}>
          {inStep ? "In step" : "Out of step"}
        </Badge>
      }
    >
      <dl className="grid gap-2 sm:grid-cols-2">
        <Fact term="The app signed in" hint="What the account switcher chose.">
          {formatAccount(account)}
        </Fact>
        <Fact term="Your API's session" hint="Who the API answers for.">
          {formatSubject(session.key)}
        </Fact>
        <Fact
          term="Perk's subject"
          hint="From perk.diagnostics, which names no user."
        >
          {diagnostics.identity?.kind ?? "none"}
        </Fact>
        <Fact term="Perk's status" hint="What the last operation left.">
          <PerkStatusBadge />
        </Fact>
      </dl>
    </Panel>
  );
};
