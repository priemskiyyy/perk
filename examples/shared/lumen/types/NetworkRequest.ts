export type NetworkRequest = {
  id: number;
  call:
    | { kind: "read"; mode: "normal" | "refresh" }
    | { kind: "switch"; to: string };
  subject: string;
  outcome: "accepted" | "failed" | "aborted";
  duration: number;
  at: number;
};
