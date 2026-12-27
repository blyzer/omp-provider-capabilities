/** The translated docs cover the packages that exist, and only those. */
import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = join(import.meta.dir, "..");
const packages = readdirSync(join(root, "packages")).filter((d) => existsSync(join(root, "packages", d, "package.json")));
const rows = (text: string) => text.split("\n").filter((line) => line.startsWith("|")).length;
const code = (text: string) => [...text.matchAll(/^```\w*\n([\s\S]*?)^```/gm)].length;

for (const locale of ["es", "es-do", "pt", "pt-br", "zh", "ja", "ko", "de", "tr"]) {
  const dir = join(root, "docs/i18n", locale);
  describe(locale, () => {
    test("has one page per package", () => {
      expect(readdirSync(join(dir, "packages")).sort()).toEqual(packages.map((p) => `${p}.md`).sort());
    });

    test("the index links every page", () => {
      const index = readFileSync(join(dir, "INDEX.md"), "utf-8");
      expect(packages.filter((p) => !index.includes(`(packages/${p}.md)`))).toEqual([]);
    });

    for (const file of ["README.md", "INSTALLATION.md"]) {
      test(`${file} has the tables and code blocks of the English one`, () => {
        const translated = readFileSync(join(dir, file), "utf-8");
        const english = readFileSync(join(root, file), "utf-8");
        expect([rows(translated), code(translated)]).toEqual([rows(english), code(english)]);
      });
    }

    test("relative links work", () => {
      const files = ["README.md", "INDEX.md", "INSTALLATION.md", ...packages.map((p) => `packages/${p}.md`)];
      const broken = files.flatMap((file) => {
        const text = readFileSync(join(dir, file), "utf-8");
        return [...text.matchAll(/\]\(([^)#\s]+)[^)]*\)/g)]
          .map((match) => match[1])
          .filter((link) => !/^[a-z]+:/.test(link) && !existsSync(join(dir, dirname(file), link)))
          .map((link) => `${file}: ${link}`);
      });
      expect(broken).toEqual([]);
    });
  });
}
