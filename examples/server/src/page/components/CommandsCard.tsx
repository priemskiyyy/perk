import { CopyIcon } from "@phosphor-icons/react";
import type React from "react";

import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
import { Card } from "src/page/components/Card";
import { PEOPLE } from "src/people";
import type { PersonId } from "src/types/PersonId";

type CommandsCardProps = { person: PersonId };

const listCommands = (person: PersonId) => [
  `perk play ${person} buy pro --at web`,
  `perk play ${person} payment.fail`,
  `perk play ${person} payment.giveUp`,
  `perk play ${person} subscription.cancel`,
  `perk play team:${PEOPLE[person].team} buy studio`,
  `perk why ${person} team:${PEOPLE[person].team}`,
];

const handleCopyPress = (command: string) => {
  navigator.clipboard.writeText(`pnpm exec ${command}`).catch(reportError);
};

export const CommandsCard: React.FunctionComponent<CommandsCardProps> = ({
  person,
}) => (
  <Card
    title="Let something happen"
    hint="Run one in examples/server, and watch this page. Your server gets a signed webhook, and no shop is asked."
  >
    <ul aria-label="Commands" className="flex flex-col gap-1">
      {listCommands(person).map((command) => (
        <li key={command} className="flex items-center gap-2">
          <code className="min-w-0 flex-1 font-mono text-xs wrap-anywhere">
            {command}
          </code>
          <button
            type="button"
            aria-label={`Copy ${command}`}
            onClick={() => handleCopyPress(command)}
            className={buttonStyles({ variant: "ghost", size: "small" })}
          >
            <CopyIcon aria-hidden="true" size={14} />
          </button>
        </li>
      ))}
    </ul>
  </Card>
);
