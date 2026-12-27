# @omp-provider-capabilities/google

Clase para usar los modelos Gemini en bucles de agente desde tu propio código. Para chatear con Gemini en OMP no te hace falta, porque OMPv1 ya lo trae en su catálogo. No registra herramientas de OMP: lo que ofrece es para usarlo desde tu propio código.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/google
```

## Uso desde código

`GoogleAgentSDK` ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `gemini-flash-latest` y la clave se le pasa al constructor.

```ts
import { GoogleAgentSDK } from "@omp-provider-capabilities/google";
```

Siempre llama a la API HTTP de Gemini con esa clave. No usa `@google/adk` ni necesita dependencias opcionales.

## Cuál usar

| Lo que necesitas | Qué usar |
|---|---|
| Gemini como proveedor de chat | El catálogo nativo de OMPv1 |
| Google ADK como harness externo | [google-adk](google-adk.md) |
| La CLI de Google Antigravity | El soporte nativo de OMPv1 |

## Gemini API CLI

La [Gemini API CLI](https://github.com/google-gemini/gemini-api-cli) de Google (`gemini-api`) le da a un agente comandos de shell para generar música y video, analizar archivos y videos de YouTube, transcribir grabaciones y ejecutar Deep Research. No te hace falta este paquete ni un adaptador: OMPv1 puede usarla con la skill de Google. [Instala la CLI](https://github.com/google-gemini/gemini-api-cli#installation), define `GEMINI_API_KEY` con una clave de [Google AI Studio](https://aistudio.google.com/api-keys) (la CLI no lee `GOOGLE_API_KEY`), agrega la skill con este comando y reinicia OMP:

```sh
npx skills add google-gemini/gemini-skills --skill gemini-api-cli -g
```

La CLI está en beta y la mayoría de sus modelos por defecto necesitan una clave de pago.

## Límites y advertencias

- `isAvailable()` devuelve `true` con solo pasar la clave; no comprueba si es válida.
- Este paquete no está en el catálogo del marketplace ni lo instala `scripts/install.sh`.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/google/)
