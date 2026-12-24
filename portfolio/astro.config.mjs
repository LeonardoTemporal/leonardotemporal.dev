import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import preact from "@astrojs/preact";
import { defineConfig } from "astro/config";

const hash = code => createHash("sha256").update(code).digest("hex").slice(0, 8);

/** Astro repeats its component loader inside every page. One shared file is cached, and the publishing gate checks it like any other script. A script marked with data-file gets the same treatment, still running before the page is drawn. */
const loaderInFile = {
  name: "loader-in-file",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      for (const path of (await readdir(dir, { recursive: true })).filter(name => name.endsWith(".html"))) {
        const page = new URL(path.replaceAll("\\", "/"), dir), parts = [];
        const marked = [];
        const source = (await readFile(page, "utf8")).replace(/<script data-file="(\w+)">([\s\S]*?)<\/script>/g, (_, name, code) => {
          const file = `_astro/${name}.${hash(code)}.js`;
          marked.push([file, code.trim()]);
          return `<script src="/${file}"></script>`;
        });
        for (const [file, code] of marked) await writeFile(new URL(file, dir), code);
        const html = source.replace(/<script>([\s\S]*?)<\/script>/g, (whole, code) => {
          if (!code.includes("astro:")) return whole;
          parts.push(code);
          return parts.length === 1 ? "<!--loader-->" : "";
        });
        if (!parts.length) {
          if (marked.length) await writeFile(page, html);
          continue;
        }
        const code = parts.join(";\n"), file = `_astro/loader.${hash(code)}.js`;
        await writeFile(new URL(file, dir), code);
        await writeFile(page, html.replace("<!--loader-->", `<script defer src="/${file}"></script>`));
      }
    },
  },
};

export default defineConfig({
  site: "https://leonardotemporal.dev",
  // The React Bits components run on Preact: same behaviour without the weight of React.
  integrations: [preact({ compat: true }), loaderInFile],
  // Style sheets stay in their own files, where the publishing gate checks them by type.
  build: { inlineStylesheets: "never" },
  devToolbar: { enabled: false },
});
