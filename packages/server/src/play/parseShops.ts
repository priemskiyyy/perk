import type { Duration } from "@priemskiyyy/relay";

import type { MockPurchase } from "src/types/MockPurchase";
import type { MockState } from "src/types/MockState";
import { isDate } from "src/utils/common/isDate";
import { isKeyOf } from "src/utils/common/isKeyOf";
import { isMaybeDate } from "src/utils/common/isMaybeDate";
import { isRecord } from "src/utils/common/isRecord";

type Shops = Readonly<Record<string, Readonly<Record<string, MockPurchase[]>>>>;

const DATES: ReadonlySet<string> = new Set(["start", "end"]);

const STATES: Readonly<Record<MockState, true>> = {
  paid: true,
  late: true,
  locked: true,
  ended: true,
  refunded: true,
  paused: true,
};

const WAYS: Readonly<Record<NonNullable<MockPurchase["by"]>, true>> = {
  purchase: true,
  trial: true,
  family: true,
};

const reviveDate = (key: string, value: unknown) =>
  DATES.has(key) && typeof value === "string" ? new Date(value) : value;

const isDuration = (value: unknown): value is Duration =>
  typeof value === "string" && /^\d+(\.\d+)?(ms|[smhd])$/.test(value);

const isMaybeFlag = (value: unknown) =>
  value === undefined || typeof value === "boolean";

const isPurchase = (value: unknown): value is MockPurchase => {
  if (!isRecord(value)) {
    return false;
  }

  const { plan, state, start, end, every, by, isLeaving, isTest } = value;

  return (
    typeof plan === "string" &&
    (state === undefined || isKeyOf(STATES, state)) &&
    (start === undefined || isDate(start)) &&
    (end === undefined || isMaybeDate(end)) &&
    (every === undefined || every === null || isDuration(every)) &&
    (by === undefined || isKeyOf(WAYS, by)) &&
    isMaybeFlag(isLeaving) &&
    isMaybeFlag(isTest)
  );
};

const isShop = (shop: unknown) =>
  isRecord(shop) &&
  Object.values(shop).every(
    (purchases) => Array.isArray(purchases) && purchases.every(isPurchase),
  );

const isShops = (shops: unknown): shops is Shops =>
  isRecord(shops) && Object.values(shops).every(isShop);

export const parseShops = (text: string): Shops => {
  const shops: unknown = JSON.parse(text, reviveDate);

  if (!isShops(shops)) {
    throw new Error("It is JSON, but no list of purchases.");
  }

  return shops;
};
