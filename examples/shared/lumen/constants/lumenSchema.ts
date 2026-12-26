import { entitlement, limit } from "@priemskiyyy/perk";

export const LUMEN_SCHEMA = {
  pro: entitlement(),
  exports: entitlement({ key: "hd_exports" }),
  albums: limit({ key: "max_albums" }),
};
