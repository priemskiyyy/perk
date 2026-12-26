import { Lightning, UserSwitch } from "@phosphor-icons/react";
import type React from "react";

import type { LumenRuntime } from "examples/shared/lumen/types/LumenRuntime";
import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
import { SwitchRow } from "src/components/Accounts/SwitchRow";
import { EmptyState } from "src/components/EmptyState/EmptyState";
import { Panel } from "src/components/Panel/Panel";
import { useObservable } from "src/hooks/useObservable";

type SwitchesPanelProps = {
  runtime: LumenRuntime;
  onRapidSwitchPress: () => void;
};

export const SwitchesPanel: React.FunctionComponent<SwitchesPanelProps> = ({
  runtime,
  onRapidSwitchPress,
}) => {
  const switches = useObservable(runtime.switches);

  return (
    <Panel
      title="Switches"
      icon={UserSwitch}
      shows="Every perk.identity() call, newest first. Only the latest one reaches your API; the ones it replaced end as Superseded."
      aside={
        <button
          type="button"
          onClick={onRapidSwitchPress}
          className={buttonStyles({ size: "small" })}
        >
          <Lightning aria-hidden="true" size={14} weight="bold" />
          Switch three times fast
        </button>
      }
    >
      {switches.length === 0 ? (
        <EmptyState
          icon={UserSwitch}
          title="No switches yet"
          description="Pick another account in Lumen, or switch three times fast."
        />
      ) : (
        <ol
          aria-label="Switches"
          className="flex max-h-[28rem] flex-col divide-y divide-stone-200/70 overflow-y-auto dark:divide-stone-800"
        >
          {switches.map((attempt) => (
            <SwitchRow key={attempt.id} attempt={attempt} />
          ))}
        </ol>
      )}
    </Panel>
  );
};
