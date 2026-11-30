# Excerpts from the official pages

Short quotations only, so each claim in `providers/volcengine-byteplus.md` can be traced. The full pages stay at their
URLs. Retrieved 2026-11-28. The two Volcengine pages were fetched as Markdown (`Accept: text/markdown`); the SHA-256 of
what was received is given so a later reader can tell whether the page has since changed.

## Volcengine Ark, OpenAI compatibility
URL: https://docs.volcengine.com/docs/ark/compatible-with-openai-sdk?lang=zh

- `base_url="https://ark.cn-beijing.volces.com/api/v3"`, `api_key=os.environ.get("ARK_API_KEY")`
- Thinking switch, passed in the request body through `extra_body`: `"thinking": {"type": "disabled"}` or `"type": "enabled"`
- The embedding models are stated not to work through the OpenAI API.

## Volcengine Coding Plan, other tools
URL: https://docs.volcengine.com/docs/ark/coding-plan-personal-ai-other-tools?lang=zh
SHA-256 of the Markdown received: `e68f86dc744e49a0b59f712b8d6972505b4947afead51595124d7488a5e06e52`

- OpenAI protocol base URL: `https://ark.cn-beijing.volces.com/api/coding/v3`
- Anthropic protocol base URL: `https://ark.cn-beijing.volces.com/api/coding`
- Warning, verbatim: 「请勿使用 `https://ark.cn-beijing.volces.com/api/v3` ：该 Base URL 不会消耗您的 Coding Plan 额度，而是会产生额外费用。」
  (Do not use `https://ark.cn-beijing.volces.com/api/v3`: that base URL does not consume your Coding Plan quota and incurs extra charges.)
- Model names the page says can be set in the tool's configuration: `doubao-seed-evolving`, `doubao-seed-2.1-pro`,
  `doubao-seed-2.1-lite`, `doubao-seed-2.0-mini`, `glm-5.3` (`glm-latest`), `glm-5.4`, `glm-5.3-flash`,
  `deepseek-v4.1-flash`, `deepseek-v4.1-flash-economy`, `deepseek-v4-flash`, `deepseek-v4-pro`, `kimi-k2.8-preview`,
  `kimi-k3.1-pro`. Lower case is accepted, and so is the name copied from the console.
- `ark-code-latest`: the model is chosen in the console and the change takes 3 to 5 minutes. `Auto` cannot be set as a model name.
- OpenAI-protocol tools listed as applicable include Codex CLI, OpenCode, Pi, Cline, Cursor, Roo Code and Kilo Code.
- The only tool restriction found is Cursor's (custom models need a Cursor Pro plan or above). It was found by searching the page for `限制`, `仅限`, `禁止` and `不要`; the page was not read end to end.

## Volcengine Ark, model list
URL: https://docs.volcengine.com/docs/ark/model-list?lang=zh
SHA-256 of the Markdown received: `5f152c5d85c7907d5c3f87d88c38046c20ff32f64e3ffe00dc3642bbac257903`

- The text-generation table gives, per dated model id (for example `doubao-seed-2-1-pro-260915`), capabilities, context
  window, maximum input and maximum output. Some rows are marked as soon to be retired (`即将下线`), others `LTS`.
- Prices are not in this table.

## BytePlus ModelArk, OpenAI compatibility
URL: https://docs.byteplus.com/en/docs/modelark/compatible-with-openai-sdk
(The page is rendered in the browser; the text below was read from the page data in the HTML.)

- `base_url="https://ark.ap-southeast.bytepluses.com/api/v3"`, `api_key=os.environ.get("ARK_API_KEY")`

## BytePlus navigation
The documentation menu of `docs.byteplus.com/en/docs/modelark/` has a "Subscription [Agent Plan/Coding Plan]" section.
Its pages were not read; no endpoint for either plan is recorded here.
