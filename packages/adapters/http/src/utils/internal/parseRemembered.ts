import type { HttpEntitlement } from "src/types/HttpEntitlement";
import type { Remembered } from "src/types/internal/Remembered";
import { findSnapshotProblem } from "src/utils/internal/findSnapshotProblem";
import { isRecord } from "src/utils/internal/isRecord";

const isRemembered = <TEntitlement extends HttpEntitlement>(
  value: unknown,
): value is Remembered<TEntitlement> =>
  isRecord(value) &&
  typeof value.at === "number" &&
  Array.isArray(value.keys) &&
  value.keys.every((key) => typeof key === "string") &&
  findSnapshotProblem(value.snapshot) === null;

export const parseRemembered = <TEntitlement extends HttpEntitlement>(
  text: string,
): Remembered<TEntitlement> | null => {
  const value: unknown = JSON.parse(text);

  return isRemembered<TEntitlement>(value) ? value : null;
};
