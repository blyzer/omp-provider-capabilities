# @omp-provider-capabilities/antigravity

**DEPRECATED — do not install for new setups.**

OMPv1 already owns Google Antigravity via its native provider (`antigravity-cli.ts` / catalog). Community plugins such as [`omp-antigravity-cli`](https://www.npmjs.com/package/omp-antigravity-cli) also cover CLI delegation.

This package incorrectly used `@google/adk` (Agent Development Kit), which is **not** the Antigravity maker control surface. It remains in the monorepo only for migration notes and will not be listed in the marketplace or `scripts/install.sh`.

See [`docs/research/provider-capabilities/19-native-first-cutover.md`](../../docs/research/provider-capabilities/19-native-first-cutover.md).

## License

MIT
