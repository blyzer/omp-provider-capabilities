# @omp-provider-capabilities/mistral-vibe

Permite ao OMPv1 controlar o Vibe, o agente de programação da Mistral, através do executável ACP oficial `vibe-acp`. As ferramentas de batch e a Conversations API da Mistral estão no pacote [mistral](mistral.md).

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `mistral_vibe_spawn` | Inicia uma sessão do Vibe. Recebe `task` e, opcionalmente, `workspacePath` |
| `mistral_vibe_status` | Consulta o estado; quando a sessão termina, inclui a resposta ou o erro |
| `mistral_vibe_cancel` | Cancela uma sessão em curso |

## Requisitos

Instale a CLI do Vibe, que inclui `vibe` e `vibe-acp`, e confirme que está acessível:

```sh
curl -LsSf https://mistral.ai/vibe/install.sh | bash
command -v vibe-acp
```

Depois, execute `vibe` uma vez para se autenticar, no browser ou com uma chave de API. Se o executável não estiver no PATH, indique o caminho em `MISTRAL_VIBE_ACP_PATH` ou `VIBE_ACP_PATH`.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/mistral-vibe
```

## Definições

| Definição | Tipo | Valor por omissão |
|---|---|---|
| `mistral-vibe.enabled` | booleano | `true` |

Com `mistral-vibe.enabled` a `false`, as ferramentas do pacote não são registadas. Para a desativar, use `omp plugin config set @omp-provider-capabilities/mistral-vibe mistral-vibe.enabled false` ou o ecrã de definições de plugins e reinicie o OMP. Se instalou com `scripts/install.sh`, defina antes `ompProviderCapabilities: {mistral-vibe: {enabled: false}}` em `~/.omp/agent/config.yml`.

## A ter em conta

- As ferramentas recusam automaticamente os pedidos de permissão do agente, porque ninguém lhes pode responder, e `mistral_vibe_status` mostra-os em `declinedPermissions`. Se o agente precisar dessas permissões, conceda-as antes na própria CLI.
- `mistral_vibe_status` devolve o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar a meio, `output` pode estar incompleto.
- Os tokens só aparecem se o agente os comunicar; caso contrário, o valor é 0.
- O adaptador sabe retomar sessões, mas as ferramentas OMP não expõem essa função.
- O agente depende da ligação stdio ao OMP e termina com ele. Não serve para trabalho autónomo em segundo plano.
- Documentação da Mistral: [usar o Vibe noutros IDE](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides) e [configuração do ACP](https://github.com/mistralai/mistral-vibe/blob/main/docs/acp-setup.md).

[README do pacote (em inglês)](../../../../packages/mistral-vibe/README.md) · [Índice](../INDEX.md)
