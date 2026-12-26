import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitepress";
import type { DefaultTheme } from "vitepress";

const siteUrl = process.env.DOCS_SITE_URL;

const repositoryUrl =
  process.env.DOCS_REPOSITORY_URL ?? "https://github.com/priemskiyyy/perk";

const base =
  process.env.DOCS_BASE_PATH ?? (siteUrl ? new URL(siteUrl).pathname : "/");

const description =
  "Typed, reactive entitlement state for TypeScript. Every entitlement is unknown, granted or denied, read synchronously from your provider's own decision, and safe across account switches.";

const startHere: DefaultTheme.SidebarItem[] = [
  { text: "Getting started", link: "/getting-started" },
  { text: "Installation", link: "/installation" },
  { text: "Example applications", link: "/examples" },
];

const guide: DefaultTheme.SidebarItem[] = [
  { text: "Entitlements", link: "/entitlements" },
  { text: "The runtime", link: "/runtime" },
  { text: "Identity", link: "/identity" },
  { text: "Evidence and rechecks", link: "/evidence" },
  { text: "Errors and recovery", link: "/errors" },
  { text: "TypeScript", link: "/typescript" },
  { text: "Diagnostics", link: "/diagnostics" },
];

const providers: DefaultTheme.SidebarItem[] = [
  { text: "Choose a provider", link: "/adapters" },
  { text: "Your own backend", link: "/your-backend" },
  { text: "RevenueCat", link: "/adapters/revenuecat" },
  { text: "Adapty", link: "/adapters/adapty" },
];

const frameworks: DefaultTheme.NavItemWithLink[] = [
  { text: "React", link: "/react" },
  { text: "React Native and Expo", link: "/react-native" },
  { text: "Server", link: "/server" },
  { text: "Purchases on your server", link: "/purchases" },
];

const inspectAndTest: DefaultTheme.SidebarItem[] = [
  { text: "Testing", link: "/testing" },
  { text: "Troubleshooting", link: "/troubleshooting" },
];

const reference: DefaultTheme.SidebarItem[] = [
  { text: "API reference", link: "/api" },
  { text: "Writing an adapter", link: "/writing-an-adapter" },
  { text: "Writing a shop", link: "/writing-a-shop" },
  { text: "Provider survey", link: "/providers" },
  { text: "Architecture", link: "/internals/architecture" },
];

const writeLlmsText = async (srcDir: string, outDir: string) => {
  const origin = siteUrl ? siteUrl.replace(/\/$/, "") : base.replace(/\/$/, "");

  const files = (await readdir(srcDir, { recursive: true }))
    .filter((file) => file.endsWith(".md"))
    .filter((file) => !file.startsWith(".vitepress"))
    .filter((file) => file !== "README.md" && file !== "index.md")
    .sort();

  const pages = await Promise.all(
    files.map(async (file) => {
      const source = await readFile(join(srcDir, file), "utf8");
      const title = source.match(/^# (.+)$/m)?.[1] ?? file;
      const summary = source.match(/^description: "(.+)"$/m)?.[1] ?? "";
      const url = `${origin}/${file.replace(/\.md$/, "")}`;

      return { title, summary, url, source };
    }),
  );

  const index = [
    "# Perk",
    "",
    `> ${description}`,
    "",
    "## Docs",
    "",
    ...pages.map(
      ({ title, summary, url }) => `- [${title}](${url}): ${summary}`,
    ),
    "",
  ].join("\n");

  const full = pages
    .map(({ url, source }) => `<!-- ${url} -->\n${source.trim()}`)
    .join("\n\n---\n\n");

  await writeFile(join(outDir, "llms.txt"), index);
  await writeFile(join(outDir, "llms-full.txt"), `${full}\n`);
};

export default defineConfig({
  base,
  lang: "en-US",
  title: "Perk",
  description,
  head: [
    [
      "link",
      { rel: "icon", type: "image/svg+xml", href: `${base}favicon.svg` },
    ],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: "Perk" }],
    ["meta", { name: "twitter:card", content: "summary_large_image" }],
    ["meta", { name: "theme-color", content: "#0d9488" }],
  ],
  ...(siteUrl ? { sitemap: { hostname: siteUrl } } : {}),
  vite: {
    resolve: {
      alias: { src: fileURLToPath(new URL(".", import.meta.url)) },
    },
  },
  buildEnd: async ({ outDir, srcDir }) => {
    const sitemap = siteUrl
      ? `Sitemap: ${new URL("sitemap.xml", `${siteUrl.replace(/\/$/, "")}/`).href}\n`
      : "";

    await writeFile(
      join(outDir, "robots.txt"),
      `User-agent: *\nAllow: /\n${sitemap}`,
    );
    await writeLlmsText(srcDir, outDir);
  },
  transformHead: ({ pageData }) => {
    const title =
      pageData.title === "Perk" ? "Perk" : `${pageData.title} | Perk`;

    const head: [string, Record<string, string>][] = [
      ["meta", { property: "og:title", content: title }],
      [
        "meta",
        {
          property: "og:description",
          content: pageData.description || description,
        },
      ],
      ["meta", { name: "twitter:title", content: title }],
      [
        "meta",
        {
          name: "twitter:description",
          content: pageData.description || description,
        },
      ],
    ];

    if (!siteUrl) {
      return head;
    }

    const pagePath = pageData.relativePath
      .replace(/(^|\/)index\.md$/, "$1")
      .replace(/\.md$/, "");

    const url = new URL(pagePath, `${siteUrl.replace(/\/$/, "")}/`).href;

    const image = new URL(
      "images/social-preview.png",
      `${siteUrl.replace(/\/$/, "")}/`,
    ).href;

    head.push(
      ["link", { rel: "canonical", href: url }],
      ["meta", { property: "og:url", content: url }],
      ["meta", { property: "og:image", content: image }],
      ["meta", { property: "og:image:width", content: "1200" }],
      ["meta", { property: "og:image:height", content: "630" }],
      [
        "meta",
        {
          property: "og:image:alt",
          content: "Perk. Typed entitlement state for TypeScript.",
        },
      ],
      ["meta", { name: "twitter:image", content: image }],
    );

    return head;
  },
  srcExclude: ["README.md"],
  cleanUrls: true,
  lastUpdated: true,
  themeConfig: {
    logo: { src: "/favicon.svg", alt: "" },
    socialLinks: [{ icon: "github", link: repositoryUrl }],
    editLink: { pattern: `${repositoryUrl}/edit/main/docs/:path` },
    nav: [
      { text: "Guide", link: "/getting-started" },
      { text: "Providers", link: "/adapters" },
      { text: "Frameworks", items: frameworks },
      { text: "API", link: "/api" },
    ],
    sidebar: [
      { text: "Start here", items: startHere },
      { text: "Guide", items: guide },
      { text: "Providers", items: providers },
      { text: "Frameworks", items: frameworks },
      { text: "Inspect and test", items: inspectAndTest },
      { text: "Reference", items: reference },
    ],
    search: { provider: "local" },
    outline: { level: [2, 3] },
    footer: { message: "Released under the MIT License." },
  },
});
