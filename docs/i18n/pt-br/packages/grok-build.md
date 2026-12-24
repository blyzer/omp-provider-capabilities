# @omp-provider-capabilities/grok-build

Permite que o OMPv1 controle o Grok Build como agente de programação externo. O pacote executa `grok agent stdio` e se comunica com ele pelo cliente ACP compartilhado do [harness](harness.md).

## Instalação

```sh
omp plugin install @omp-provider-capabilities/grok-build
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `grok_build_spawn` | Inicia uma sessão do Grok Build. Recebe `task` e, opcionalmente, `workspacePath` |
| `grok_build_status` | Informa o estado da sessão, se há um turno ativo e a duração (os tokens aparecem sempre como 0) |
| `grok_build_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- CLI do Grok Build instalada e autenticada, com `grok agent stdio` disponível.
- Se o executável não estiver no PATH, informe o caminho em `GROK_BUILD_PATH`.

A opção `grok-build.enabled` aparece nas configurações do plugin, mas o código atual não a consulta. Para remover as ferramentas, desinstale o pacote.

## Limites e avisos

- O agente roda como processo filho do OMP, ligado por stdio. Quando o OMP encerra a sessão, ele também para.
- As ferramentas OMP não respondem a pedidos de permissão do agente. Configure as permissões na própria CLI ou use `approve()` no adaptador.
- `grok_build_status` não traz o texto da resposta. As mensagens do agente saem pelos eventos do adaptador (`events()`), acessíveis no seu código.
- Também só pelo código é possível retomar uma sessão, com `resume()`. O adaptador é criado com `createGrokBuildAdapter()`.

## Outros modos

A CLI também tem modo headless (`grok -p`), servidor WebSocket (`grok agent serve`) e relay WebSocket, úteis para execução desacoplada. Este pacote não usa esses modos; veja os comandos na [página do harness](harness.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/grok-build/)
