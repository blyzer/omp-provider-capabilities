# @omp-provider-capabilities/google

Oferece `GoogleAgentSDK`, uma classe que executa loops de agente de vários turnos com os modelos Gemini. O chat com Gemini já é nativo do OMPv1 e não precisa deste pacote.

Este pacote não registra ferramentas OMP. Ele serve para quem quer usar a classe no próprio código.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/google
```

## Uso no seu código

```typescript
import { GoogleAgentSDK } from "@omp-provider-capabilities/google";

const agent = new GoogleAgentSDK(apiKey);
const result = await agent.run("Explain this error", { model: "gemini-flash-latest" });
console.log(result.error ?? result.output);
```

Passe a chave de API no construtor: a classe não lê variáveis de ambiente. Em `run()`, você também pode informar `instruction`, `tools`, `maxTurns` (10 por padrão) e `history`. Para continuar a conversa, passe `result.history` na próxima execução, inclusive com a classe de outro provedor.

## Limites e avisos

- A classe sempre chama a API do Gemini por HTTP, com a chave passada ao construtor. Não precisa de nenhuma dependência opcional.
- O pacote não faz parte do marketplace nem é incluído por `scripts/install.sh`.

## O que usar em cada caso

| Necessidade | Use |
|---|---|
| Gemini como provedor de chat no OMP | Catálogo nativo do OMPv1 |
| Google ADK como harness externo | [google-adk](google-adk.md) |
| CLI do Google Antigravity | Suporte nativo do OMPv1 |

## Gemini API CLI

A [Gemini API CLI](https://github.com/google-gemini/gemini-api-cli) do Google (`gemini-api`) dá a um agente comandos de shell para gerar música e vídeo, analisar arquivos e vídeos do YouTube, transcrever gravações e executar o Deep Research. Ela não precisa deste pacote nem de um adaptador: o OMPv1 pode usá-la por meio da skill do Google. [Instale a CLI](https://github.com/google-gemini/gemini-api-cli#installation), defina `GEMINI_API_KEY` com uma chave do [Google AI Studio](https://aistudio.google.com/api-keys) (a CLI não lê `GOOGLE_API_KEY`), adicione a skill com este comando e reinicie o OMP:

```sh
npx skills add google-gemini/gemini-skills --skill gemini-api-cli -g
```

A CLI está em beta, e a maioria dos modelos padrão precisa de uma chave paga.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/google/)
