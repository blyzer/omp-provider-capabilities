# @omp-provider-capabilities/antigravity (DEPRECATED)

**Do not install this package for new work.**

| Need | Use |
|---|---|
| Google **Antigravity** CLI | **OMPv1 native** (`antigravity-cli`) or [`omp-antigravity-cli`](https://www.npmjs.com/package/omp-antigravity-cli) |
| Google **ADK** (`@google/adk`) | [`@omp-provider-capabilities/google-adk`](../google-adk/) |

Earlier releases incorrectly branded `@google/adk` as “Antigravity”. The ADK harness was rescued into `google-adk`. This package remains only as a migration shim: it re-exports the ADK adapter under the old names and logs a deprecation warning. It is **not** listed in the marketplace or `scripts/install.sh`.

See `docs/research/provider-capabilities/19-native-first-cutover.md`.

## License

MIT
