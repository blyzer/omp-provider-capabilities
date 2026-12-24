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
| `muse_code_status` | Informa o estado da sessão, se há um turno ativo e o uso de tokens |
| `muse_code_cancel` | Cancela uma sessão em execução |

## Pré-requisitos

- `@muse-code/sdk`, dependência peer opcional.
- CLI `muse` instalada e autenticada.

A opção `museCodeHarness.enabled` aparece nas configurações do plugin, mas o código atual não a consulta. Para remover as ferramentas, desinstale o pacote.

## Limites e avisos

- Quando o agente pede aprovação, o adaptador **escolhe automaticamente a primeira opção oferecida**. Use-o em um diretório de trabalho em que isso seja aceitável.
- `muse_code_status` não traz o texto da resposta. As mensagens do agente saem pelos eventos do adaptador (`events()`), acessíveis no seu código.

Para um loop de agente com modelos Muse no seu código, veja [meta](meta.md).

[Índice](../INDEX.md) · [Código do pacote](../../../../packages/muse-code-harness/)
