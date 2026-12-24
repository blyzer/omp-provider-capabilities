# @omp-provider-capabilities/kimi-code

Permite que o OMPv1 controle o Kimi Code como agente de programação externo. O pacote executa `kimi acp` e se comunica com ele pelo cliente ACP compartilhado do [harness](harness.md).

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kimi-code
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `kimi_code_spawn` | Inicia uma sessão do Kimi Code. Recebe `task` e, opcionalmente, `workspacePath` |
| `kimi_code_status` | Informa o estado da sessão, se há um turno ativo e a duração (os tokens aparecem sempre como 0) |
| `kimi_code_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- CLI do Kimi Code instalada e autenticada, com `kimi acp` disponível.
- Se o executável não estiver no PATH, informe o caminho em `KIMI_CODE_PATH`.

A opção `kimi-code.enabled` aparece nas configurações do plugin, mas o código atual não a consulta. Para remover as ferramentas, desinstale o pacote.

## Limites e avisos

- O agente roda como processo filho do OMP, ligado por stdio. Quando o OMP encerra a sessão, ele também para.
- As ferramentas OMP não respondem a pedidos de permissão do agente. Configure as permissões na própria CLI ou use `approve()` no adaptador.
- `kimi_code_status` não traz o texto da resposta. As mensagens do agente saem pelos eventos do adaptador (`events()`), acessíveis no seu código.
- Também só pelo código é possível retomar uma sessão, com `resume()`. O adaptador é criado com `createKimiCodeAdapter()`.

## Outros modos

A CLI também oferece um servidor web com API REST e WebSocket (`kimi web`) e um modo headless (`kimi -p`). Este pacote não os utiliza.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/kimi-code/)
