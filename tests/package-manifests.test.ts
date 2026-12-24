/** Mistakes in package.json that only show up after a package is published. */
import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "../packages");
const packages = readdirSync(root)
  .filter((dir) => existsSync(join(root, dir, "package.json")))
  .map((dir) => ({ dir, manifest: JSON.parse(readFileSync(join(root, dir, "package.json"), "utf-8")) }));
const versions = new Map<string, string>(packages.map(({ manifest }) => [manifest.name, manifest.version]));

describe("package manifests", () => {
  for (const { dir, manifest } of packages) {
    test(`${dir}: OMP can read its extension entries and settings`, () => {
      // OMP ignores entries that are not strings, so the extension would load no tools.
      for (const entry of manifest.omp?.extensions ?? []) {
        expect(typeof entry).toBe("string");
        expect(existsSync(join(root, dir, entry))).toBe(true);
      }
      expect(Array.isArray(manifest.omp?.settings)).toBe(false);
    });

    test(`${dir}: its sibling dependencies can be installed from npm`, () => {
      for (const [name, range] of Object.entries<string>(manifest.dependencies ?? {})) {
        expect(range).not.toStartWith("workspace:");
        const version = versions.get(name);
        if (version) expect(`${name}@${range}: ${Bun.semver.satisfies(version, range)}`).toBe(`${name}@${range}: true`);
      }
    });
  }
});
