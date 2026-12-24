# @omp-provider-capabilities/deepseek

Bucle de agente para los modelos de DeepSeek, pensado para importarlo desde tu código. No registra herramientas de OMP ni agrega modelos al chat: OMPv1 ya incluye este proveedor de forma nativa. Tampoco está en el marketplace ni lo instala `scripts/install.sh`.

## Qué exporta

- **`DeepSeekAgentSDK`**: ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `deepseek-v4-pro`.
- `DEEPSEEK_PROVIDER_ID`: identificador del proveedor.

```typescript
import { DeepSeekAgentSDK } from "@omp-provider-capabilities/deepseek";

const agent = new DeepSeekAgentSDK(apiKey);
const result = await agent.run("Hola", { model: "deepseek-v4-pro" });
console.log(result.error ?? result.output);
```

`result.history` contiene la conversación y puede pasarse a la siguiente ejecución, incluso con otro proveedor.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/deepseek
```

## Configuración

La clase recibe la clave de API en el constructor; no lee variables de entorno. El manifiesto declara el ajuste `agentSdk.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada.

## Paquetes relacionados

- Para usar DeepSeek Harness como agente externo, instala [dsh](dsh.md).

Si continúas con herramientas una conversación que empezó con otro proveedor, la clase desactiva el razonamiento, porque DeepSeek rechaza los turnos anteriores que no incluyen el suyo.

## Más información

- [README del paquete (en inglés)](../../../../packages/deepseek/README.md)
- [Índice en español](../INDEX.md)
