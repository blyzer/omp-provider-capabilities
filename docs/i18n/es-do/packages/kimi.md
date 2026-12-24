# @omp-provider-capabilities/kimi

Clase para usar los modelos de Kimi en bucles de agente desde tu propio código. Para chatear con Kimi en OMP no te hace falta, porque OMPv1 ya lo trae en su catálogo. No registra herramientas de OMP: lo que ofrece es para usarlo desde tu propio código.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/kimi
```

## Uso desde código

`KimiAgentSDK` ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `kimi-k3.1-pro` y la clave se le pasa al constructor.

```ts
import { KimiAgentSDK } from "@omp-provider-capabilities/kimi";
```

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `agentSdk.enabled` | `true` | Activar el wrapper de Agent SDK |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Límites y advertencias

- Se conecta a `https://api.moonshot.cn`, así que la clave tiene que servir para ese endpoint.
- Este paquete no está en el catálogo del marketplace ni lo instala `scripts/install.sh`.

Para controlar Kimi Code como agente, instala [kimi-code](kimi-code.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/kimi/)
