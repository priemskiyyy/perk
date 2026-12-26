export type Terminal = {
  say: (text: string) => void;
  complain: (text: string) => void;
  load: (config: string | null) => Promise<object>;
};
