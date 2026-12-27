# @omp-provider-capabilities/google

Exports `GoogleAgentSDK`, a tool-calling loop over the Gemini API for your own code. It registers no OMP tools, because OMPv1 already catalogs and streams Gemini models natively.

| Need | Use |
|---|---|
| Gemini as OMP chat provider | **OMPv1 native** catalog |
| Google **ADK** external harness | [`@omp-provider-capabilities/google-adk`](../google-adk/) |
| Google **Antigravity** CLI | **OMPv1 native** / `omp-antigravity-cli` |

This package is **not** listed in the marketplace or `scripts/install.sh`.

## Gemini API CLI

Google's [Gemini API CLI](https://github.com/google-gemini/gemini-api-cli) (`gemini-api`) gives an agent shell commands for music, video, file and YouTube analysis, transcription and Deep Research. It needs neither this package nor an adapter: OMPv1 can use it through Google's skill. Install the CLI, set `GEMINI_API_KEY` (it does not read `GOOGLE_API_KEY`), add the skill and restart OMP:

```sh
npx skills add google-gemini/gemini-skills --skill gemini-api-cli -g
```

The CLI is in beta, and most of its default models need a paid key.

## License

MIT
