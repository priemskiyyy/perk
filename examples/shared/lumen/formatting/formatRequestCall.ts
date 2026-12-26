import { formatSubject } from "examples/shared/lumen/formatting/formatSubject";
import type { NetworkRequest } from "examples/shared/lumen/types/NetworkRequest";

export const formatRequestCall = ({ call }: NetworkRequest) => {
  if (call.kind === "read") {
    return { method: "GET", path: "/api/entitlements", detail: call.mode };
  }

  return {
    method: "POST",
    path: "/api/session",
    detail: `to ${formatSubject(call.to)}`,
  };
};
