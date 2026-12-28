# Contributing

Bug reports, fixes, translations and new providers are welcome. For anything large, open an issue first so we can agree on the approach.

Report security problems [privately](SECURITY.md), not in an issue.

## Report a bug

Include the package and its version, your OMP version, your operating system, what you did, and the full error message. Remove API keys, prompts and results first.

## Set up

You need [Bun](https://bun.sh).

```bash
bun install
npx tsc --noEmit   # type check
bun test           # all tests; no API key needed
```

Each folder in `packages/` is one npm package. `core` holds what all of them share, and `harness` holds what the agent packages share. OMP loads the TypeScript files directly, so there is no build step.

## Change the code

- Add a test that fails without your change. Tests use simulated replies and never call a live provider.
- Test a rule about a provider with a table that has both sides of every limit, as `tests/batch-limits.test.ts` does. If `tests/properties.test.ts` finds a failing input, add that input to a table.
- Follow the provider's own documentation. Link it in the pull request, and beside any limit you add, with the date you read it. If you tried the change with a real account, say so; if not, say that too.
- Keep an example of each new kind of batch reply in `tests/fixtures/batch-replies/`, and say where it comes from.
- Never commit API keys, `.env` files or `.batch-store.json`.
- Link to other people's web pages and documents instead of copying them into the repository.
- If users will notice the change, update the package's `README.md`.

## Translate

- **Docs:** each language has a folder in `docs/i18n/`. `tests/i18n.test.ts` checks for missing pages, broken links, and tables or code blocks that differ from the English ones.
- **Packages:** tool names and short messages are in `packages/core/src/messages.ts`, and the privacy notices are in `packages/anonymous-providers/src/notices.ts`. Keep placeholders such as `{id}` unchanged.

Corrections from native speakers are especially welcome: no native speaker has checked the Japanese, Korean, German and Turkish texts yet.

## Open a pull request

Every pull request runs the type check, the tests and a trial run of the npm release. Keep it to one subject.

Leave version numbers alone unless a maintainer asks: merging a new version into `main` publishes it to npm.

By contributing, you agree that your work is released under the [MIT License](LICENSE), and that you have the right to submit it.
