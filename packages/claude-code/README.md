# @omp-provider-capabilities/claude-code

Claude Code harness adapter for OMPv1 using the official `@anthropic-ai/claude-agent-sdk`.

This package controls Claude Code as a coding agent — creating sessions, sending prompts, streaming events, and handling cancellation.

## Features

- **HarnessDriver Implementation**: Full session lifecycle via `@anthropic-ai/claude-agent-sdk`
- **Event Normalization**: All events normalized to `HarnessEvent` types
- **Cancellation**: AbortController-based cancellation
- **Usage Tracking**: Token usage and session metrics

## Installation

Install via OMP plugin manager:

```sh
omp plugin install @omp-provider-capabilities/claude-code
```

## OMP Tools

This package registers 3 OMP tools automatically:

| Tool | Description |
|---|---|
| `claude_code_spawn` | Start a new Claude Code session |
| `claude_code_status` | Check a session; once it has ended, get the agent's answer or error |
| `claude_code_cancel` | Cancel a running session |

## Prerequisites

- `@anthropic-ai/claude-agent-sdk >= 0.3.0` (optional peer dependency)
- Claude Code CLI installed and authenticated
- `ANTHROPIC_API_KEY` set; `claude_code_spawn` needs it even when the CLI is signed in

## Results

`claude_code_status` returns the agent's answer in `output` when the session has ended, or what went wrong in `error`. After a failure, `output` can be incomplete. A program can also read every event with the adapter's `events()`: it starts from the first event and ends with the turn, however late you call it.

## Permissions

Claude Code edits files in the workspace without asking, except protected ones such as those in `.git/hooks`. Anything else that needs permission is refused, because nobody can answer. That includes most shell commands, such as `npm test`, unless you allow them. `claude_code_status` lists what was refused in `declinedPermissions`. The agent goes on without it, so a session can end as `completed` with a step missing.

To allow a command, add a rule to your own `~/.claude/settings.json`, for example `{"permissions": {"allow": ["Bash(npm test:*)"]}}`. It applies to all your projects; Claude Code may ignore a rule in a project's own settings. This rule does not cover a command with a substitution, such as `npm test -- $(date)`: that needs a rule with the exact command, `Bash(npm test -- $(date))`. The rule `Bash` allows every command.

## Settings

With `claudeCode.enabled` set to `false`, the package registers no tools. `claudeCode.model` is the model used when `claude_code_spawn` gets no `model`. To turn it off, use `omp plugin config set @omp-provider-capabilities/claude-code claudeCode.enabled false` or the plugin settings screen, and restart OMP. If you installed with `scripts/install.sh`, set `ompProviderCapabilities: {claude-code: {enabled: false}}` in `~/.omp/agent/config.yml` instead.

## License

MIT
