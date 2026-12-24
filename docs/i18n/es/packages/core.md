# @omp-provider-capabilities/core

Biblioteca con la infraestructura que comparten los demás paquetes. No es una extensión: no registra herramientas y normalmente se instala sola, como dependencia de un proveedor o de un harness.

## Qué ofrece

- **Lotes**: máquina de estados, persistencia en JSON, evaluación de elegibilidad, un cliente para API compatibles con OpenAI y `registerBatchTools`, que crea las herramientas `*_batch_submit` y `*_batch_job`.
- **Credenciales**: `CredentialResolver` solo comprueba si están las variables de entorno que exige cada API de lotes. De la autenticación se encarga OMP.
- **Registro de capacidades**: `CapabilityRegistry` y `BetaFeatureRegistry` describen lo que admite cada proveedor.
- **Bucles de agente**: la interfaz `AgentSDK`, `AgentSDKRegistry` y las funciones `runAgentLoop`, `runChatCompletionsAgent` y `runResponsesAgent`.
- **MCP**: reexporta el `@modelcontextprotocol/sdk` oficial, con funciones auxiliares como `createMCPServer`.
- **Ajustes**: `getSettings`, `writeSettings` y `getAllSettings`.
- **Registro de proveedores por tabla**: `createTableRegistrar`, que usa `anonymous-providers`.

## Ajustes

`getSettings` lee la sección `ompProviderCapabilities` de `~/.omp/agent/config.yml`. Las variables de entorno `OMP_PROVIDER_CAPABILITIES_*` tienen prioridad sobre el archivo. Si defines `PI_CODING_AGENT_DIR`, el archivo se busca en ese directorio.

| Ajuste | Valores | Por defecto |
|---|---|---|
| `ui.language` | `en`, `es`, `zh`, `pt` | `en` |

`ui.language` solo cambia el valor que aparece en el resumen de ajustes; los textos siguen en inglés. Se lee únicamente de `config.yml`, no de las variables de entorno.

## Instalación

```sh
npm install @omp-provider-capabilities/core
```

Solo necesitas este comando si vas a importar la biblioteca desde tu propio código. Los paquetes que la necesitan ya la instalan.

## Más información

- [README del paquete (en inglés)](../../../../packages/core/README.md)
- [Índice en español](../INDEX.md)
