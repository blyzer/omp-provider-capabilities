# @omp-provider-capabilities/opencode-harness

Permite que o OMPv1 controle o OpenCode como agente de programação externo, por meio do `@opencode/sdk` oficial.

## Instalação

```sh
omp plugin install @omp-provider-capabilities/opencode-harness
cd ~/.omp/plugins
npm install @opencode/sdk
```

Execute o `npm install` dentro de `~/.omp/plugins`; em outro diretório, o plugin não encontra o SDK.

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `opencode_spawn` | Inicia uma sessão do OpenCode. Recebe `task` e, opcionalmente, `workspacePath` |
| `opencode_status` | Informa o estado da sessão, se há um turno ativo e a duração (os tokens aparecem sempre como 0) |
| `opencode_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- `@opencode/sdk`, dependência peer opcional.
- CLI do OpenCode instalada e autenticada.

A opção `opencodeHarness.enabled` aparece nas configurações do plugin, mas o código atual não a consulta. Para remover as ferramentas, desinstale o pacote.

## Limites e avisos

- As ferramentas OMP não respondem aos pedidos de permissão do OpenCode. Configure as permissões no próprio OpenCode.
- O modelo usado é o que estiver configurado no OpenCode.
- `opencode_status` não traz o texto da resposta. As mensagens do agente saem pelos eventos do adaptador (`events()`), acessíveis no seu código.

## Outros modos

O OpenCode também tem modo servidor (`opencode serve`), interface web (`opencode web`) e conexão a um servidor em execução. Este pacote não os utiliza.

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/opencode-harness/)
