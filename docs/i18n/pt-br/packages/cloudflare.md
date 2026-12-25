# @omp-provider-capabilities/cloudflare

Acrescenta ao OMPv1 o batch assíncrono do Cloudflare Workers AI. As requisições entram em uma fila e são processadas na rede da Cloudflare.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/cloudflare
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `cloudflare_batch_submit` | Coloca um batch na fila. Um único modelo por batch |
| `cloudflare_batch_job` | Lista os jobs, consulta um deles ou lê os resultados (`list`, `status`, `results`) |

## Configuração

Defina as duas variáveis no ambiente antes de iniciar o OMP:

| Variável | Uso |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Token da API |
| `CLOUDFLARE_ACCOUNT_ID` | Id da conta |

`batch.enabled` controla as ferramentas de batch. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/cloudflare batch.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {cloudflare: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- A Cloudflare **não permite cancelar** um batch que já está na fila, então a ação `cancel` devolve um erro.
- A entrada segue o esquema de batch de cada modelo: `gpt-oss` não aceita `maxTokens`, e no Llama 3.3 as mensagens são unidas em um só prompt.
- Os jobs, com prompts e resultados, ficam em `.batch-store.json` no diretório de trabalho. Não versione esse arquivo.
- Um batch pode levar até 24 horas. Consulte o andamento de tempos em tempos, sem repetir a chamada em sequência.

## Uso no seu código

O pacote exporta `CloudflareAgentSDK`, que recebe o id da conta e o token e executa um loop de agente com chamadas de ferramentas.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/cloudflare/)
