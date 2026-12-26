import type React from "react";

import { REQUEST_LABELS } from "examples/shared/lumen/constants/labels";
import { formatDuration } from "examples/shared/lumen/formatting/formatDuration";
import { formatRequestCall } from "examples/shared/lumen/formatting/formatRequestCall";
import { formatSubject } from "examples/shared/lumen/formatting/formatSubject";
import type { NetworkRequest } from "examples/shared/lumen/types/NetworkRequest";
import { REQUEST_TONES } from "examples/shared/ui/constants/tones";
import { Badge } from "src/components/Badge/Badge";

type NetworkRowProps = { request: NetworkRequest };

export const NetworkRow: React.FunctionComponent<NetworkRowProps> = ({
  request,
}) => {
  const { method, path, detail } = formatRequestCall(request);

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2.5">
      <span className="flex min-w-0 flex-col">
        <span className="font-mono wrap-anywhere">
          <span className="font-semibold">{method}</span> {path}
        </span>
        <span className="font-mono text-xs wrap-anywhere text-stone-500">
          {detail} · session {formatSubject(request.subject)}
        </span>
      </span>
      <Badge tone={REQUEST_TONES[request.outcome]}>
        {REQUEST_LABELS[request.outcome]}
      </Badge>
      <span className="w-16 text-right font-mono text-stone-500 tabular-nums">
        {formatDuration(request.duration)}
      </span>
    </li>
  );
};
