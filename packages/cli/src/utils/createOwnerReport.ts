import type { Answer, Owner } from "@priemskiyyy/perk-server";

import type { Report } from "src/types/Report";

const describeFeature = (answer: Answer["features"][string]) => {
  if (answer.access === "unknown") {
    return "nobody knows";
  }

  if (answer.access === "denied") {
    const { plans } = answer;

    return plans.length === 0
      ? "no, and no plan opens it"
      : `no, and ${plans.join(" or ")} would open it`;
  }

  const by = answer.from === null ? "for everybody" : `by ${answer.from.plan}`;

  if ("limit" in answer) {
    return `${answer.limit}, ${by}`;
  }

  return `yes, ${by}`;
};

export const createOwnerReport = (
  owner: Owner,
  { state, explained }: { state: Answer; explained: readonly string[] },
): Report => {
  const features = Object.entries(state.features);
  const width = Math.max(0, ...features.map(([name]) => name.length));

  return {
    code: state.missing.length === 0 ? 0 : 1,
    lines: [
      ...explained,
      "",
      ...features.map(
        ([name, answer]) => `${name.padEnd(width)}  ${describeFeature(answer)}`,
      ),
    ],
    json: { owner, explained, ...state },
  };
};
