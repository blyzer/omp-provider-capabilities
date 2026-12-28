# @omp-provider-capabilities/anonymous-providers

Authentication-free LLM providers registered natively in OMPv1 through `registerProvider`.
No proxy, no gateway process, no stored credential. Every provider is **off until you opt in**.

## Install

```sh
omp plugin install @omp-provider-capabilities/anonymous-providers
```

## Turn a provider on

Set `anonymous.<name>.enabled` to the boolean `true`, in `~/.omp/agent/config.yml` under
`ompProviderCapabilities`, or with an environment variable:

```sh
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_KILO_ENABLED=true     # Kilo free models
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_AIHORDE_ENABLED=true  # AI Horde
```

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  anonymous:
    kilo:
      enabled: true
```

Any other value (including the string `"yes"`) leaves it off. A change applies the next time OMP starts.
The privacy notice of each enabled provider is shown once, when the first session starts after you open OMP.

## Providers

Chat was last tried on 2026-11-28. The model listings and terms were checked again on 2026-12-24.
Notes: [docs/research](https://github.com/blyzer/omp-provider-capabilities/tree/main/docs/research).

| Provider | Registered as | Credential | Models | Entitlement | Privacy | Limits |
|---|---|---|---|---|---|---|
| Kilo Gateway, free models | `kilo-anon` | none needed; sends `Bearer anonymous` | discovered live, only rows the listing flags `isFree: true` with text output | none | Kilo logs requests and may train on them (`mayTrainOnYourPrompts`); the model name says so | rate-limited per IP address, with no published number; the free roster changes within hours |
| AI Horde (OpenAI-compatible) | `aihorde-anon` | the documented public sentinel `0000000000` (a wrong key returns 401) | discovered live, text-output models with at least 16,000 tokens of context, because smaller ones cannot hold OMP's prompt | none; community funded | prompts go to volunteer workers; prompts and IP are collected | lowest queue priority; workers come and go |
| LLM7 | `llm7-anon` | `unused` | none listed | none | unverified | **blocked**: no official text on the anonymous tier's policy, privacy or third-party-client terms could be retrieved |

Not included: OVHcloud anonymous endpoints (every anonymous chat call answered 429 with a yearly limit
of 1, so no success was ever seen) and OpenCode Zen (free models are for the OpenCode client only).

OMP 19.0.1 does not find a model id with a colon in `omp --model`, such as `kilo-anon/<name>:free`. Use `kilo-anon/kilo-auto/free` there, or pick the model inside a session with `/model`.

## Before you opt in

- **Kilo:** its [terms](https://kilo.ai/terms) let it use what you send, source code included, to improve its services. NVIDIA's free models there are for trial use only, not for personal or confidential data.
- **AI Horde:** read its [terms](https://aihorde.net/terms) and [privacy policy](https://aihorde.net/privacy). It forbids use with cryptocurrency and use that benefits police forces, and requires users to be over 13.

## Guarantees

- **Never free to paid.** Kilo's paid model ids return 401 without signing in. The row lists only
  models the listing itself marks free; a zero price, a missing flag or a non-text output is not enough.
  Limits that the listing omits, or that are impossible, are not invented: the model is dropped.
  So is a model that takes no text.
- **No silent empty catalogue.** An unavailable server, a non-JSON answer or a timeout is an error,
  so OMPv1 keeps its cached list (24 hours) instead of replacing it with nothing.
- **No static fallback for rotating rosters.** A discovered row registers no `models`, because a stale
  list would bring back ids the provider has dropped.
- **Nothing is overwritten.** A row whose name already exists in your `models.yml` is skipped (`collision`), and so is a row
  whose connection (same normalized base URL and `api`) already exists under another name (`duplicate`),
  such as your own `kilo-free` entry. The extension only ever unregisters what it registered itself.
- **Secrets stay out.** The keys above are public placeholders: AI Horde documents its key, and Kilo's comes from its open-source client. The only file read is `models.yml`, and
  only for provider names, base URLs and `api`; no key or header leaves that reader.
- `https` only (plain `http` is accepted for loopback hosts, for tests).

## Tests

From a clone of the repository:

```sh
bun install
bun test tests/table-registration.test.ts tests/anonymous-providers
```

The server test runs a local mock that answers like Kilo's listing. Nothing calls a live provider.
An optional, authorized live check is a single `GET <baseUrl>/models`, for example
`curl -s https://api.kilo.ai/api/gateway/models`.

## Adding a provider

Add a `ProviderRow` (see `src/rows.ts`) and its tests. Only providers verified by a real inference
probe and with a documented third-party policy belong here. A row with weaker privacy must carry an
`optIn` notice, or the registrar marks it `invalid`.
