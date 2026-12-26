import { PerkError } from "@priemskiyyy/perk";

export const getMissingProviderError = () =>
  new PerkError({
    code: "INVALID_CONFIGURATION",
    message:
      "Perk composables that take a name must be used within a PerkProvider. Pass the handle instead to use them without one.",
  });
