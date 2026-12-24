# @omp-provider-capabilities/anonymous-providers

Agrega a OMPv1 proveedores de modelos que no requieren cuenta, mediante `registerProvider`. No usa proxy ni guarda credenciales. **Todos los proveedores están desactivados hasta que los actives.**

## Instalación

```sh
omp plugin install @omp-provider-capabilities/anonymous-providers
```

No está en el marketplace ni lo instala `scripts/install.sh`: hay que instalarlo por su nombre.

## Activar un proveedor

Asigna el valor booleano `true` a `anonymous.<name>.enabled` en `~/.omp/agent/config.yml`:

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  anonymous:
    kilo:
      enabled: true
```

También puedes usar una variable de entorno:

```sh
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_KILO_ENABLED=true     # Modelos gratuitos de Kilo
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_AIHORDE_ENABLED=true  # AI Horde
```

Cualquier otro valor, incluida la cadena `"yes"`, lo deja desactivado. El cambio se aplica la próxima vez que inicies OMP. El aviso de privacidad de los proveedores activos se muestra al comenzar la primera sesión después de iniciar OMP.

En OMP 19.0.1, `omp --model kilo-anon/<id>` no encuentra los id que contienen dos puntos, como los que terminan en `:free`. Con esa opción, usa `kilo-anon/kilo-auto/free`, o elige el modelo dentro de una sesión con `/model`.

## Proveedores

| Proveedor | Nombre en OMP | Modelos | Privacidad | Límites |
|---|---|---|---|---|
| Kilo Gateway, modelos gratuitos | `kilo-anon` | Solo los que el listado marca con `isFree: true` y que generan texto | Kilo registra las solicitudes y puede entrenar con ellas | Límite por dirección IP, sin cifra publicada; la oferta gratuita cambia en cuestión de horas |
| AI Horde | `aihorde-anon` | Modelos de texto con al menos 16,000 tokens de contexto | Los prompts llegan a equipos de voluntarios; se recopilan los prompts y la IP | Prioridad más baja en la cola; los equipos disponibles varían |
| LLM7 | `llm7-anon` | Ninguno | Sin verificar | **Bloqueado**: no se encontró un texto oficial sobre las condiciones del acceso anónimo |

## Antes de activarlos

- **No envíes código ni datos confidenciales.**
- **Kilo**: sus [términos](https://kilo.ai/terms) le permiten usar lo que envías, incluido el código fuente, para mejorar sus servicios. Los modelos gratuitos de NVIDIA que ofrece son solo de prueba y no deben recibir datos personales ni confidenciales.
- **AI Horde**: lee sus [términos](https://aihorde.net/terms) y su [política de privacidad](https://aihorde.net/privacy). Prohíbe los usos relacionados con criptomonedas y los que beneficien a fuerzas policiales, y exige tener más de 13 años.

## Garantías

- **Nunca pasa de gratis a pago**: solo se registran los modelos que el propio listado marca como gratuitos.
- **No vacía el catálogo en silencio**: si el servidor falla o responde algo inválido, se informa un error y OMPv1 conserva la lista en caché durante 24 horas.
- **No sobrescribe tu configuración**: omite cualquier proveedor cuyo nombre o conexión ya exista en tu `models.yml`.
- **Solo HTTPS**, salvo direcciones de loopback para pruebas.

## Más información

- [README del paquete (en inglés)](../../../../packages/anonymous-providers/README.md)
- [Índice en español](../INDEX.md)
