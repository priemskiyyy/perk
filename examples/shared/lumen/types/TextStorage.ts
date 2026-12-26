export type TextStorage = {
  read: () => string | null;
  write: (text: string) => void;
};
