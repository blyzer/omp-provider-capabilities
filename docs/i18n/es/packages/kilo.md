# @omp-provider-capabilities/kilo

Bucle de agente para el gateway de Kilo, que reúne más de 500 modelos de más de 60 proveedores, pensado para importarlo desde tu código. No registra herramientas de OMP ni agrega modelos al chat: OMPv1 ya incluye este proveedor de forma nativa. Tampoco está en el marketplace ni lo instala `scripts/install.sh`.

## Qué exporta

- **`KiloAgentSDK`**: ejecuta un bucle de agente de varios turnos con tus propias herramientas. El modelo por defecto es `kilo-auto/efficient`.
- `KILO_PROVIDER_ID`: identificador del proveedor.

```typescript
import { KiloAgentSDK } from "@omp-provider-capabilities/kilo";

const agent = new KiloAgentSDK(apiKey);
const result = await agent.run("Hola", { model: "kilo-auto/efficient" });
console.log(result.error ?? result.output);
```

`result.history` contiene la conversación y puede pasarse a la siguiente ejecución, incluso con otro proveedor.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/kilo
```

## Configuración

La clase recibe la clave de API en el constructor; no lee variables de entorno. El manifiesto declara el ajuste `agentSdk.enabled` (activado por defecto), pero la extensión todavía no lo consulta: cambiarlo no desactiva nada.

## Paquetes relacionados

- Para usar Kilo Code como agente externo, instala [kilo-code](kilo-code.md).
- Para usar los modelos gratuitos de Kilo sin cuenta, consulta [anonymous-providers](anonymous-providers.md).

## Más información

- [README del paquete (en inglés)](../../../../packages/kilo/README.md)
- [Índice en español](../INDEX.md)
