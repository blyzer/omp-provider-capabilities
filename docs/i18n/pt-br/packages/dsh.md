# @omp-provider-capabilities/dsh

Permite que o OMPv1 controle o DeepSeek Harness (DSH) como agente de programação externo. O pacote executa `dsh acp` e se comunica com ele pelo cliente ACP compartilhado do [harness](harness.md).

## Instalação

```sh
omp plugin install @omp-provider-capabilities/dsh
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `dsh_spawn` | Inicia uma sessão do DeepSeek Harness (DSH). Recebe `task` e, opcionalmente, `workspacePath` |
| `dsh_status` | Informa o estado da sessão, se há um turno ativo e a duração (os tokens aparecem sempre como 0) |
| `dsh_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- CLI do DSH instalada e autenticada, com `dsh acp` disponível.
- Se o executável não estiver no PATH, informe o caminho em `DSH_PATH`.

A opção `dsh.enabled` aparece nas configurações do plugin, mas o código atual não a consulta. Para remover as ferramentas, desinstale o pacote.

## Limites e avisos

- O agente roda como processo filho do OMP, ligado por stdio. Quando o OMP encerra a sessão, ele também para.
- As ferramentas OMP não respondem a pedidos de permissão do agente. Configure as permissões na própria CLI ou use `approve()` no adaptador.
- `dsh_status` não traz o texto da resposta. As mensagens do agente saem pelos eventos do adaptador (`events()`), acessíveis no seu código.
- Também só pelo código é possível retomar uma sessão, com `resume()`. O adaptador é criado com `createDshAdapter()`.

## Outros modos

Para CI ou execução em segundo plano, use a CLI diretamente com `dsh --profile headless`. Veja os comandos na [página do harness](harness.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/dsh/)
