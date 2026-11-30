# Volcengine Ark and BytePlus ModelArk: provider card

Backlog item B-00, gate for B-11. Date: 2026-11-28. Evidence: `evidence/volcengine-byteplus/`.
Nothing here is code. It records what was checked against the vendors' own pages, what was not, and what the
implementation slice needs decided before it starts.

## Verified against the vendors' pages

| Fact | Value | Source |
|---|---|---|
| Volcengine standard base URL (OpenAI protocol) | `https://ark.cn-beijing.volces.com/api/v3` | Volcengine OpenAI-compatibility page |
| BytePlus standard base URL (OpenAI protocol) | `https://ark.ap-southeast.bytepluses.com/api/v3` | BytePlus OpenAI-compatibility page (page data) |
| Credential | one API key, shown in both vendors' examples as `ARK_API_KEY` | both pages |
| Reasoning switch | `thinking.type` set to `enabled` or `disabled` in the request body | Volcengine OpenAI-compatibility page |
| Volcengine Coding Plan base URL (OpenAI protocol) | `https://ark.cn-beijing.volces.com/api/coding/v3` | Volcengine Coding Plan page |
| Volcengine Coding Plan base URL (Anthropic protocol) | `https://ark.cn-beijing.volces.com/api/coding` | same |
| Third-party OpenAI-protocol tools | explicitly listed as applicable (Codex CLI, OpenCode, Pi, Cline, Cursor, Roo Code, Kilo Code) | same |
| Documented Coding Plan model names | 13 names plus the console-managed `ark-code-latest` (list in the excerpts file) | same |
| Per-model limits for pay-as-you-go ids | context window, maximum input and maximum output, per dated id | Volcengine model-list page |

## The billing hazard, in the vendor's words

The Coding Plan page says not to use the standard base URL `https://ark.cn-beijing.volces.com/api/v3` with the plan:
it does not consume the plan's quota and incurs extra charges. The key is the same; the **base URL decides what is billed**.
Any row for the plan must therefore be bound to the `/api/coding/v3` URL, and the standard row must never fall back to it
or share a default with it. This is the reason the backlog asks for separate environment variables.

## Not verified

| Open point | Why it is open | What would close it |
|---|---|---|
| Does `GET <base>/models` exist, and what does it return? | Without a key, every path answers 401 (an invented route too). See `probe.log.txt`. | one authorized call with a real key, or a vendor page that documents it |
| Prices | the model-list page has none; Volcengine bills in yuan by token tier | the pricing page, plus a decision on currency (see below) |
| How a Coding Plan name (`doubao-seed-2.1-pro`) maps to a row of the model-list table (`doubao-seed-2-1-pro-260915`) | neither page says | the console's model names, or a listing with a key |
| `reasoning_effort` | only `thinking.type` appears on the pages read. The owner's models.dev index carries effort lists, which is third-party data | a vendor page, or a request with a key |
| BytePlus Coding Plan and Agent Plan endpoints | the navigation shows both sections; their pages were not read | read those pages |
| The EU endpoint `ark.eu-west.bytepluses.com` | seen only in a third-party article | a BytePlus page |
| `/api/plan/v3` for an Agent Plan | seen only in a third-party guide (codepick.dev); not on any Volcengine page read | a Volcengine Agent Plan page |

## Differences from the backlog entry for B-11

- The backlog expects 22 + 14 + 20 models from models.dev. The owner's `models.dev.jsonl` index, read today, has
  17 for `volcengine`, 14 for `volcengine-coding-plan` and 14 for `byteplus`. Third-party indexes move; the vendor pages decide.
- B-11 mentions BytePlus ModelArk only as a standard endpoint. BytePlus also sells a Coding Plan and an Agent Plan, so the
  hazard above probably exists there too. That is a hypothesis until those pages are read.
- Model ids on the vendor's table carry a date suffix and some rows are marked as being retired. A fixed list will go stale.

## Constraints for the implementation slice

1. One row per base URL: `volcengine-ark` (`/api/v3`), `volcengine-coding-plan` (`/api/coding/v3`), `byteplus-modelark`.
   Names must not collide with OMPv1 built-ins or the user's `models.yml`; the registrar already skips a collision or a duplicate connection.
2. Each row reads its own environment variable. They may hold the same key value; the user chooses.
3. No model is registered with a limit or a price the vendor's pages do not state. The registrar's rule from #42 applies:
   a model whose limits are unknown is dropped, not guessed.
4. `thinking.type` is the only reasoning control that may be mapped from what is verified here.
5. Not an anonymous provider: no opt-in notice is needed on privacy grounds, and no credential is bundled.

## Decisions needed before B-11

1. **Cost.** `ProviderModelConfig.cost` needs four numbers per model. The Coding Plan is a flat subscription, so a zero cost
   is accurate there. For pay-as-you-go ids the vendor bills in yuan by tier; converting would need an exchange rate chosen by us.
   Recommendation: ship the Coding Plan row first with zero cost, and leave the pay-as-you-go rows until prices are read and a currency rule is agreed.
2. **Model list.** Either hard-code the documented names (they go stale; the plan page has no limits) or discover them with a key.
   Recommendation: wait for one authorized `GET /models` with a real key. Without it the first slice cannot assign limits without guessing.
3. **Scope.** Volcengine Coding Plan first, because it is where the vendor documents the billing hazard. BytePlus plans after their pages are read.

## Acceptance for B-11

The slice may start when decisions 1 and 2 are made and the `Not verified` rows it relies on are closed or explicitly accepted.
It then follows the pattern of #42: a failing test first, one row per base URL, a mock server for discovery, and a README
stating credentials, entitlement and billing for each row.
