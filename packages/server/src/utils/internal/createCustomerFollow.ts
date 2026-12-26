import { follow, pick, toText } from "@priemskiyyy/dock";
import type { Follow } from "@priemskiyyy/dock";

import { ANYTHING } from "src/utils/constants/anything";

export const createCustomerFollow = <const TEvent extends string>({
  on,
  prefix,
  places,
}: {
  on: TEvent[];
  prefix: string;
  places: readonly (readonly string[])[];
}): Follow<unknown, TEvent> =>
  follow({
    on,
    data: ANYTHING,
    id: (data) => {
      const customers = places.flatMap(
        (path) => toText(pick(data, ...path)) ?? [],
      );

      if (customers.length === 0) {
        return toText(pick(data, "owner"));
      }

      return [...new Set(customers)].map((id) => `${prefix}${id}`);
    },
  });
