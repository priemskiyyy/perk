import { PerkError } from "@priemskiyyy/perk";

export const getMissingProviderError = () =>
  new PerkError({
    code: "INVALID_CONFIGURATION",
    message:
      "Perk stores that take a name must be created below a component that calls setPerk(). Pass the handle instead to use them without one.",
  });
