# @omp-provider-capabilities/core

Librería con la infraestructura que comparten los demás paquetes. No es una extensión: no registra herramientas y no hay que instalarla a mano, porque los paquetes de proveedores la traen como dependencia. OMPv1 ya se encarga de la autenticación, el aislamiento, las sesiones y el registro de herramientas; aquí solo está lo que le falta.

## Instalación

No tienes que instalarla aparte para usar los demás paquetes. Si la quieres como dependencia en tu propio código:

```sh
npm install @omp-provider-capabilities/core
```

## Qué exporta

| Área | Exportaciones principales |
|---|---|
| Batch | `BatchClient`, `OpenAICompatibleBatchClient`, `BatchStore`, `BatchEligibility`, `registerBatchTools` |
| Credenciales y capacidades | `CredentialResolver`, `CapabilityRegistry`, `BetaFeatureRegistry` |
| Bucles de agente | `runAgentLoop`, `runChatCompletionsAgent`, `runResponsesAgent`, `AgentSDKRegistry` |
| MCP | `McpServer`, `Client`, los transportes stdio, SSE y HTTP del `@modelcontextprotocol/sdk` oficial, `createMCPServer` y `z` (Zod) |
| Ajustes | `getSettings`, `writeSettings`, `getAllSettings`, `setSettingValue`, `discoverPackages` |
| Proveedores | `createTableRegistrar`, que registra proveedores a partir de una tabla |

## Configuración

- Los ajustes del proyecto van en `~/.omp/agent/config.yml`, bajo `ompProviderCapabilities`. Si OMP define `PI_CODING_AGENT_DIR`, se usa ese directorio.
- En `getSettings`, las variables `OMP_PROVIDER_CAPABILITIES_*` tienen prioridad sobre el archivo.
- `ui.language` (`en` por defecto, `es`, `zh` o `pt`) solo cambia el valor que sale en el resumen de ajustes; los textos siguen en inglés. Se lee únicamente de `config.yml`, no de las variables de entorno.

## Ten en cuenta

- `writeSettings` conserva las demás claves de `config.yml`, pero borra los comentarios del archivo.
- `BatchStore` guarda los trabajos en `.batch-store.json`, en el directorio de trabajo, con sus prompts y resultados. No lo subas al repositorio.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/core/)
