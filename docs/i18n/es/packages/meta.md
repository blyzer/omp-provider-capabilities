# @omp-provider-capabilities/meta

Bucle de agente para los modelos Muse de Meta (Spark, Wonder y Ember), pensado para importarlo desde tu código. No registra herramientas de OMP ni agrega modelos al chat: OMPv1 ya incluye este proveedor de forma nativa. Tampoco está en el marketplace ni lo instala `scripts/install.sh`.

## Qué exporta

- **`MetaAgentSDK`**: ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `muse-spark-1.3`.
- `META_PROVIDER_ID`: identificador del proveedor.

```typescript
import { MetaAgentSDK } from "@omp-provider-capabilities/meta";

const agent = new MetaAgentSDK(apiKey);
const result = await agent.run("Hola", { model: "muse-spark-1.3" });
console.log(result.error ?? result.output);
```

`result.history` contiene la conversación y puede pasarse a la siguiente ejecución, incluso con otro proveedor.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/meta
```

## Configuración

La clase recibe la clave de API en el constructor; no lee variables de entorno. El manifiesto declara el ajuste `agentSdk.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada.

## Paquetes relacionados

- Para usar Muse Code como agente externo, instala [muse-code-harness](muse-code-harness.md).

## Más información

- [README del paquete (en inglés)](../../../../packages/meta/README.md)
- [Índice en español](../INDEX.md)
