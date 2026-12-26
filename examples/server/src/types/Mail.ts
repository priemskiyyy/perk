export type Mail = {
  send: (letter: { to: string; subject: string; key: string }) => Promise<void>;
};
