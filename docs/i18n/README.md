# Internationalization (i18n)

Translated documentation for **OMP External Agents** (`omp-provider-capabilities`).

Aligned with the native-first rule: official maker SDKs/ACP + batch APIs + maker server tools (e.g. Anthropic Advisor Tool). Prefer OMPv1-native Watchdog Advisor, web_search, auth, catalog, Antigravity, and chat prompt-cache — case-by-case in [`19-native-first-cutover.md`](../research/provider-capabilities/19-native-first-cutover.md).

## Available languages

| Language | Index |
|---|---|
| **English** | [Root README](../../README.md), [INSTALLATION](../../INSTALLATION.md) |
| **Español** | [INDEX](es/INDEX.md) |
| **Español Dominicano** | [INDEX](es-do/INDEX.md) |
| **Português** | [INDEX](pt/INDEX.md) |
| **Português Brasileiro** | [INDEX](pt-br/INDEX.md) |
| **中文** | [INDEX](zh/INDEX.md) |
| **日本語** | [INDEX](ja/INDEX.md) |
| **한국어** | [INDEX](ko/INDEX.md) |
| **Deutsch** | [INDEX](de/INDEX.md) |
| **Türkçe** | [INDEX](tr/INDEX.md) |

Is your language missing? [Request it](https://github.com/blyzer/omp-provider-capabilities/issues/new?template=language_request.yml). Corrections from native speakers are welcome too.

## What each locale covers

- `README.md` — product positioning, promoted packages, naming
- `INSTALLATION.md` — marketplace / npm / symlink
- `INDEX.md` — navigation
- `packages/*.md` — one page per package. They give no version numbers, because those go out of date; npm has the current ones

## In the packages

The packages can show their tool names, short status messages and notices in these languages; see [Language](../../INSTALLATION.md#language). The texts are in [`messages.ts`](../../packages/core/src/messages.ts) and [`notices.ts`](../../packages/anonymous-providers/src/notices.ts).

## Naming note

- Product: **OMP External Agents**
- Current npm scope: `@omp-provider-capabilities/*`
- Optional future scope: `@omp-external-agents/*` / `@omp-ext/*`
