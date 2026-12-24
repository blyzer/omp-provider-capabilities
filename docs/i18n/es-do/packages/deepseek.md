# @omp-provider-capabilities/deepseek

Clase para usar los modelos de DeepSeek (V3, R1, V4-Pro) en bucles de agente desde tu propio código. Para chatear con DeepSeek en OMP no te hace falta, porque OMPv1 ya lo soporta de forma nativa. No registra herramientas de OMP: lo que ofrece es para usarlo desde tu propio código.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/deepseek
```

## Uso desde código

`DeepSeekAgentSDK` ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `deepseek-v4-pro` y la clave se le pasa al constructor.

```ts
import { DeepSeekAgentSDK } from "@omp-provider-capabilities/deepseek";
```

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `agentSdk.enabled` | `true` | Activar el wrapper de Agent SDK |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Límites y advertencias

- Si usas herramientas y el historial trae turnos de otro proveedor, el razonamiento se desactiva, porque DeepSeek rechaza esos turnos.
- Este paquete no está en el catálogo del marketplace ni lo instala `scripts/install.sh`.

Para controlar DeepSeek Harness como agente, instala [dsh](dsh.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/deepseek/)
