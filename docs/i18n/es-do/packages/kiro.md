# @omp-provider-capabilities/kiro

Identificador y clase de agente de Kiro, para que tu código lo trate igual que a los demás proveedores. Para chatear con Kiro en OMP no te hace falta, porque OMPv1 ya lo soporta de forma nativa. No registra herramientas de OMP: lo que ofrece es para usarlo desde tu propio código.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/kiro
```

## Uso desde código

Kiro no tiene una API pública de chat. Por eso `KiroAgentSDK` no está disponible: `isAvailable()` devuelve `false`, y `run()` devuelve un error que lo explica, sin enviar nada.

```ts
import { KIRO_PROVIDER_ID, KiroAgentSDK } from "@omp-provider-capabilities/kiro";
```

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `agentSdk.enabled` | `true` | Activar el wrapper de Agent SDK |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Límites y advertencias

- Este paquete no está en el catálogo del marketplace ni lo instala `scripts/install.sh`.

Para poner a Kiro a trabajar como agente, instala [kiro-harness](kiro-harness.md), que usa la CLI de Kiro.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/kiro/)
