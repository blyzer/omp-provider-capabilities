# @omp-provider-capabilities/anonymous-providers

Authentication-free LLM providers registered natively in OMPv1 through `registerProvider`.
No proxy, no gateway process, no stored credential. Every provider is **off until you opt in**.

## Turn a provider on

Set `anonymous.<name>.enabled` to the boolean `true`, in `~/.omp/agent/config.yml` under
`ompProviderCapabilities`, or with an environment variable:

```sh
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_KILO_ENABLED=true     # Kilo free models
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_AIHORDE_ENABLED=true  # AI Horde
```

Any other value (including the string `"yes"`) leaves it off. Turning it off again unregisters it.
The first time a provider is registered in a session, its privacy notice is shown.

## Providers

Verified 2026-11-28 with minimal probes using only the documented public credential or none.
Notes: `docs/research/` on the `research/anon-providers` branch.

| Provider | Registered as | Credential | Models | Entitlement | Privacy | Limits |
|---|---|---|---|---|---|---|
| Kilo Gateway, free models | `kilo-anon` | none needed; sends `Bearer anonymous` | discovered live, only rows the listing flags `isFree: true` with text output | none | Kilo logs requests and may train on them (`mayTrainOnYourPrompts`); the model name says so | about 200 requests per hour per IP; the free roster changes within hours |
| AI Horde (OpenAI-compatible) | `aihorde-anon` | the documented public sentinel `0000000000` (a wrong key returns 401) | discovered live, text-output models only (the host also lists image checkpoints) | none; community funded | prompts go to volunteer workers; prompts and IP are collected | lowest queue priority; workers come and go |
| LLM7 | `llm7-anon` | `unused` | none listed | none | unverified | **blocked**: no official text on the anonymous tier's policy, privacy or third-party-client terms could be retrieved |

Not included: OVHcloud anonymous endpoints (every anonymous chat call answered 429 with a yearly limit
of 1, so no success was ever seen) and OpenCode Zen (free models are for the OpenCode client only).

## Guarantees

- **Never free to paid.** Kilo's paid model ids return 401 without signing in. The row lists only
  models the listing itself marks free; a zero price, a missing flag or a non-text output is not enough.
  Limits that the listing omits are not invented: the model is dropped.
- **No silent empty catalogue.** An unavailable server, a non-JSON answer or a timeout is an error,
  so OMPv1 keeps its cached list (24 hours) instead of replacing it with nothing.
- **No static fallback for rotating rosters.** A discovered row registers no `models`, because a stale
  list would bring back ids the provider has dropped.
- **Nothing is overwritten.** A row whose name already exists is skipped (`collision`), and so is a row
  whose connection (same normalized base URL and `api`) already exists under another name (`duplicate`),
  such as your own `kilo-free` entry. The extension only ever unregisters what it registered itself.
- **Secrets stay out.** The keys above are public sentinels. The only file read is `models.yml`, and
  only for provider names, base URLs and `api`; no key or header leaves that reader.
- `https` only (plain `http` is accepted for loopback hosts, for tests).

## Tests

```sh
bun test tests/table-registration.test.ts tests/anonymous-providers.test.ts tests/anonymous-providers-server.test.ts
bun run build
```

The server test runs a local mock that answers like Kilo's listing. Nothing calls a live provider.
An optional, authorized live check is a single `GET <baseUrl>/models`, for example
`curl -s https://api.kilo.ai/api/gateway/models`.

## Adding a provider

Add a `ProviderRow` (see `src/rows.ts`) and its tests. Only providers verified by a real inference
probe and with a documented third-party policy belong here. A row with weaker privacy must carry an
`optIn` notice, or the registrar marks it `invalid`.
