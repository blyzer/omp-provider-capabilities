# @omp-provider-capabilities/harness

Biblioteca que serve de base aos adaptadores de harness: contrato de driver, eventos normalizados, sessões e clientes de protocolo. Não é uma extensão do OMPv1; as ferramentas `*_spawn`, `*_status` e `*_cancel` vêm dos adaptadores.

## Instalação

Cada adaptador já instala o `harness`. Para criar o seu próprio adaptador:

```sh
npm install @omp-provider-capabilities/harness
```

## Principais exportações

| Exportação | Uso |
|---|---|
| `HarnessDriver` | Interface única para controlar agentes de programação externos |
| `HarnessCapabilities` | Descreve o que cada harness suporta |
| `HarnessSession`, `HarnessEvent` | Estado das sessões e eventos normalizados |
| `SessionManager` | Acompanha sessões, transições de estado e uso acumulado |
| `AcpClient` | Cliente ACP (Agent Client Protocol) via stdio |
| `JsonRpcTransport` | Transporte JSON-RPC 2.0 via stdio |

## Adaptadores

- **SDK do fabricante:** [claude-code](claude-code.md), [codex](codex.md), [google-adk](google-adk.md), [copilot](copilot.md), [muse-code-harness](muse-code-harness.md), [opencode-harness](opencode-harness.md)
- **ACP:** [grok-build](grok-build.md), [dsh](dsh.md), [kimi-code](kimi-code.md), [kiro-harness](kiro-harness.md), [kilo-code](kilo-code.md), [mistral-vibe](mistral-vibe.md)

## O ACP exige uma conexão stdio ativa

Nos adaptadores ACP, o agente roda como processo filho do OMP e os eventos chegam por stdio em tempo real. Se o OMP encerrar, o agente também para. Isso funciona bem para integração com IDEs, uso por outras ferramentas e sessões interativas.

As ferramentas OMP recusam automaticamente os pedidos de permissão dos agentes ACP: conceda antes as permissões em cada CLI.

Para CI/CD, tarefas em segundo plano ou agentes que precisam sobreviver ao OMP, use diretamente a CLI do fabricante:

| Harness | Modo | Comando |
|---|---|---|
| Grok Build | Headless | `grok -p "prompt" --output-format json` |
| Grok Build | Headless com streaming | `grok -p "prompt" --output-format streaming-json` |
| Grok Build | Servidor WebSocket | `grok agent serve --bind 127.0.0.1:2419 --secret <token>` |
| Grok Build | Relay WebSocket | `grok agent headless --grok-ws-url wss://relay` |
| DeepSeek | Headless | `dsh --profile headless "job" --json` |
| DeepSeek | Retomar sessão headless | `dsh --profile headless "job" --session-id <id>` |

## Configuração

As opções `daemon.enabled`, `daemon.timeout` e `daemon.maxSessions` aparecem nas configurações, mas o código atual não as utiliza.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/harness/)
