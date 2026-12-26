import type React from "react";

export const Footer: React.FunctionComponent = () => (
  <footer className="border-t border-stone-200/70 dark:border-stone-800">
    <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-8 text-sm text-stone-500 sm:px-6">
      <span>
        Your API runs inside this page, over the HTTP adapter, so nothing leaves
        your browser.
      </span>
      <a
        href="https://github.com/priemskiyyy/perk"
        className="underline-offset-2 hover:underline sm:ml-auto"
      >
        Perk on GitHub
      </a>
    </div>
  </footer>
);
