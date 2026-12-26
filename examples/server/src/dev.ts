import { createLocalDatabase } from "src/createLocalDatabase";
import { createRelay } from "src/createRelay";
import { perk as playground } from "src/playground";
import { start } from "src/start";

const { access, jobs } = await createLocalDatabase();
const perk = playground.with({ store: access });
const relay = createRelay({ perk, store: jobs });

start({ perk, relay, hostname: "127.0.0.1" });
