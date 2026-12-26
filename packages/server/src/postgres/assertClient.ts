import { createConfigurationError } from "src/utils/internal/createConfigurationError";

export const assertClient = (client: object, method: string) => {
  if (typeof Reflect.get(client, method) === "function") {
    return;
  }

  throw createConfigurationError(
    "Perk and Relay save in one transaction, so both stores need the same client. This transaction is one of another client.",
  );
};
