# @omp-provider-capabilities/anonymous-providers

Registra en OMPv1 proveedores de modelos gratis que no piden cuenta ni clave. No usa proxy ni guarda credenciales. Todos vienen **apagados** hasta que tú los prendas.

## Instalación

```sh
omp plugin install @omp-provider-capabilities/anonymous-providers
```

## Prender un proveedor

Con una variable de entorno:

```sh
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_KILO_ENABLED=true     # Modelos gratis de Kilo
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_AIHORDE_ENABLED=true  # AI Horde
```

O en el archivo de configuración:

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  anonymous:
    kilo:
      enabled: true
```

Solo funciona el booleano `true`; con cualquier otro valor, hasta el texto `"yes"`, sigue apagado. El cambio se aplica la próxima vez que inicies OMP. El aviso de privacidad de cada proveedor prendido te sale en la primera sesión después de iniciar OMP.

En OMP 19.0.1, `omp --model kilo-anon/<id>` no encuentra los id que llevan dos puntos, como los que terminan en `:free`. Con esa opción usa `kilo-anon/kilo-auto/free`, o elige el modelo dentro de una sesión con `/model`.

## Proveedores

| Proveedor | Nombre en OMP | Modelos | Privacidad | Límites |
|---|---|---|---|---|
| Kilo Gateway, modelos gratis | `kilo-anon` | Los que Kilo marca como gratis (`isFree: true`) y responden con texto | Kilo registra las solicitudes y puede entrenar con ellas; el nombre del modelo lo avisa | Límite por dirección IP, sin cifra publicada. La lista cambia en cuestión de horas |
| AI Horde | `aihorde-anon` | Los de texto con al menos 16,000 tokens de contexto | Los prompts los procesan voluntarios; se recogen los prompts y tu IP | La prioridad más baja de la cola. Los equipos entran y salen |
| LLM7 | `llm7-anon` | Ninguno | Sin verificar | **Bloqueado**: no se encontraron los términos oficiales del acceso anónimo |

## Antes de prenderlos

- **No envíes código ni datos confidenciales.**
- **Kilo:** sus [términos](https://kilo.ai/terms) le permiten usar lo que envías, incluido tu código fuente, para mejorar sus servicios. Los modelos gratis de NVIDIA que ofrece son solo para pruebas, no para datos personales ni confidenciales.
- **AI Horde:** lee sus [términos](https://aihorde.net/terms) y su [política de privacidad](https://aihorde.net/privacy). Prohíbe usarlo con criptomonedas o en beneficio de cuerpos policiales, y hay que tener más de 13 años.

## Qué garantiza

- **Nunca pasa de gratis a pago.** Solo aparecen los modelos que el propio listado marca como gratis.
- **No te deja sin modelos por un fallo.** Si el servidor no responde bien, OMPv1 conserva la lista que tenía guardada (24 horas).
- **No pisa tu configuración.** Si en tu `models.yml` ya hay un proveedor con el mismo nombre o la misma conexión, se salta el suyo.
- **No toca tus claves.** De `models.yml` solo lee nombres, URL base y `api`.

Este paquete está en npm, pero no en el catálogo del marketplace ni en `scripts/install.sh`: hay que instalarlo por su nombre. Las notas de la investigación están en [docs/research](../../../research/).

[Índice](../INDEX.md) · [Guía de instalación](../INSTALLATION.md) · [Código del paquete](../../../../packages/anonymous-providers/)
