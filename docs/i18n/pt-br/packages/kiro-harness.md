# @omp-provider-capabilities/kiro-harness

Permite que o OMPv1 controle o Kiro como agente de programação externo. O pacote executa `kiro-cli acp` e se comunica com ele pelo cliente ACP compartilhado do [harness](harness.md).

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kiro-harness
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `kiro_spawn` | Inicia uma sessão do Kiro. Recebe `task` e, opcionalmente, `workspacePath` |
| `kiro_status` | Informa o estado da sessão, se há um turno ativo e a duração (os tokens aparecem sempre como 0) |
| `kiro_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- CLI do Kiro instalada e autenticada, com `kiro-cli acp` disponível.
- Se o executável não estiver no PATH, informe o caminho em `KIRO_PATH`.

A opção `kiro-harness.enabled` aparece nas configurações do plugin, mas o código atual não a consulta. Para remover as ferramentas, desinstale o pacote.

## Limites e avisos

- O agente roda como processo filho do OMP, ligado por stdio. Quando o OMP encerra a sessão, ele também para.
- As ferramentas OMP não respondem a pedidos de permissão do agente. Configure as permissões na própria CLI ou use `approve()` no adaptador.
- `kiro_status` não traz o texto da resposta. As mensagens do agente saem pelos eventos do adaptador (`events()`), acessíveis no seu código.
- Também só pelo código é possível retomar uma sessão, com `resume()`. O adaptador é criado com `createKiroAdapter()`.

## Outros modos

Para CI/CD, a CLI tem um modo headless: `kiro-cli chat --no-interactive`. Este pacote não o utiliza.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/kiro-harness/)
