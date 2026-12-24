# @omp-provider-capabilities/devin

Identificador y clase de agente de Devin, para que tu código lo trate igual que a los demás proveedores. Para usar Devin y sus modelos SWE en OMP, usa el proveedor que OMPv1 ya trae integrado. No registra herramientas de OMP: lo que ofrece es para usarlo desde tu propio código.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/devin
```

## Uso desde código

Devin no tiene una API pública de chat. Por eso `DevinAgentSDK` no está disponible: `isAvailable()` devuelve `false`, y `run()` devuelve un error que lo explica, sin enviar nada.

```ts
import { DEVIN_PROVIDER_ID, DevinAgentSDK } from "@omp-provider-capabilities/devin";
```

## Ajustes

| Ajuste | Valor por defecto | Para qué es |
|---|---|---|
| `agentSdk.enabled` | `true` | Activar el wrapper de Agent SDK |

El paquete declara este ajuste y OMPv1 lo muestra en su interfaz, pero el código todavía no lo lee: cambiarlo no apaga nada.

## Límites y advertencias

- Este paquete no está en el catálogo del marketplace ni lo instala `scripts/install.sh`.

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/devin/)
