import type { TextStorage } from "examples/shared/lumen/types/TextStorage";

export const NO_STORAGE: TextStorage = { read: () => null, write: () => {} };
