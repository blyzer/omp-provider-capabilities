# Capacidades de Provedores e Execução em Lote do OMP

Este repositório contém extensões para OhMyPi (OMP) que fornecem recursos nativos de provedores, execução em lote, resolução de credenciais e registro de capacidades.

## Estrutura

| Diretório | Versão | Linguagem | Status |
|---|---|---|---|
| `omp1/` | OMPv1 | TypeScript | Implementação atual |
| `omp2/` | OMPv2 | Python | Extensões adicionais |

## Recursos

- **Registro de Capacidades de Provedores** — Rastreia recursos específicos de provedores, compatibilidade de modelos, status beta e incompatibilidades conhecidas.
- **Execução em Lote** — Integração com Anthropic Message Batches e OpenAI Batch API com estado durável.
- **Resolução de Credenciais** — Resolução de credenciais multi-fonte com manipulação segura de segredos.
- **Recursos Beta** — Configuração de recursos beta do Anthropic (Advisor, Tool Search, Programmatic Tools).
- **Comandos e Ferramentas** — Ferramentas invocáveis por LLM para gerenciamento de lotes e informações de provedores.
- **Orquestração de Harness** — 23 adaptadores para controlar agentes de codificação IA através de uma interface unificada.
- **Isolamento com Sandbox** — 4 provedores de sandbox (JustBash, OVNFS, Vercel, E2B/VibeMon).
- **Compatibilidade com AI SDK** — Wrapper `AISDKHarnessAgent` para hooks React `useChat` e renderização UI.

## Referências

- Repositório OMP: `~/repositories/omp/` (oh-my-pi, commit `0831a640c8`)
- Matriz de Capacidades: `omp2/docs/research/provider-capabilities/CAPABILITY_MATRIX.md`
- RFC A: Configuração Unificada de Extensões — `omp2/docs/research/provider-capabilities/RFC_A.md`
- RFC B: Batch API Nativo — `omp2/docs/research/provider-capabilities/RFC_B.md`
