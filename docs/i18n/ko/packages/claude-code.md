# @omp-provider-capabilities/claude-code

공식 `@anthropic-ai/claude-agent-sdk`를 통해 OMPv1에서 Claude Code를 외부 코딩 에이전트로 사용합니다.

## 도구

| 도구 | 기능 |
|---|---|
| `claude_code_spawn` | `task`에 지정한 작업으로 Claude Code 세션을 시작합니다. `workspacePath`와 `model`은 선택 사항입니다 |
| `claude_code_status` | 상태를 확인합니다. 세션이 끝났으면 답변이나 오류도 함께 반환합니다 |
| `claude_code_cancel` | 실행 중인 세션을 취소합니다 |

코드에서 사용할 수 있도록 `ClaudeCodeAdapter`와 `createClaudeCodeAdapter`도 내보냅니다.

## 요구 사항

- `@anthropic-ai/claude-agent-sdk`(선택적 peer 의존성)
- 설치된 Claude Code CLI
- `ANTHROPIC_API_KEY` 설정. CLI에 로그인했더라도 반드시 필요하며, 없으면 `claude_code_spawn`이 오류를 반환합니다.

## 설치

```sh
omp plugin install @omp-provider-capabilities/claude-code
cd ~/.omp/plugins
npm install @anthropic-ai/claude-agent-sdk
```

SDK는 `~/.omp/plugins` 안에 설치하세요. 다른 디렉터리에 설치하면 플러그인이 SDK를 찾지 못합니다.

## 설정

`claudeCode.enabled`를 `false`로 설정하면 이 패키지의 도구가 등록되지 않습니다. `claudeCode.model`은 `claude_code_spawn`에 `model`을 지정하지 않았을 때 사용할 모델입니다. 도구를 끄려면 `omp plugin config set @omp-provider-capabilities/claude-code claudeCode.enabled false`를 실행하거나 플러그인 설정 화면을 이용한 다음 OMP를 다시 시작하세요. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {claude-code: {enabled: false}}`를 설정하세요.

## 제한 사항

- `claude_code_status`는 상태와 소요 시간을 반환합니다. 세션이 끝나면 에이전트의 답변을 `output`에, 오류를 `error`에 담아 반환합니다. 실행 도중 실패하면 `output`이 불완전할 수 있습니다.
- 세션은 `acceptEdits` 권한 모드를 사용합니다. **Claude Code는 확인을 요청하지 않고 작업 공간의 파일을 편집합니다.** 단, `.git/hooks`에 있는 파일처럼 보호된 파일은 제외됩니다. 그 밖에 권한이 필요한 작업은 응답할 사람이 없으므로 거부되며, `npm test` 같은 대부분의 셸 명령도 여기에 해당합니다. `claude_code_status`는 거부된 작업을 `declinedPermissions`에 표시합니다. 에이전트는 그 단계를 건너뛰고 계속 진행하므로, 빠진 단계가 있어도 세션이 `completed`로 끝날 수 있습니다. 모든 프로젝트에서 명령을 허용하려면 `~/.claude/settings.json`에 규칙을 추가하세요. 예: `{"permissions": {"allow": ["Bash(npm test:*)"]}}`. 이 규칙은 `npm test -- $(date)`처럼 명령 치환이 들어 있는 명령에는 적용되지 않습니다. 그런 명령에는 명령을 그대로 적은 규칙 `Bash(npm test -- $(date))`이 필요합니다. 세션당 최대 턴 수는 50입니다.

## 더 알아보기

- [패키지 README(영어)](../../../../packages/claude-code/README.md)
- [한국어 목차](../INDEX.md)
