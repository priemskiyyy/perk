export type Contract = {
  tier: string;
  status: "canceled" | "ended" | "running" | "trial" | "unpaid";
  from: Date;
  until: Date;
};
