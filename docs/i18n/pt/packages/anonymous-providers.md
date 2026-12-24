# @omp-provider-capabilities/anonymous-providers

Acrescenta ao OMPv1 fornecedores de modelos gratuitos que não exigem conta, registados de forma nativa com `registerProvider`. Não há proxy, processo intermédio nem credenciais guardadas. **Todos os fornecedores estão desligados até os ativar.**

## Instalação

```sh
omp plugin install @omp-provider-capabilities/anonymous-providers
```

## Ativar um fornecedor

Com variáveis de ambiente:

```sh
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_KILO_ENABLED=true     # Modelos gratuitos da Kilo
export OMP_PROVIDER_CAPABILITIES_ANONYMOUS_AIHORDE_ENABLED=true  # AI Horde
```

Ou no `~/.omp/agent/config.yml`:

```yaml
ompProviderCapabilities:
  anonymous:
    kilo:
      enabled: true
```

No ficheiro, só o booleano `true` ativa o fornecedor; uma cadeia como `"yes"` não serve. A alteração aplica-se no arranque seguinte do OMP, que mostra o aviso de privacidade de cada fornecedor ativo no início da primeira sessão.

No OMP 19.0.1, `omp --model kilo-anon/<id>` não encontra os ids que contêm dois pontos, como os que terminam em `:free`. Use `kilo-anon/kilo-auto/free` nesse comando ou escolha o modelo dentro de uma sessão com `/model`.

## Fornecedores

| Fornecedor | Nome no OMP | Modelos | Privacidade | Limites |
|---|---|---|---|---|
| Kilo Gateway | `kilo-anon` | Só os que a listagem marca como gratuitos (`isFree: true`) e que produzem texto | A Kilo regista os pedidos e pode usá-los para treino | Por endereço IP, sem valor publicado; a lista de modelos gratuitos muda em poucas horas |
| AI Horde | `aihorde-anon` | Modelos de texto com, pelo menos, 16 000 tokens de contexto | Os prompts são processados por voluntários; os prompts e o IP são recolhidos | Prioridade mínima na fila; os voluntários entram e saem |
| LLM7 | `llm7-anon` | Nenhum | Não verificada | **Bloqueado**: não foi possível obter os termos oficiais do acesso anónimo |

## Antes de ativar

- **Não envie código, dados pessoais nem dados confidenciais.** Os [termos da Kilo](https://kilo.ai/terms) permitem-lhe usar o que envia, incluindo código-fonte, para melhorar os seus serviços. Os modelos gratuitos da NVIDIA disponíveis na Kilo destinam-se apenas a experimentação e não devem receber dados pessoais nem confidenciais.
- **AI Horde:** leia os [termos](https://aihorde.net/terms) e a [política de privacidade](https://aihorde.net/privacy). São proibidos os usos ligados a criptomoedas e os que beneficiem forças policiais, e os utilizadores têm de ter mais de 13 anos.

## Garantias

- Um modelo gratuito nunca passa a pago: só aparecem os que a própria listagem marca como gratuitos.
- Se o servidor falhar, o OMPv1 mantém a lista em cache (24 horas) em vez de a esvaziar.
- Nada do que tem em `models.yml` é substituído. Se o nome ou a ligação já existirem, o fornecedor é ignorado.
- As chaves enviadas são valores públicos. Do `models.yml`, a extensão só aproveita nomes de fornecedores, URL base e `api`.

[README do pacote (em inglês)](../../../../packages/anonymous-providers/README.md) · [Índice](../INDEX.md)
