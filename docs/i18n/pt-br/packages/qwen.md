# @omp-provider-capabilities/qwen

Acrescenta ao OMPv1 a execução em batch dos modelos Qwen pela API do Dashscope (Alibaba Cloud), compatível com a da OpenAI.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/qwen
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `qwen_batch_submit` | Envia um batch com 50% de desconto. Um único modelo por batch |
| `qwen_batch_job` | Lista os jobs, consulta um deles, lê os resultados ou cancela (`list`, `status`, `results`, `cancel`) |

## Configuração

| Variável | Uso |
|---|---|
| `DASHSCOPE_API_KEY` | Chave do Dashscope (obrigatória) |
| `DASHSCOPE_BATCH_BASE_URL` | Endpoint da região. Sem ela, vale o de Pequim |

As chaves são regionais. Com uma chave de Singapura, defina:

```sh
export DASHSCOPE_BATCH_BASE_URL=https://dashscope-intl.aliyuncs.com/compatible-mode
```

`batch.enabled` controla as ferramentas de batch. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/qwen batch.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {qwen: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- Os jobs, com prompts e resultados, ficam em `.batch-store.json` no diretório de trabalho. Não versione esse arquivo.
- Um batch pode levar até 24 horas. Consulte o andamento de tempos em tempos, sem repetir a chamada em sequência.

## Uso no seu código

O pacote exporta `QwenAgentSDK`, que executa um loop de agente com chamadas de ferramentas (modelo padrão: `qwen3.7-plus`).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/qwen/)
