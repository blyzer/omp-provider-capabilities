# @omp-provider-capabilities/harness

Orquestração multi-harness para runtimes de agentes de codificação IA. Controle 23 agentes de codificação IA diferentes através de uma interface unificada com execução em sandbox e compatibilidade com AI SDK.

## Recursos

- **23 Adaptadores de Harness**: Claude Code, Codex, OMP/Pi, DSH, Devin, Qwen Code, Kiro, Kilo Code, Kimi Code, Mistral Vibe, Hermes Agent, Xiaomi MiMo Code, Command Code, OpenCode, Cline, Cursor, Deep Agents, fx, GitHub Copilot, Grok Build, Meta Muse Code, JetBrains Junie, Antigravity CLI
- **Execução em Sandbox**: 4 provedores de sandbox — JustBash (in-process), OVNFS (sistema de arquivos copy-on-write), Vercel Sandbox, E2B/VibeMon (microVMs)
- **Compatibilidade com AI SDK**: Wrapper `AISDKHarnessAgent` para hooks React `useChat` e renderização UI
- **Gerenciamento de Sessões**: Sessões duráveis com normalização de eventos, rastreamento de uso e recuperação
- **Seleção Baseada em Capacidades**: Seleção determinística de harness baseada em protocolo, capacidades e preferências

## Instalação

Instalar via gerenciador de plugins do OMP:

```sh
omp plugin install @omp-provider-capabilities/harness
```

Instalar do GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/harness
```

Linkar um checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/harness
```

Carregar a fonte da extensão para uma invocação:

```sh
omp -e /path/to/omp-provider-capabilities/packages/harness/src/index.ts
```

## Licença

MIT

