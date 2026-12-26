import { ACCOUNT_IDS } from "examples/shared/lumen/constants/accounts";
import type { KeptSession } from "examples/shared/lumen/types/KeptSession";
import type { TextStorage } from "examples/shared/lumen/types/TextStorage";

const isKeptSession = (value: unknown): value is KeptSession =>
  typeof value === "object" &&
  value !== null &&
  "account" in value &&
  "offline" in value &&
  (value.account === null || ACCOUNT_IDS.some((id) => id === value.account)) &&
  typeof value.offline === "boolean";

export const readKeptSession = (storage: TextStorage): KeptSession | null => {
  const text = storage.read();

  if (text === null) {
    return null;
  }

  const session: unknown = JSON.parse(text);

  return isKeptSession(session) ? session : null;
};
