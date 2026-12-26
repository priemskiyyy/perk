import { Eraser, Terminal } from "@phosphor-icons/react";
import type React from "react";

import type { EntitlementBackend } from "examples/shared/lumen/types/EntitlementBackend";
import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
import { EmptyState } from "src/components/EmptyState/EmptyState";
import { NetworkRow } from "src/components/Lab/NetworkRow";
import { Panel } from "src/components/Panel/Panel";
import { useEventLog } from "src/hooks/useEventLog";

type NetworkPanelProps = { backend: EntitlementBackend };

export const NetworkPanel: React.FunctionComponent<NetworkPanelProps> = ({
  backend,
}) => {
  const requests = useEventLog(backend.requests);

  return (
    <Panel
      title="Network"
      icon={Terminal}
      shows="What your API received from the HTTP adapter, newest first: reads of the session's entitlements, and switches of the session."
      aside={
        <button
          type="button"
          disabled={requests.length === 0}
          onClick={backend.requests.clear}
          className={buttonStyles({ size: "small" })}
        >
          <Eraser aria-hidden="true" size={14} weight="bold" />
          Clear
        </button>
      }
    >
      {requests.length === 0 ? (
        <EmptyState
          icon={Terminal}
          title="No requests yet"
          description="Switch accounts or refresh, and each call to your API appears here."
        />
      ) : (
        <ol
          aria-label="Requests"
          className="flex max-h-[28rem] flex-col divide-y divide-stone-200/70 overflow-y-auto text-sm dark:divide-stone-800"
        >
          {requests.map((request) => (
            <NetworkRow key={request.id} request={request} />
          ))}
        </ol>
      )}
    </Panel>
  );
};
