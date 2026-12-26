import { PerkError } from "@priemskiyyy/perk";

export const createConfigurationError = (message: string) =>
  new PerkError({ code: "INVALID_CONFIGURATION", message });
