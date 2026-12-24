# @omp-provider-capabilities/mistral-vibe

Permite que o OMPv1 controle o Mistral Vibe como agente de programação externo. O pacote executa `vibe-acp` e se comunica com ele pelo cliente ACP compartilhado do [harness](harness.md).

## Instalação

```sh
omp plugin install @omp-provider-capabilities/mistral-vibe
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `mistral_vibe_spawn` | Inicia uma sessão do Mistral Vibe. Recebe `task` e, opcionalmente, `workspacePath` |
| `mistral_vibe_status` | Informa o estado da sessão, se há um turno ativo e a duração (os tokens aparecem sempre como 0) |
| `mistral_vibe_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

Instale a CLI do Vibe, que inclui `vibe` e `vibe-acp`:

```sh
curl -LsSf https://mistral.ai/vibe/install.sh | bash
command -v vibe-acp
```

Depois, execute `vibe` uma vez para se autenticar, pelo navegador ou com uma chave de API. Se o executável não estiver no PATH, informe o caminho em `MISTRAL_VIBE_ACP_PATH` ou `VIBE_ACP_PATH`.

A opção `mistral-vibe.enabled` aparece nas configurações do plugin, mas o código atual não a consulta. Para remover as ferramentas, desinstale o pacote.

## Limites e avisos

- O agente roda como processo filho do OMP, ligado por stdio. Quando o OMP encerra a sessão, ele também para.
- As ferramentas OMP não respondem a pedidos de permissão do agente. Configure as permissões na própria CLI ou use `approve()` no adaptador.
- `mistral_vibe_status` não traz o texto da resposta. As mensagens do agente saem pelos eventos do adaptador (`events()`), acessíveis no seu código.
- Também só pelo código é possível retomar uma sessão, com `resume()`. O adaptador é criado com `createMistralVibeAdapter()`.

## Veja também

Batch e Conversations API da Mistral ficam no pacote [mistral](mistral.md). Documentação do fabricante: [Vibe em outras IDEs](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides) e [configuração do ACP](https://github.com/mistralai/mistral-vibe/blob/main/docs/acp-setup.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/mistral-vibe/)
