# OMP Provider Capabilities: índice em português brasileiro

## Comece aqui

- [README](README.md): visão geral, pacotes e cobertura por provedor
- [Guia de instalação](INSTALLATION.md): marketplace, npm, link simbólico e carregamento avulso
- [Decisões native-first (em inglês)](../../research/provider-capabilities/19-native-first-cutover.md): o que fica no OMPv1 e o que fica aqui

## Bibliotecas

São instaladas como dependências dos outros pacotes.

- [core](packages/core.md): batch, loops de agente, MCP e configurações
- [harness](packages/harness.md): contrato de driver, sessões e cliente ACP

## Provedores

- [anthropic](packages/anthropic.md): batch, Advisor Tool, Tool Search e Programmatic Tool Calling
- [openai](packages/openai.md): batch e ferramentas hospedadas
- [xai](packages/xai.md): batch e ferramentas agênticas
- [openrouter](packages/openrouter.md): batch e ferramentas de servidor
- [qwen](packages/qwen.md): batch via Dashscope
- [together](packages/together.md): batch
- [mistral](packages/mistral.md): batch e Conversations API
- [cloudflare](packages/cloudflare.md): batch assíncrono do Workers AI
- [anonymous-providers](packages/anonymous-providers.md): modelos gratuitos sem conta, desligados por padrão

## Harnesses

Com SDK do fabricante:

- [claude-code](packages/claude-code.md)
- [codex](packages/codex.md)
- [google-adk](packages/google-adk.md)
- [copilot](packages/copilot.md)
- [muse-code-harness](packages/muse-code-harness.md)
- [opencode-harness](packages/opencode-harness.md)

Via ACP:

- [grok-build](packages/grok-build.md)
- [dsh](packages/dsh.md)
- [kimi-code](packages/kimi-code.md)
- [kiro-harness](packages/kiro-harness.md)
- [kilo-code](packages/kilo-code.md)
- [mistral-vibe](packages/mistral-vibe.md)

## Pacotes somente para importação

Servem para uso no seu próprio código. Para conversar com esses provedores no OMP, use o suporte nativo do OMPv1.

- [google](packages/google.md)
- [deepseek](packages/deepseek.md)
- [kimi](packages/kimi.md)
- [kilo](packages/kilo.md)
- [meta](packages/meta.md)
- [kiro](packages/kiro.md)
- [devin](packages/devin.md)
- [junie](packages/junie.md)

## Outros idiomas

- [English](../../../README.md)
- [Español](../es/INDEX.md)
- [Español dominicano](../es-do/INDEX.md)
- [Português](../pt/INDEX.md)
- [中文](../zh/INDEX.md)
- [日本語](../ja/INDEX.md)
- [한국어](../ko/INDEX.md)
- [Deutsch](../de/INDEX.md)
- [Türkçe](../tr/INDEX.md)
