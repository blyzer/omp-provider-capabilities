# @omp-provider-capabilities/harness

Librería base de todos los adaptadores de harness. Define cómo OMP controla un agente externo y trae el cliente ACP que comparten varios de ellos. No registra herramientas por su cuenta: instala el adaptador que necesites y esta librería viene como dependencia.

## Instalación

No tienes que instalarla aparte para usar los demás paquetes. Si la quieres como dependencia en tu propio código:

```sh
npm install @omp-provider-capabilities/harness
```

## Qué exporta

- **`HarnessDriver`**: interfaz única para controlar agentes de programación externos.
- **`HarnessCapabilities`**: describe lo que soporta cada harness.
- **`HarnessSession`** y **`HarnessEvent`**: sesiones y eventos con el mismo formato en todos los protocolos.
- **`SessionManager`**: lleva las sesiones, sus cambios de estado y el consumo.
- **`AcpClient`** y **`JsonRpcTransport`**: cliente de ACP (Agent Client Protocol) y transporte JSON-RPC 2.0 por stdio.

## Adaptadores disponibles

| Vía | Paquetes |
|---|---|
| SDK del fabricante | [claude-code](claude-code.md), [codex](codex.md), [google-adk](google-adk.md), [copilot](copilot.md), [muse-code-harness](muse-code-harness.md), [opencode-harness](opencode-harness.md) |
| ACP | [grok-build](grok-build.md), [dsh](dsh.md), [kimi-code](kimi-code.md), [kiro-harness](kiro-harness.md), [kilo-code](kilo-code.md), [mistral-vibe](mistral-vibe.md) |

## ACP necesita una conexión activa

Con ACP, el agente corre como proceso hijo de OMP y se comunica por stdio. Si OMP se cierra, el agente también termina. Sirve para sesiones interactivas y para integrarse con un IDE u otra herramienta, pero no para dejar tareas corriendo de fondo ni para CI/CD.

En esos casos, usa directamente el modo headless o de servidor de la CLI:

| Proveedor | Modo | Comando |
|---|---|---|
| Grok Build | Headless, un solo JSON | `grok -p "prompt" --output-format json` |
| Grok Build | Headless con streaming (NDJSON) | `grok -p "prompt" --output-format streaming-json` |
| Grok Build | Servidor WebSocket | `grok agent serve --bind 127.0.0.1:2419 --secret <token>` |
| Grok Build | Relay WebSocket | `grok agent headless --grok-ws-url wss://relay` |
| DeepSeek | Headless (NDJSON) | `dsh --profile headless "job" --json` |
| DeepSeek | Retomar una sesión headless | `dsh --profile headless "job" --session-id <id>` |

## Ajustes

El paquete declara `daemon.enabled` (`false`), `daemon.timeout` (`300` segundos; `0` = nunca) y `daemon.maxSessions` (`10`). Hoy ningún código de este paquete los lee.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/harness/)
