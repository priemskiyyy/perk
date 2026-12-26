import type { Contract } from "src/types/Contract";

export type ContractsApi = {
  findContract: (owner: string) => Promise<Contract | null>;
};
