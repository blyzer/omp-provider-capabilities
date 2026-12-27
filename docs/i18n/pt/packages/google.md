# @omp-provider-capabilities/google

Ciclo de agente para usar modelos Gemini no seu próprio código. Para conversar com o Gemini no OMP, use o catálogo nativo do OMPv1.

## O que exporta

`GoogleAgentSDK` executa um ciclo com chamadas a ferramentas (modelo por omissão: `gemini-flash-latest`). Chama sempre a API HTTP do Gemini e não precisa de nenhuma dependência opcional.

A chave usada é a que passar ao construtor; o pacote não a lê de nenhuma variável de ambiente. O resultado inclui `result.history`, que pode passar à execução seguinte, mesmo com outro fornecedor.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/google
```

## A ter em conta

- Não regista ferramentas OMP nem acrescenta modelos ao catálogo.
- O script `scripts/install.sh` e o marketplace não o incluem.
- Para consultar o Gemini através do ADK como agente externo, instale o [google-adk](google-adk.md).
- O Antigravity é suportado de forma nativa pelo OMPv1.

## Gemini API CLI

A [Gemini API CLI](https://github.com/google-gemini/gemini-api-cli) da Google (`gemini-api`) dá a um agente comandos de shell para gerar música e vídeo, analisar ficheiros e vídeos do YouTube, transcrever gravações e executar o Deep Research. Não precisa deste pacote nem de um adaptador: o OMPv1 pode usá-la através da skill da Google. [Instale a CLI](https://github.com/google-gemini/gemini-api-cli#installation), defina `GEMINI_API_KEY` com uma chave do [Google AI Studio](https://aistudio.google.com/api-keys) (a CLI não lê `GOOGLE_API_KEY`), adicione a skill com este comando e reinicie o OMP:

```sh
npx skills add google-gemini/gemini-skills --skill gemini-api-cli -g
```

A CLI está em beta e a maioria dos seus modelos por omissão precisa de uma chave paga.

[README do pacote (em inglês)](../../../../packages/google/README.md) · [Índice](../INDEX.md)
