# @omp-provider-capabilities/kiro-harness

Permite ao OMPv1 controlar o Kiro como agente de programação externo. O adaptador executa `kiro-cli acp` e comunica com ele através do cliente ACP partilhado do pacote [harness](harness.md).

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `kiro_spawn` | Inicia uma sessão do Kiro. Recebe `task` e, opcionalmente, `workspacePath` |
| `kiro_status` | Consulta o estado; quando a sessão termina, inclui a resposta ou o erro |
| `kiro_cancel` | Cancela uma sessão em curso |

## Requisitos

- CLI instalada, autenticada e com `kiro-cli acp` disponível
- Se o executável não estiver no PATH, indique o caminho em `KIRO_PATH`

## Instalação

```sh
omp plugin install @omp-provider-capabilities/kiro-harness
```

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `kiro-harness.enabled` | booleano | `true` |

Com `kiro-harness.enabled` a `false`, as ferramentas do pacote não são registadas. Para a desativar, use `omp plugin config set @omp-provider-capabilities/kiro-harness kiro-harness.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {kiro-harness: {enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- As ferramentas recusam automaticamente os pedidos de permissão do agente, porque ninguém lhes pode responder, e `kiro_status` mostra-os em `declinedPermissions`. Se o agente precisar dessas permissões, conceda-as antes na própria CLI.
- `kiro_status` devolve o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar a meio, `output` pode estar incompleto.
- Os tokens só aparecem se o agente os comunicar; caso contrário, o valor é 0.
- O agente depende da ligação stdio ao OMP e termina com ele. Não serve para trabalho autónomo em segundo plano.
- O adaptador sabe retomar sessões, mas as ferramentas OMP não expõem essa função.
- Para CI/CD, a CLI tem um modo headless: `kiro-cli chat --no-interactive`.

[README do pacote (em inglês)](../../../../packages/kiro-harness/README.md) · [Índice](../INDEX.md)
