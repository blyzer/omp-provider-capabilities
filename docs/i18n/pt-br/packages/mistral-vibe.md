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
| `mistral_vibe_status` | Informa o estado; quando a sessão termina, inclui a resposta ou o erro |
| `mistral_vibe_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

Instale a CLI do Vibe, que inclui `vibe` e `vibe-acp`:

```sh
curl -LsSf https://mistral.ai/vibe/install.sh | bash
command -v vibe-acp
```

Depois, execute `vibe` uma vez para se autenticar, pelo navegador ou com uma chave de API. Se o executável não estiver no PATH, informe o caminho em `MISTRAL_VIBE_ACP_PATH` ou `VIBE_ACP_PATH`.

Com `mistral-vibe.enabled` em `false`, as ferramentas do pacote não são registradas. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/mistral-vibe mistral-vibe.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {mistral-vibe: {enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- O agente roda como processo filho do OMP, ligado por stdio. Quando o OMP encerra a sessão, ele também para.
- As ferramentas recusam automaticamente os pedidos de permissão do agente, porque ninguém pode respondê-los, e `mistral_vibe_status` os lista em `declinedPermissions`. Se o agente precisar dessas permissões, conceda-as antes na própria CLI ou use `approve()` no adaptador.
- `mistral_vibe_status` traz o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar no meio, `output` pode estar incompleto. Os tokens só aparecem se o agente os informar; caso contrário, o valor é 0.
- Também só pelo código é possível retomar uma sessão, com `resume()`. O adaptador é criado com `createMistralVibeAdapter()`.

## Veja também

Batch e Conversations API da Mistral ficam no pacote [mistral](mistral.md). Documentação do fabricante: [Vibe em outras IDEs](https://docs.mistral.ai/vibe/code/use-vibe-in-other-ides) e [configuração do ACP](https://github.com/mistralai/mistral-vibe/blob/main/docs/acp-setup.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/mistral-vibe/)
