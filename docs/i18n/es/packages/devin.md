# @omp-provider-capabilities/devin

Paquete de Devin para importar desde tu código. No registra herramientas de OMP ni agrega modelos al chat: OMPv1 ya incluye este proveedor de forma nativa. Tampoco está en el marketplace ni lo instala `scripts/install.sh`.

## Qué exporta

- **`DevinAgentSDK`**: implementa la interfaz común `AgentSDK`, pero Devin no tiene una API de chat pública. Por eso `isAvailable()` devuelve `false` y `run()` responde con un error que lo explica, sin enviar nada.
- `DEVIN_PROVIDER_ID`: identificador del proveedor.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/devin
```

## Configuración

No necesita claves ni variables de entorno. El manifiesto declara el ajuste `agentSdk.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada.

## Qué usar en su lugar

Usa el proveedor Devin integrado en OMPv1, que da acceso a los modelos SWE.

## Más información

- [README del paquete (en inglés)](../../../../packages/devin/README.md)
- [Índice en español](../INDEX.md)
