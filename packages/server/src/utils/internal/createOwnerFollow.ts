import { follow, pick } from "@priemskiyyy/dock";
import type { Follow } from "@priemskiyyy/dock";

import { ANYTHING } from "src/utils/constants/anything";

export const createOwnerFollow = <const TEvent extends string>({
  on,
  places,
  isWanted = () => true,
}: {
  on: TEvent[];
  places: readonly (readonly string[])[];
  isWanted?: (id: string) => boolean;
}): Follow<unknown, TEvent> =>
  follow({
    on,
    data: ANYTHING,
    id: (data) =>
      [
        ...new Set(
          places.flatMap((path): unknown[] => [pick(data, ...path)].flat()),
        ),
      ]
        .filter((id) => typeof id === "string")
        .filter(isWanted),
  });
