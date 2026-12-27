# @omp-provider-capabilities/anthropic

직접 HTTP 호출로 Anthropic의 배치와 서버 측 도구를 OMPv1에서 사용합니다. OMPv1 네이티브 기능인 Watchdog Advisor, 카탈로그 스트리밍, 채팅 프롬프트 캐시를 대체하지 않습니다.

## 도구

| 도구 | 기능 |
|---|---|
| `anthropic_batch_submit` | 배치를 제출하고 작업 ID를 반환합니다. |
| `anthropic_batch_job` | `action`에 따라 `list`, `status`, `results`, `cancel` 중 하나를 수행합니다 |
| `anthropic_advisor_call` | Advisor Tool(`advisor_20260301`): 실행 모델이 턴 도중에 조언 모델에 자문합니다. Watchdog Advisor가 아닙니다 |
| `anthropic_tool_search_call` | Tool Search: `tools`에 도구를 전달하면 지연 로드 방식으로 전송합니다 |
| `anthropic_programmatic_call` | Programmatic Tool Calling: Claude가 코드 실행 환경에서 전달받은 도구를 호출합니다 |

`*_call` 도구는 가공하지 않은 응답을 반환합니다. 전달한 도구를 확장이 대신 실행하지는 않으므로, 직접 실행하고 결과를 보내야 합니다.

패키지에는 에이전트 루프인 `AnthropicAgentSDK`도 들어 있습니다. 직접 정의한 도구나 대화 기록이 있으면 Messages API를 사용합니다. 그 밖의 경우에는 `@anthropic-ai/claude-agent-sdk`가 설치되어 있으면 이를 사용합니다. 이 SDK는 Claude Code 환경이며 Read, Edit, Bash 같은 **자체 로컬 도구를 포함합니다.** 설치되어 있지 않으면 역시 Messages API를 사용합니다.

## 설정

| 변수 | 용도 |
|---|---|
| `ANTHROPIC_API_KEY` | 모든 도구에 필수 |

기본값은 조언 모델과 에이전트 모델이 `claude-opus-5-6`(실행 모델이 Fable 또는 Mythos 5.1 이상이면 조언 모델은 `claude-fable-5-2`), `maxTokens`가 16000입니다. 선택 매개변수 `effort`는 `output_config.effort`에 해당합니다.

`batch.enabled`는 배치 도구를, `tools.enabled`는 나머지 도구를 제어합니다. 끄려면 예를 들어 `omp plugin config set @omp-provider-capabilities/anthropic batch.enabled false`를 실행하거나 플러그인 설정 화면을 이용한 다음 OMP를 다시 시작하세요. `scripts/install.sh`로 설치했다면 대신 `~/.omp/agent/config.yml`에 `ompProviderCapabilities: {anthropic: {batch.enabled: false}}`를 설정하세요.

## 제한 사항

- Opus 5.6과 Fable은 30일간의 데이터 보존을 요구합니다. 조직에서 데이터 무보존(zero data retention)을 사용한다면 `advisorModel: "claude-opus-5-5"`를 지정하세요.
- 배치 작업은 프롬프트와 결과를 포함해 현재 작업 디렉터리의 `.batch-store.json`에 저장됩니다. 이 파일을 버전 관리에 커밋하지 마세요.
- Claude Code 세션에는 [claude-code](claude-code.md)를 사용하세요.

## 설치

```sh
omp plugin install @omp-provider-capabilities/anthropic
```

## 더 알아보기

- [패키지 README(영어)](../../../../packages/anthropic/README.md)
- [한국어 목차](../INDEX.md)
