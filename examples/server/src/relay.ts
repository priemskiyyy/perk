import { createRelay } from "src/createRelay";
import { jobs } from "src/jobs";
import { perk } from "src/perk";

export const relay = createRelay({ perk, store: jobs });
