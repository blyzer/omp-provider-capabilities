# @omp-provider-capabilities/harness

Orquestación multi-harness para tiempos de ejecución de agentes de codificación IA. Controla 23 agentes de codificación IA diferentes a través de una interfaz unificada con ejecución en sandbox y compatibilidad con AI SDK.

## Características

- **23 Adaptadores de Harness**: Claude Code, Codex, OMP/Pi, DSH, Devin, Qwen Code, Kiro, Kilo Code, Kimi Code, Mistral Vibe, Hermes Agent, Xiaomi MiMo Code, Command Code, OpenCode, Cline, Cursor, Deep Agents, fx, GitHub Copilot, Grok Build, Meta Muse Code, JetBrains Junie, Antigravity CLI
- **Ejecución en Sandbox**: 4 proveedores de sandbox — JustBash (en proceso), OVNFS (sistema de archivos copy-on-write), Vercel Sandbox, E2B/VibeMon (microVMs)
- **Compatibilidad con AI SDK**: Wrapper `AISDKHarnessAgent` para hooks React `useChat` y renderizado UI
- **Gestión de Sesiones**: Sesiones duraderas con normalización de eventos, seguimiento de uso y recuperación
- **Selección Basada en Capacidades**: Selección determinista de harness basada en protocolo, capacidades y preferencias

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/harness
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/harness
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/harness
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/harness/src/index.ts
```

## Licencia

MIT

