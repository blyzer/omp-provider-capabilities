# @omp-provider-capabilities/kiro

Paquete de Kiro para importar desde tu código. No registra herramientas de OMP ni agrega modelos al chat: OMPv1 ya incluye este proveedor de forma nativa. Tampoco está en el marketplace ni lo instala `scripts/install.sh`.

## Qué exporta

- **`KiroAgentSDK`**: implementa la interfaz común `AgentSDK`, pero Kiro no tiene una API de chat pública. Por eso `isAvailable()` devuelve `false` y `run()` responde con un error que lo explica, sin enviar nada.
- `KIRO_PROVIDER_ID`: identificador del proveedor.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/kiro
```

## Configuración

No necesita claves ni variables de entorno. El manifiesto declara el ajuste `agentSdk.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada.

## Qué usar en su lugar

- Para el chat, usa el proveedor Kiro integrado en OMPv1.
- Para usar Kiro como agente externo, instala [kiro-harness](kiro-harness.md).

## Más información

- [README del paquete (en inglés)](../../../../packages/kiro/README.md)
- [Índice en español](../INDEX.md)
