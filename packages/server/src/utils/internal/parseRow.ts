import type { AccessRow } from "src/types/AccessRow";
import type { ToldState } from "src/types/ToldState";
import { isKeyOf } from "src/utils/common/isKeyOf";
import { isRecord } from "src/utils/common/isRecord";
import { isHeld } from "src/utils/internal/isHeld";
import { reviveDates } from "src/utils/internal/reviveDates";

const TOLD: Readonly<Record<ToldState, true>> = {
  open: true,
  trouble: true,
  closed: true,
};

const isSource = (source: unknown) =>
  isRecord(source) &&
  Array.isArray(source["held"]) &&
  source["held"].every(isHeld) &&
  typeof source["asked"] === "number" &&
  typeof source["sold"] === "string";

const isTold = (told: unknown) =>
  told === null ||
  (isRecord(told) &&
    Object.values(told).every((state) => isKeyOf(TOLD, state)));

const isRow = (row: unknown): row is AccessRow =>
  isRecord(row) &&
  isRecord(row["sources"]) &&
  Object.values(row["sources"]).every(isSource) &&
  isTold(row["told"]);

export const parseRow = (text: string): AccessRow => {
  const row: unknown = JSON.parse(text, reviveDates);

  if (!isRow(row)) {
    throw new Error("This version of perk-server cannot read a saved row.");
  }

  return row;
};
