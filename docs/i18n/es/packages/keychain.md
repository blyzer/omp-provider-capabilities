# @omp-provider-capabilities/keychain

Adaptador de credenciales macOS Keychain para capacidades de proveedores de OMP.

## Características

- **Swift Security.framework**: Acceso nativo a macOS Keychain vía Swift
- **Respaldo Security CLI**: Fallback automático a la herramienta de línea de comandos `security`
- **Integración Enchufable**: Funciona con el resolvedor de credenciales de `@omp-provider-capabilities/core`

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/keychain
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/keychain
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/keychain
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/keychain/src/index.ts
```

## Licencia

MIT

