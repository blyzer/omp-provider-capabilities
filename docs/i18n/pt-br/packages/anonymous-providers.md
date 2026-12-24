# @omp-provider-capabilities/anonymous-providers

Registra no OMPv1 provedores de modelos gratuitos que não exigem conta nem chave. Não há proxy, processo intermediário nem credencial armazenada. **Todos ficam desligados até você ativar cada um.**

## Instalação

```sh
omp plugin install @omp-provider-capabilities/anonymous-providers
```

## Ativar um provedor

Use uma variável de ambiente:

```sh
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_KILO_ENABLED=true
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_AIHORDE_ENABLED=true
```

Ou defina `anonymous.<name>.enabled` no arquivo de configuração:

```yaml
# ~/.omp/agent/config.yml
ompProviderCapabilities:
  anonymous:
    kilo:
      enabled: true
```

Só o booleano `true` ativa o provedor; qualquer outro valor, como `"yes"`, o mantém desligado. A mudança vale a partir da próxima vez que o OMP iniciar. O aviso de privacidade de cada provedor ativo aparece no início da primeira sessão depois de iniciar o OMP.

No OMP 19.0.1, `omp --model kilo-anon/<id>` não encontra ids que contêm dois-pontos, como os que terminam em `:free`. Use `kilo-anon/kilo-auto/free` nesse comando ou escolha o modelo dentro de uma sessão com `/model`.

## Provedores

| Provedor | Nome no OMP | Privacidade | Limites |
|---|---|---|---|
| Modelos gratuitos do Kilo Gateway | `kilo-anon` | A Kilo registra as requisições e pode usá-las para treinar modelos | Limite por endereço IP, sem número publicado; a lista de modelos gratuitos muda em questão de horas |
| AI Horde | `aihorde-anon` | Os prompts vão para máquinas de voluntários; prompts e IP são coletados | Menor prioridade na fila; só entram modelos com pelo menos 16.000 tokens de contexto |
| LLM7 | `llm7-anon` | Não verificada | **Bloqueado**: não foi possível obter os termos oficiais do acesso anônimo |

## Antes de ativar

- **Não envie código confidencial nem dados pessoais.**
- **Kilo:** os [termos](https://kilo.ai/terms) permitem usar o que você envia, inclusive código-fonte, para melhorar os serviços. Os modelos gratuitos da NVIDIA oferecidos ali são só para avaliação e não devem receber dados pessoais nem confidenciais.
- **AI Horde:** leia os [termos](https://aihorde.net/terms) e a [política de privacidade](https://aihorde.net/privacy). O serviço proíbe uso com criptomoedas e uso que beneficie forças policiais, e exige que o usuário tenha mais de 13 anos.

## O que o pacote garante

- Um modelo gratuito nunca é trocado por um pago. Da Kilo, só entram os modelos que a própria lista marca como gratuitos.
- Se o servidor falhar, o OMPv1 mantém por 24 horas a lista que já tinha em cache.
- Nada do seu `models.yml` é sobrescrito. Um provedor com o mesmo nome ou a mesma conexão de uma entrada existente é ignorado.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/anonymous-providers/)
