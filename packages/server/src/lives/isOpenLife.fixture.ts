import type { Life } from "src/adapters/fakeShop.fixture";

const OPEN_UNTIL_THE_END: readonly Life["state"][] = [
  "trial",
  "paid",
  "leaving",
];

export const isRenewing = ({ state, end }: Life) =>
  end !== null && (state === "paid" || state === "trial");

export const isOpenLife = (
  life: Life,
  { now, lateRenewal }: { now: number; lateRenewal: number },
) => {
  const { state, end } = life;

  if (state === "late") {
    return true;
  }

  if (!OPEN_UNTIL_THE_END.includes(state)) {
    return false;
  }

  const patience = isRenewing(life) ? lateRenewal : 0;

  return end === null || now < end.getTime() + patience;
};
