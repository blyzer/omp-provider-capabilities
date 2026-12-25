# @omp-provider-capabilities/muse-code-harness

Permite que o OMPv1 controle o Muse Code, da Meta, como agente de programação externo. Usa o `@muse-code/sdk` oficial e o Muse Session Protocol (MSP).

## Instalação

```sh
omp plugin install @omp-provider-capabilities/muse-code-harness
cd ~/.omp/plugins
npm install @muse-code/sdk
```

Execute o `npm install` dentro de `~/.omp/plugins`; em outro diretório, o plugin não encontra o SDK.

## Ferramentas OMP

| Ferramenta | O que faz |
|---|---|
| `muse_code_spawn` | Inicia uma sessão do Muse Code. Recebe `task` e, opcionalmente, `workspacePath` |
| `muse_code_status` | Informa o estado; quando a sessão termina, inclui a resposta ou o erro |
| `muse_code_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- `@muse-code/sdk`, dependência peer opcional.
- CLI `muse` instalada e autenticada.

A opção `museCodeHarness.enabled` aparece nas configurações do plugin, mas o código atual não a consulta. Para remover as ferramentas, desinstale o pacote.

## Limites e avisos

- Quando o agente pede aprovação, o adaptador **escolhe automaticamente a primeira opção oferecida**. Use-o em um diretório de trabalho em que isso seja aceitável.
- `muse_code_status` traz o estado, a duração e, quando a sessão termina, a resposta do agente em `output` ou o erro em `error`. Se a execução falhar no meio, `output` pode estar incompleto.

Para um loop de agente com modelos Muse no seu código, veja [meta](meta.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/muse-code-harness/)
