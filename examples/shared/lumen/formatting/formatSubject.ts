export const formatSubject = (key: string) =>
  key.startsWith("guest-") ? `guest #${key.slice("guest-".length)}` : key;
