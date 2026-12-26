import { createContext } from "react";

import type { RegisteredPerk } from "src/types/Register";

export const PerkContext = createContext<RegisteredPerk | undefined>(undefined);
