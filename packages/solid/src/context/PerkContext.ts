import { createContext } from "solid-js";
import type { Accessor } from "solid-js";

import type { RegisteredPerk } from "src/types/Register";

export const PerkContext = createContext<Accessor<RegisteredPerk>>();
