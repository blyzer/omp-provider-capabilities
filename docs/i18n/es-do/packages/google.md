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

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `agentSdk.enabled` | `true` | Activar el wrapper de Agent SDK |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Límites y advertencias

- `isAvailable()` devuelve `true` con solo pasar la clave; no comprueba si es válida.
- Este paquete no está en el catálogo del marketplace ni lo instala `scripts/install.sh`.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/google/)
