# @omp-provider-capabilities/google

Exports `GoogleAgentSDK`, a tool-calling loop over the Gemini API for your own code. It registers no OMP tools, because OMPv1 already catalogs and streams Gemini models natively.

| Need | Use |
|---|---|
| Gemini as OMP chat provider | **OMPv1 native** catalog |
| Google **ADK** external harness | [`@omp-provider-capabilities/google-adk`](../google-adk/) |
| Google **Antigravity** CLI | **OMPv1 native** / `omp-antigravity-cli` |

This package is **not** listed in the marketplace or `scripts/install.sh`.

## License

MIT
