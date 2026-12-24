# @omp-provider-capabilities/meta

Clase para usar los modelos Muse de Meta (Spark, Wonder, Ember) en bucles de agente desde tu propio código. Para chatear con ellos en OMP no te hace falta, porque OMPv1 ya los trae en su catálogo. No registra herramientas de OMP: lo que ofrece es para usarlo desde tu propio código.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/meta
```

## Uso desde código

`MetaAgentSDK` ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `muse-spark-1.3` y la clave se le pasa al constructor.

```ts
import { MetaAgentSDK } from "@omp-provider-capabilities/meta";
```

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `agentSdk.enabled` | `true` | Activar el wrapper de Agent SDK |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Límites y advertencias

- Este paquete no está en el catálogo del marketplace ni lo instala `scripts/install.sh`.

Para controlar Muse Code como agente, instala [muse-code-harness](muse-code-harness.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/meta/)
