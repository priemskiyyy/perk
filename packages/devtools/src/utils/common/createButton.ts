import { createElement } from "src/utils/common/createElement";

export const createButton = (className: string, label: string) => {
  const button = createElement("button", className, [label]);

  button.type = "button";

  return button;
};
