import {
  Bug,
  Detective,
  Flask,
  Receipt,
  WifiSlash,
} from "@phosphor-icons/react";
import clsx from "clsx";
import type React from "react";

import type { EntitlementBackend } from "examples/shared/lumen/types/EntitlementBackend";
import { CARD_CLASS_NAME } from "examples/shared/ui/styles/cardStyles";
import { LabControl } from "src/components/Lab/LabControl";
import { LabField } from "src/components/Lab/LabField";
import { SegmentedControl } from "src/components/SegmentedControl/SegmentedControl";
import { useObservable } from "src/hooks/useObservable";
import { LATENCY_OPTIONS } from "src/utils/constants/labOptions";

type LabPanelProps = { backend: EntitlementBackend };

export const LabPanel: React.FunctionComponent<LabPanelProps> = ({
  backend,
}) => {
  const state = useObservable(backend.state);

  return (
    <section
      aria-label="Lab"
      className={clsx(
        "flex h-full min-w-0 flex-col gap-5 border-dashed p-5",
        CARD_CLASS_NAME,
      )}
    >
      <h3 className="flex items-center gap-2 text-base font-semibold tracking-tight text-stone-800 dark:text-stone-200">
        <Flask
          aria-hidden="true"
          size={18}
          weight="duotone"
          className="text-teal-600 dark:text-teal-400"
        />
        Lab
      </h3>
      <LabField label="API latency">
        <SegmentedControl
          label="API latency"
          options={LATENCY_OPTIONS}
          value={state.latency}
          onSelect={backend.setLatency}
        />
      </LabField>
      <ul className="grid gap-3 sm:grid-cols-2">
        <LabControl
          icon={WifiSlash}
          label="API offline"
          description="Every read and switch answers 503. A failed refresh keeps the access already shown: a failure is never a denial."
          pressed={state.offline}
          onPress={() => backend.setOffline(!state.offline)}
        />
        <LabControl
          icon={Bug}
          label="Fail next request"
          description="The next request answers 503 once. Perk does not retry on its own; the next change or refresh reads again."
          pressed={state.failNext}
          onPress={backend.failNextRequest}
        />
        <LabControl
          icon={Detective}
          label="Switch behind Perk's back"
          description="Your API's session moves to the other account without perk.identity(). The next read proves another subject, so access turns unknown."
          pressed={false}
          onPress={backend.switchBehindPerk}
        />
        <LabControl
          icon={Receipt}
          label="Refund Lumen Pro"
          description="Your API takes Lumen Pro back from this subject. Perk keeps its last answer until it reads again: press Refresh."
          pressed={false}
          onPress={() => backend.refund("pro")}
        />
      </ul>
      <p className="text-sm text-stone-500 dark:text-stone-400">
        8 s outlasts Perk&apos;s 5 s timeout, so reads and switches fail with
        TIMEOUT. A switch that times out still keeps your API busy until it
        answers, so two switches never overlap.
      </p>
    </section>
  );
};
