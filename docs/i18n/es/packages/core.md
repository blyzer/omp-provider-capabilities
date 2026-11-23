# @omp-provider-capabilities/core

Infraestructura compartida para capacidades de proveedores de OMP.

## Características

- **Ejecución por Lotes**: Máquina de estados, persistencia, evaluación de elegibilidad, cliente compatible con OpenAI
- **Resolución de Credenciales**: Adaptadores de credenciales enchufables (variables de entorno, credenciales almacenadas de OMP, macOS Keychain)
- **Registro de Capacidades**: Metadatos de capacidades del proveedor y descubrimiento
- **Protocolo A2A**: Delegación cruzada entre proveedores (Linux Foundation Agent-to-Agent v1.0)
- **ACP**: Protocolo de Cliente de Agente para comunicación IDE-agente (JSON-RPC 2.0)
- **MCP**: Cliente de Protocolo de Contexto de Modelo para compartir herramientas entre agentes
- **Agent SDK**: Wrapper unificado para frameworks nativos de agentes del proveedor
- **Características Beta**: Gestión de configuración beta del proveedor

## Instalación

Instalar vía el gestor de plugins de OMP:

```sh
omp plugin install @omp-provider-capabilities/core
```

Instalar desde GitHub:

```sh
omp plugin install https://github.com/blyzer/omp-provider-capabilities/tree/main/packages/core
```

Enlazar un checkout local:

```sh
omp plugin link /path/to/omp-provider-capabilities/packages/core
```

Cargar la fuente de la extensión para una invocación:

```sh
omp -e /path/to/omp-provider-capabilities/packages/core/src/index.ts
```

## Licencia

MIT

