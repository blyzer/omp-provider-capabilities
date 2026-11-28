# Evidence

Raw material behind the notes in `docs/research/01-*.md` to `08-*.md`. Collected on 2026-11-28 with
anonymous requests only (no account, no stored credential), at the rates each provider documents.

## Layout

One directory per provider. In each:

- `probe.log.txt`: the commands that were run and what came back.
- `NN-name.cmd`, `.headers`, `.body`: one request, its response headers and its response body.
- `models.*`, `catalog-*`: the model listings as the provider returned them.
- `page-*`, `docs-*`, `source-*`: public pages, documentation and source files the claims were read from.

## What was removed

Nothing was edited except the following, so a file is otherwise byte-for-byte what was received.

| Removed | Replaced with |
|---|---|
| The local absolute path of the working copy in the recorded `curl` commands | the path relative to the repository root |
| One patron's e-mail address in AI Horde's public sponsors page | `[email redacted]` |
| The value of one `set-cookie` header (Kilo) and one `x-request-id` header (LLM7) | `[redacted]` |

## What is still in here and why

- **Test credentials.** `0000000000` is AI Horde's documented anonymous key. `notakey123`, `wrongkey123`
  and `bogus-key` are deliberately wrong keys sent to see how each provider rejects them. Placeholders such
  as `$KILO_API_KEY` and `your_api_key` come from the providers' own documentation. No real credential was used.
- **IP addresses.** `ip=` in the `# result:` lines of the `.cmd` files is curl's `remote_ip` (the provider's
  server). `x-cdn-pop-ip` is OVHcloud's CDN. The address-like strings inside Kilo's minified HTML are not addresses.
- **Provider contact addresses** (for example `support@kilo.ai`, `abuse@ovh.net`) published on the providers' own pages.
- **`cf-ray` headers**, which identify a Cloudflare request, not the client.

## Third-party content and licences

These are copies of public material kept as evidence of what a provider said on the collection date.
They stay under their own terms.

- AI Horde documents (`ai-horde-native/40-documents-*`): `AGPL-3.0-or-later` (SPDX header in each file).
- `kilo-gateway/source-kilo-pi-provider.*`: MIT, with the upstream `LICENSE` alongside.
- OVHcloud special conditions and documentation, and Kilo's web pages: proprietary text of the providers,
  kept here only to support the findings. Do not redistribute this directory outside the repository.

## Checks run before this was committed

- `gitleaks detect --no-git` over this directory: 5 findings, all false positives (the three deliberately
  wrong keys above and two OVHcloud catalogue fields named `api_model_*`).
- Pattern scans for bearer tokens, API-key shapes, JWTs, cookies, e-mail addresses, IPv4/IPv6 addresses,
  home-directory paths and the owner's user name.
