# @omp-provider-capabilities/kimi

Bucle de agente para los modelos de Kimi, pensado para importarlo desde tu código. No registra herramientas de OMP ni agrega modelos al chat: OMPv1 ya incluye este proveedor de forma nativa. Tampoco está en el marketplace ni lo instala `scripts/install.sh`.

## Qué exporta

- **`KimiAgentSDK`**: ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `kimi-k3.1-pro`.
- `KIMI_PROVIDER_ID`: identificador del proveedor.

```typescript
import { KimiAgentSDK } from "@omp-provider-capabilities/kimi";

const agent = new KimiAgentSDK(apiKey);
const result = await agent.run("Hola", { model: "kimi-k3.1-pro" });
console.log(result.error ?? result.output);
```

`result.history` contiene la conversación y puede pasarse a la siguiente ejecución, incluso con otro proveedor.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/kimi
```

## Configuración

La clase recibe la clave de API en el constructor; no lee variables de entorno. El manifiesto declara el ajuste `agentSdk.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada.

## Paquetes relacionados

- Para usar Kimi Code como agente externo, instala [kimi-code](kimi-code.md).

## Más información

- [README del paquete (en inglés)](../../../../packages/kimi/README.md)
- [Índice en español](../INDEX.md)
