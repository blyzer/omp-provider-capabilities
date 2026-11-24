# Internationalization (i18n) 🌍

Translated documentation for `omp-provider-capabilities`.

## Available Languages

| Language | Index | Files |
|---|---|---|
| **English** | [Root docs](../../) (original) | README.md, INSTALLATION.md, 19 package READMEs |
| **Español** 🇪🇸 | [INDEX.md](es/INDEX.md) | [README](es/README.md), [INSTALLATION](es/INSTALLATION.md), [19 packages](es/packages/) |
| **Español Dominicano** 🇩🇴 | [INDEX.md](es-do/INDEX.md) | [README](es-do/README.md), [INSTALLATION](es-do/INSTALLATION.md), [19 packages](es-do/packages/) |
| **中文** 🇨🇳 | [INDEX.md](zh/INDEX.md) | [README](zh/README.md), [INSTALLATION](zh/INSTALLATION.md), [19 packages](zh/packages/) |
| **Português** 🇵🇹 | [INDEX.md](pt/INDEX.md) | [README](pt/README.md), [INSTALLATION](pt/INSTALLATION.md), [19 packages](pt/packages/) |
| **Português Brasileiro** 🇧🇷 | [INDEX.md](pt-br/INDEX.md) | [README](pt-br/README.md), [INSTALLATION](pt-br/INSTALLATION.md), [19 packages](pt-br/packages/) |

## Structure

```
docs/i18n/
├── es/                          # Spanish (generic)
│   ├── INDEX.md                 # Navigation index
│   ├── README.md                # Project overview
│   ├── INSTALLATION.md          # Installation guide
│   └── packages/                # 19 package READMEs
├── es-do/                       # Spanish (Dominican)
├── zh/                          # Chinese (Simplified)
├── pt/                          # Portuguese (generic)
├── pt-br/                       # Portuguese (Brazilian)
└── README.md                    # This file
```

## Packages Covered

All 29 packages are documented:
- **Core infrastructure** (2): `core`, `harness`
- **Provider packages** (17): `anthropic`, `openai`, `xai`, `openrouter`, `qwen`, `together`, `mistral`, `cloudflare`, `google`, `devin`, `meta`, `deepseek`, `kimi`, `kiro`, `kilo`, `junie`, `copilot`
- **Harness adapters** (11): `claude-code`, `codex`, `antigravity`, `muse-code-harness`, `opencode-harness`, `grok-build`, `dsh`, `kimi-code`, `kiro-harness`, `kilo-code`

## Contributing

If you want to add a new language:
1. Create a new directory: `docs/i18n/<lang>/`
2. Translate `README.md`, `INSTALLATION.md`, and all package READMEs
3. Add an `INDEX.md` with navigation links
4. Update this file with the new language
