# @omp-provider-capabilities/harness

Biblioteca con la base común de todos los adaptadores de harness. No es una extensión: no registra herramientas. Instala el adaptador del agente que quieras usar y esta biblioteca llegará como dependencia.

## Qué exporta

- **`HarnessDriver`**: interfaz única para controlar agentes de programación externos.
- **`HarnessCapabilities`**, **`HarnessSession`** y **`HarnessEvent`**: capacidades, sesiones y eventos normalizados.
- **`SessionManager`**: seguimiento de sesiones, transiciones de estado y consumo acumulado.
- **`AcpClient`**: cliente de ACP (Agent Client Protocol) sobre JSON-RPC 2.0 y stdio.
- **`JsonRpcTransport`**: capa de transporte JSON-RPC 2.0.

## Adaptadores disponibles

- **Con SDK**: [claude-code](claude-code.md), [codex](codex.md), [google-adk](google-adk.md), [copilot](copilot.md), [muse-code-harness](muse-code-harness.md) y [opencode-harness](opencode-harness.md).
- **Con ACP**: [grok-build](grok-build.md), [dsh](dsh.md), [kimi-code](kimi-code.md), [kiro-harness](kiro-harness.md), [kilo-code](kilo-code.md) y [mistral-vibe](mistral-vibe.md).

## ACP necesita una conexión stdio activa

El agente se ejecuta como proceso hijo de OMP. Si OMP termina, el agente también. Por eso los adaptadores ACP sirven para sesiones interactivas y para integrarse con IDE o con otras herramientas, pero no para tareas en segundo plano que deban sobrevivir a OMP ni para CI/CD.

En esos casos, usa directamente la CLI del fabricante:

| Proveedor | Modo | Comando |
|---|---|---|
| Grok Build | Headless | `grok -p "prompt" --output-format json` |
| Grok Build | Headless con streaming | `grok -p "prompt" --output-format streaming-json` |
| Grok Build | Servidor WebSocket | `grok agent serve --bind 127.0.0.1:2419 --secret <token>` |
| Grok Build | Relay WebSocket | `grok agent headless --grok-ws-url wss://relay` |
| DeepSeek | Headless | `dsh --profile headless "job" --json` |
| DeepSeek | Reanudar en modo headless | `dsh --profile headless "job" --session-id <id>` |

## Ajustes

El manifiesto declara `daemon.enabled`, `daemon.timeout` y `daemon.maxSessions`, pero la biblioteca aún no incluye un daemon, así que no tienen efecto.

## Instalación

```sh
npm install @omp-provider-capabilities/harness
```

Solo necesitas este comando si vas a escribir tu propio adaptador. Los paquetes que necesitan la biblioteca ya la instalan.

## Más información

- [README del paquete (en inglés)](../../../../packages/harness/README.md)
- [Índice en español](../INDEX.md)
