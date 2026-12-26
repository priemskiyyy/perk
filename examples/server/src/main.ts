import { perk } from "src/perk";
import { relay } from "src/relay";
import { start } from "src/start";

start({ perk, relay, hostname: "0.0.0.0" });
