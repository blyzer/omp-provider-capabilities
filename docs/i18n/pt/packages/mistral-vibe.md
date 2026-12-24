# @omp-provider-capabilities/mistral-vibe

Permite ao OMPv1 controlar o Vibe, o agente de programação da Mistral, através do executável ACP oficial `vibe-acp`. As ferramentas de batch e a Conversations API da Mistral estão no pacote [mistral](mistral.md).

## Ferramentas OMP

| Ferramenta | Para que serve |
|---|---|
| `mistral_vibe_spawn` | Inicia uma sessão do Vibe. Recebe `task` e, opcionalmente, `workspacePath` |
| `mistral_vibe_status` | Consulta o estado de uma sessão, a partir do `sessionId` |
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

O pacote declara esta definição, mas o seu código não a consulta: alterá-la não desativa as ferramentas. Para as desativar, desinstale o pacote.

## A ter em conta

- As ferramentas OMP não respondem aos pedidos de permissão do agente. Configure as permissões na própria CLI.
- `mistral_vibe_status` devolve o estado e a duração da sessão, não o texto da resposta. Para ler as mensagens no seu código, use `events()` do adaptador.
- Os tokens aparecem sempre como 0: o adaptador não os contabiliza.
- O adaptador sabe retomar sessões, mas as ferramentas OMP não expõem essa função.
- O agente depende da ligação stdio ao OMP e termina com ele. Não serve para trabalho autónomo em segundo plano.
- Documentação da Mistral: [usar o Vibe noutros IDE](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides) e [configuração do ACP](https://github.com/mistralai/mistral-vibe/blob/main/docs/acp-setup.md).

[README do pacote (em inglês)](../../../../packages/mistral-vibe/README.md) · [Índice](../INDEX.md)
