import type { App } from "src/types/App";
import type { Report } from "src/types/Report";

export type Command = {
  readonly usage: string;
  readonly about: string;
  readonly run: (words: string[], app: App) => Promise<Report>;
};
