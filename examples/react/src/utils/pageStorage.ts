import type { TextStorage } from "examples/shared/lumen/types/TextStorage";

const createPageStorage = (key: string): TextStorage => ({
  read: () => window.sessionStorage.getItem(key),
  write: (text) => window.sessionStorage.setItem(key, text),
});

export const PAGE_STORAGE = {
  session: createPageStorage("lumen:session"),
  memory: createPageStorage("lumen:perk"),
};

export const clearPageStorage = () => {
  window.sessionStorage.removeItem("lumen:session");
  window.sessionStorage.removeItem("lumen:perk");
};
