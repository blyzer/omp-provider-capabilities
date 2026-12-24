# @omp-provider-capabilities/google

Bucle de agente para los modelos Gemini, pensado para importarlo desde tu código. No registra herramientas de OMP ni agrega modelos al chat: OMPv1 ya incluye este proveedor de forma nativa. Tampoco está en el marketplace ni lo instala `scripts/install.sh`.

## Qué exporta

- **`GoogleAgentSDK`**: ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `gemini-flash-latest`.
- `GOOGLE_PROVIDER_ID`: identificador del proveedor.

```typescript
import { GoogleAgentSDK } from "@omp-provider-capabilities/google";

const agent = new GoogleAgentSDK(apiKey);
const result = await agent.run("Hola", { model: "gemini-flash-latest" });
console.log(result.error ?? result.output);
```

`result.history` contiene la conversación y puede pasarse a la siguiente ejecución, incluso con otro proveedor.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/google
```

## Configuración

La clase recibe la clave de API en el constructor; no lee variables de entorno. Siempre llama a la API HTTP de Gemini con esa clave: no usa `@google/adk` ni necesita dependencias opcionales.

El manifiesto declara el ajuste `agentSdk.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada.

## Paquetes relacionados

- Para consultar Gemini en segundo plano desde OMP con Google ADK, usa [google-adk](google-adk.md).
- Google Antigravity es nativo de OMPv1.

## Más información

- [README del paquete (en inglés)](../../../../packages/google/README.md)
- [Índice en español](../INDEX.md)
