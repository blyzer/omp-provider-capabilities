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

## Paquetes relacionados

- Para consultar Gemini en segundo plano desde OMP con Google ADK, usa [google-adk](google-adk.md).
- Google Antigravity es nativo de OMPv1.

## Gemini API CLI

La [Gemini API CLI](https://github.com/google-gemini/gemini-api-cli) de Google (`gemini-api`) da a un agente comandos de shell para generar música y vídeo, analizar archivos y vídeos de YouTube, transcribir grabaciones y ejecutar Deep Research. No necesita este paquete ni un adaptador: OMPv1 puede usarla mediante la skill de Google. [Instala la CLI](https://github.com/google-gemini/gemini-api-cli#installation), define `GEMINI_API_KEY` con una clave de [Google AI Studio](https://aistudio.google.com/api-keys) (la CLI no lee `GOOGLE_API_KEY`), añade la skill con este comando y reinicia OMP:

```sh
npx skills add google-gemini/gemini-skills --skill gemini-api-cli -g
```

La CLI está en beta y la mayoría de sus modelos por defecto necesitan una clave de pago.

## Más información

- [README del paquete (en inglés)](../../../../packages/google/README.md)
- [Índice en español](../INDEX.md)
