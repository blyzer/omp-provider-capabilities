# @omp-provider-capabilities/together

Acrescenta ao OMPv1 a API de batch da Together AI, que hospeda uma grande variedade de modelos de código aberto.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/together
```

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `together_batch_submit` | Envia um batch. Um único modelo por batch |
| `together_batch_job` | Lista os jobs, consulta um deles, lê os resultados ou cancela (`list`, `status`, `results`, `cancel`) |

## Configuração

Defina `TOGETHER_API_KEY` no ambiente antes de iniciar o OMP. O login feito no OMP não basta para estas ferramentas.

`batch.enabled` controla as ferramentas de batch. Para desativá-la, use `omp plugin config set @omp-provider-capabilities/together batch.enabled false` ou a tela de configurações de plugins e reinicie o OMP. Se você instalou com `scripts/install.sh`, defina `ompProviderCapabilities: {together: {batch.enabled: false}}` em `~/.omp/agent/config.yml`.

## Limites e avisos

- Os modelos de chat **não têm desconto** em batch. A vantagem são os limites de taxa separados.
- Os jobs, com prompts e resultados, ficam em `.batch-store.json` no diretório de trabalho. Não versione esse arquivo.
- Um batch pode levar até 24 horas. Consulte o andamento de tempos em tempos, sem repetir a chamada em sequência.

## Uso no seu código

O pacote exporta `TogetherAgentSDK`, que executa um loop de agente com chamadas de ferramentas (modelo padrão: `zai-org/GLM-5.3-Flash`).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/together/)
