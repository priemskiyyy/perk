import { entitlement, limit } from "@priemskiyyy/perk";

export const schema = {
  filters: entitlement(),
  hdExport: entitlement(),
  albums: limit(),
};
