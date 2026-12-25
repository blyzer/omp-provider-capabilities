# @omp-provider-capabilities/harness

Biblioteca comum aos adaptadores que controlam agentes de programação externos. Define um contrato único, normaliza os eventos e inclui o cliente ACP. Não é uma extensão nem regista ferramentas: instale o adaptador do agente que pretende usar.

## O que exporta

| Exportação | Função |
|---|---|
| `HarnessDriver` | Interface única para controlar um agente externo |
| `HarnessCapabilities` | Descreve o que cada harness suporta |
| `HarnessSession`, `HarnessEvent` | Sessões e eventos normalizados, iguais em todos os protocolos |
| `SessionManager` | Acompanha as sessões, as mudanças de estado e o consumo |
| `AcpClient` | Cliente do Agent Client Protocol (JSON-RPC 2.0 sobre stdio) |
| `JsonRpcTransport` | Transporte JSON-RPC 2.0 sobre stdio |

## Adaptadores

- Com o SDK do fabricante: [claude-code](claude-code.md), [codex](codex.md), [google-adk](google-adk.md), [copilot](copilot.md), [muse-code-harness](muse-code-harness.md), [opencode-harness](opencode-harness.md)
- Com ACP: [grok-build](grok-build.md), [dsh](dsh.md), [kimi-code](kimi-code.md), [kiro-harness](kiro-harness.md), [kilo-code](kilo-code.md), [mistral-vibe](mistral-vibe.md)

Cada adaptador regista três ferramentas: `*_spawn`, `*_status` e `*_cancel`.

## Instalação

Os adaptadores já instalam esta biblioteca. Para a usar no seu próprio código:

```sh
npm install @omp-provider-capabilities/harness
```

## Limites do ACP

As ferramentas OMP recusam automaticamente os pedidos de permissão dos agentes ACP: conceda antes as permissões em cada CLI.

Um agente ACP é um processo filho do OMP e depende de uma ligação stdio aberta: se o OMP terminar, o agente termina também. O ACP adequa-se a sessões interativas e à integração com IDE, mas não a tarefas que devam continuar sozinhas. Para CI ou execução em segundo plano, use os modos próprios de cada CLI:

| Agente | Modo | Comando |
|---|---|---|
| Grok Build | Headless | `grok -p "prompt" --output-format json` |
| Grok Build | Headless com streaming | `grok -p "prompt" --output-format streaming-json` |
| Grok Build | Servidor WebSocket | `grok agent serve --bind 127.0.0.1:2419 --secret <token>` |
| Grok Build | Relay WebSocket | `grok agent headless --grok-ws-url wss://relay` |
| DeepSeek | Headless | `dsh --profile headless "job" --json` |
| DeepSeek | Retomar em modo headless | `dsh --profile headless "job" --session-id <id>` |

## Definições

O pacote declara `daemon.enabled` (`false`), `daemon.timeout` (`300` segundos; `0` significa sem limite) e `daemon.maxSessions` (`10`, entre 1 e 100).

O código desta biblioteca não consulta estas definições, por isso alterá-las não tem efeito nos adaptadores.

[README do pacote (em inglês)](../../../../packages/harness/README.md) · [Índice](../INDEX.md)
