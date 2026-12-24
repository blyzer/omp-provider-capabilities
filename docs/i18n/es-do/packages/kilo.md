# @omp-provider-capabilities/kilo

Clase para usar el gateway de Kilo, con más de 500 modelos de más de 60 proveedores, en bucles de agente desde tu propio código. Para chatear en OMP no te hace falta, porque OMPv1 ya trae Kilo en su catálogo. No registra herramientas de OMP: lo que ofrece es para usarlo desde tu propio código.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/kilo
```

## Uso desde código

`KiloAgentSDK` ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `kilo-auto/efficient` y la clave se le pasa al constructor.

```ts
import { KiloAgentSDK } from "@omp-provider-capabilities/kilo";
```

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `agentSdk.enabled` | `true` | Activar el wrapper de Agent SDK |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Límites y advertencias

- Necesita una clave de Kilo. Para los modelos gratis que no piden cuenta, mira [anonymous-providers](anonymous-providers.md).
- Este paquete no está en el catálogo del marketplace ni lo instala `scripts/install.sh`.

Para controlar Kilo Code como agente, instala [kilo-code](kilo-code.md).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/kilo/)
