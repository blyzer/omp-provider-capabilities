# Capacidades de Proveedores y Ejecución por Lotes de OMP

Este repositorio contiene extensiones para OhMyPi (OMP) que proporcionan características nativas de proveedores, ejecución por lotes, resolución de credenciales y registro de capacidades.

## Estructura

| Directorio | Versión | Lenguaje | Estado |
|---|---|---|---|
| `omp1/` | OMPv1 | TypeScript | Implementación actual |
| `omp2/` | OMPv2 | Python | Extensiones adicionales |

## Características

- **Registro de Capacidades de Proveedores** — Rastrea características específicas de proveedores, compatibilidad de modelos, estado beta e incompatibilidades conocidas.
- **Ejecución por Lotes** — Integración con Anthropic Message Batches y OpenAI Batch API con estado durable.
- **Resolución de Credenciales** — Resolución de credenciales multi-fuente con manejo seguro de secretos.
- **Características Beta** — Configuración de características beta de Anthropic (Advisor, Tool Search, Programmatic Tools).
- **Comandos y Herramientas** — Herramientas invocables por LLM para gestión de lotes e información de proveedores.
- **Orquestación de Harness** — 23 adaptadores para controlar agentes de codificación IA a través de una interfaz unificada.
- **Aislamiento con Sandbox** — 4 proveedores de sandbox (JustBash, OVNFS, Vercel, E2B/VibeMon).
- **Compatibilidad con AI SDK** — Wrapper `AISDKHarnessAgent` para hooks React `useChat` y renderizado UI.

## Referencias

- Repositorio OMP: `~/repositories/omp/` (oh-my-pi, commit `0831a640c8`)
- Matriz de Capacidades: `omp2/docs/research/provider-capabilities/CAPABILITY_MATRIX.md`
- RFC A: Configuración Unificada de Extensiones — `omp2/docs/research/provider-capabilities/RFC_A.md`
- RFC B: Batch API Nativo — `omp2/docs/research/provider-capabilities/RFC_B.md`
