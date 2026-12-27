# @omp-provider-capabilities/google

Exports `GoogleAgentSDK`, a tool-calling loop over the Gemini API for your own code. It registers no OMP tools, because OMPv1 already catalogs and streams Gemini models natively.

| Need | Use |
|---|---|
| Gemini as OMP chat provider | **OMPv1 native** catalog |
| Google **ADK** external harness | [`@omp-provider-capabilities/google-adk`](../google-adk/) |
| Google **Antigravity** CLI | **OMPv1 native** / `omp-antigravity-cli` |

This package is **not** listed in the marketplace or `scripts/install.sh`.

## Gemini API CLI

Google's [Gemini API CLI](https://github.com/google-gemini/gemini-api-cli) (`gemini-api`) gives an agent shell commands to generate music and video, analyze files and YouTube videos, transcribe recordings and run Deep Research. It needs neither this package nor an adapter: OMPv1 can use it through Google's skill. [Install the CLI](https://github.com/google-gemini/gemini-api-cli#installation), set `GEMINI_API_KEY` to a key from [Google AI Studio](https://aistudio.google.com/api-keys) (the CLI does not read `GOOGLE_API_KEY`), add the skill with this command and restart OMP:

```sh
npx skills add google-gemini/gemini-skills --skill gemini-api-cli -g
```

The CLI is in beta, and most of its default models need a paid key.

## License

MIT
