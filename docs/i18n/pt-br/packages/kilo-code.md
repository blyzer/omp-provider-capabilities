# @omp-provider-capabilities/kilo-code

Permite que o OMPv1 controle o Kilo Code como agente de programação externo. O pacote executa `kilo acp` e se comunica com ele pelo cliente ACP compartilhado do [harness](harness.md).

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kilo-code
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `kilo_code_spawn` | Inicia uma sessão do Kilo Code. Recebe `task` e, opcionalmente, `workspacePath` |
| `kilo_code_status` | Informa o estado da sessão, se há um turno ativo e a duração (os tokens aparecem sempre como 0) |
| `kilo_code_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- CLI do Kilo Code instalada e autenticada, com `kilo acp` disponível.
- Se o executável não estiver no PATH, informe o caminho em `KILO_CODE_PATH`.

A opção `kilo-code.enabled` aparece nas configurações do plugin, mas o código atual não a consulta. Para remover as ferramentas, desinstale o pacote.

## Limites e avisos

- O agente roda como processo filho do OMP, ligado por stdio. Quando o OMP encerra a sessão, ele também para.
- As ferramentas OMP não respondem a pedidos de permissão do agente. Configure as permissões na própria CLI ou use `approve()` no adaptador.
- `kilo_code_status` não traz o texto da resposta. As mensagens do agente saem pelos eventos do adaptador (`events()`), acessíveis no seu código.
- Também só pelo código é possível retomar uma sessão, com `resume()`. O adaptador é criado com `createKiloCodeAdapter()`.

## Outros modos

A CLI também tem modo servidor (`kilo serve`), conexão a um servidor em execução (`kilo attach`) e relay remoto (`kilo remote`). Este pacote não os utiliza.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/kilo-code/)
