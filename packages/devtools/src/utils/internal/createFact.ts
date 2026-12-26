import { createElement } from "src/utils/common/createElement";

export const createFact = (term: string) => {
  const value = createElement("dd", "", []);

  return {
    value,
    elements: [createElement("dt", "", [term]), value],
  };
};
