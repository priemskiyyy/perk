import type { ActiveHeld } from "src/types/ActiveHeld";
import type { OpenPlan } from "src/types/OpenPlan";
import { isDate } from "src/utils/common/isDate";
import { isKeyOf } from "src/utils/common/isKeyOf";
import { isRecord } from "src/utils/common/isRecord";

const WAYS: Readonly<Record<ActiveHeld["by"], true>> = {
  purchase: true,
  trial: true,
  family: true,
  gift: true,
};

const THEN: Readonly<Record<NonNullable<ActiveHeld["ends"]>["then"], true>> = {
  renews: true,
  closes: true,
};

const TROUBLES: Readonly<Record<NonNullable<ActiveHeld["trouble"]>, true>> = {
  payment: true,
};

const isEnd = (ends: unknown) =>
  ends === null ||
  (isRecord(ends) && isDate(ends["at"]) && isKeyOf(THEN, ends["then"]));

export const isOpenFacts = (
  value: Readonly<Record<string, unknown>>,
): value is Omit<OpenPlan, "source"> => {
  const { plan, by, ends, trouble, isTest } = value;

  return (
    typeof plan === "string" &&
    isKeyOf(WAYS, by) &&
    isEnd(ends) &&
    (trouble === null || isKeyOf(TROUBLES, trouble)) &&
    typeof isTest === "boolean"
  );
};
